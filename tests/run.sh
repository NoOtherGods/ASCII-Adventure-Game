#!/bin/sh
# Builds the game and checks everything: about five minutes. Only what's wrong gets printed, plus one line per check.
#   sh tests/run.sh          all of it        sh tests/run.sh desktop     just the checks with that in the name
#   node tests/balance.js    how hard the game is, room by room (not part of this: it's a measurement, not a pass or fail)
#   sh tests/run.sh clash    bots play every pair on purpose oddly, and a referee looks for things that can't be true
#   sh tests/run.sh quick    one minute: the code itself, the rules, whole fights replayed, and what rooms look like
cd "$(dirname "$0")" && mkdir -p out && rm -f out/bad
node ../tools/check.js || echo x > out/bad
node ../tools/build.js out/game.html && node ../tools/build.js out/demo.html --demo || exit 1
case "$1" in ""|quick|rules|replay|pictures|ragdoll)
  for f in rules replay pictures ragdoll; do case "$1" in ""|quick|$f) timeout 170 node $f.js || echo x > out/bad;; esac; done;; esac
case "$1" in ""|clash) GAME=game.html timeout 170 node clash.js 45 wild > out/clash.txt 2>&1 && echo "ok    clash: $(head -1 out/clash.txt)" || { cut -c1-220 out/clash.txt;echo x > out/bad;};; esac
cat > out/list <<'L'
menu
addresses
nickname
steal L
steal P
charge L
charge P
archer L
archer P
peek L
peek P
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
case "$1" in quick|clash|rules|replay|pictures|ragdoll) : > out/list;; esac
cat > out/one.sh <<'O'
# one screen check: $1 is the check, $2 is how to say it passed
l="$1";G=game.html;case "$l" in demo:*)G=demo.html;l=${l#demo:};;esac
n=$(echo "$l"|tr " " _);say="$2";set -- $l;f=$1;shift
GAME=$G timeout 150 node ui/$f.js "$@" > out/$n.txt 2>&1;c=$?
if [ $c != 0 ] || grep -qE "^ *(BAD|FAIL|ERR)" out/$n.txt;then
  [ -z "$say" ] && { echo "$G $l" >> out/again;exit 0;}
  echo "BAD   $l";grep -E "^ *(BAD|FAIL|ERR)" out/$n.txt | cut -c1-220;[ $c = 124 ] && echo "      took too long";echo x >> out/bad
else echo "ok    $l$say";fi
O
rm -f out/again
grep -- "${1:-.}" out/list | xargs -r -P3 -d '\n' -I{} sh out/one.sh "{}"
# A busy machine can make a check miss its moment. Anything that failed gets one more go with nothing else running, and says so
[ -f out/again ] && while read -r g l;do [ $g = demo.html ] && l="demo:$l";sh out/one.sh "$l" "  (second try, on its own)" < /dev/null;done < out/again
if [ -f out/bad ];then rm -f out/bad;echo "Something is wrong.";exit 1;fi;echo "All good."
