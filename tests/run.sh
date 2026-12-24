#!/bin/sh
# Builds the game and checks everything: about four minutes. Only what's wrong gets printed, plus one line per check.
#   sh tests/run.sh          all of it        sh tests/run.sh desktop     just the checks with that in the name
#   node tests/balance.js    how hard the game is, room by room (not part of this: it's a measurement, not a pass or fail)
rm -f "$(dirname "$0")/out/bad";cd "$(dirname "$0")" && mkdir -p out && python3 ../mockups/build.py out/game.html && python3 ../mockups/build.py out/demo.html --demo || exit 1
[ -z "$1" ] || [ "$1" = rules ] && { timeout 170 node rules.js || echo x > out/bad; }
cat > out/list <<'L'
menu
addresses
steal L
steal P
charge L
charge P
archer L
archer P
aiming L a
aiming P a
aiming L b
aiming P b
desktop 1920 960
desktop 1100 680
demo:mixes 0
demo:mixes 1
demo:mixes 2
demo:mixes 3
demo:ember-play L
demo:ember-play P
demo:ember-mix L
demo:ember-mix P
ember-carry L
ember-carry P
demo L
demo P
L
grep -- "${1:-.}" out/list | xargs -P4 -d '\n' -I{} sh -c '
l="{}";G=game.html;case "$l" in demo:*)G=demo.html;l=${l#demo:};;esac;set -- $l;n=$(echo "$l"|tr " " _);f=$1;shift
GAME=$G timeout 110 node ui/$f.js "$@" > out/$n.txt 2>&1;c=$?
if [ $c != 0 ] || grep -qE "^ *(BAD|FAIL|ERR)" out/$n.txt;then echo "BAD   $l";grep -E "^ *(BAD|FAIL|ERR)" out/$n.txt | cut -c1-220;[ $c = 124 ] && echo "      took too long";echo x >> out/bad;else echo "ok    $l";fi'
if [ -f out/bad ];then rm -f out/bad;echo "Something is wrong.";exit 1;fi;echo "All good."
