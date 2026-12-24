#!/bin/sh
# Builds the game and checks everything: about five minutes. Only what's wrong gets printed, plus one line per check.
#   sh tests/run.sh          all of it        sh tests/run.sh desktop     just the checks with that in the name
#   node tests/balance.js    how hard the game is, room by room (not part of this: it's a measurement, not a pass or fail)
#   sh tests/run.sh quick    one minute: the code itself, the rules, whole fights replayed, and what rooms look like
cd "$(dirname "$0")" && mkdir -p out && rm -f out/bad
node ../tools/check.js || echo x > out/bad
node ../tools/build.js out/game.html && node ../tools/build.js out/demo.html --demo || exit 1
case "$1" in ""|quick|rules|replay|pictures)
  for f in rules replay pictures; do case "$1" in ""|quick|$f) timeout 170 node $f.js || echo x > out/bad;; esac; done;; esac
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
case "$1" in quick|rules|replay|pictures) : > out/list;; esac
grep -- "${1:-.}" out/list | xargs -r -P4 -d '\n' -I{} sh -c '
l="{}";G=game.html;case "$l" in demo:*)G=demo.html;l=${l#demo:};;esac;set -- $l;n=$(echo "$l"|tr " " _);f=$1;shift
GAME=$G timeout 110 node ui/$f.js "$@" > out/$n.txt 2>&1;c=$?
if [ $c != 0 ] || grep -qE "^ *(BAD|FAIL|ERR)" out/$n.txt;then echo "BAD   $l";grep -E "^ *(BAD|FAIL|ERR)" out/$n.txt | cut -c1-220;[ $c = 124 ] && echo "      took too long";echo x >> out/bad;else echo "ok    $l";fi'
if [ -f out/bad ];then rm -f out/bad;echo "Something is wrong.";exit 1;fi;echo "All good."
