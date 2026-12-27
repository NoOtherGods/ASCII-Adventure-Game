// Asks for a nickname once, before the first game, so a friend's fights can be told apart from everybody else's

import { keep1, read1 } from '../core/keep.js';
import { Track } from '../core/track.js';
import { $ } from '../core/util.js';

const NICKLEN = 16;
export const nickname = () => read1('nick') || '';
const tidyNick = t =>
  [
    ...t
      .replace(/[\p{C}<>&"]/gu, '')
      .replace(/\s+/g, ' ')
      .trim(),
  ]
    .slice(0, NICKLEN)
    .join('')
    .trim();
const nickBox = document.createElement('form');
nickBox.id = 'nick';
nickBox.hidden = true;
nickBox.innerHTML = `<div><label for="nickin">What should we call you?</label><input id="nickin" maxlength="${NICKLEN}" autocomplete="nickname" autocapitalize="words" spellcheck="false" enterkeyhint="go"><p>It’s saved with your fights, so whoever made this game can see who played. A nickname is best. You can change it in Options.</p><section><button type="button" id="nickno">Skip</button><button id="nickok">OK</button></section></div>`;
document.body.append(nickBox);
let nickThen = null;
function nickDone(v) {
  keep1('nick', v);
  nickBox.hidden = true;
  $('nickin').blur();
  const f = nickThen;
  nickThen = null;
  if (f) f();
}
export function askNick(then) {
  nickThen = then;
  $('nickin').value = nickname();
  $('nickno').textContent = nickname() ? 'Remove' : 'Skip';
  nickBox.hidden = false;
  $('nickin').focus();
}
nickBox.onsubmit = e => {
  e.preventDefault();
  nickDone(tidyNick($('nickin').value));
};
$('nickno').onclick = () => nickDone('');
// Typing here is typing, not playing
for (const e of ['keydown', 'keyup']) nickBox.addEventListener(e, q => q.stopPropagation());
$('tmain').addEventListener(
  'click',
  e => {
    const b = e.target.closest('button');
    if (
      !b ||
      (b.id != 'tnew' && b.id != 'tgo') ||
      !Track.on() ||
      Track.HERE == 'file' ||
      read1('nick') != null
    )
      return;
    e.stopPropagation();
    askNick(() => b.click());
  },
  true,
);
