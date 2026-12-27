// Options

import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { keep1, read1 } from '../core/keep.js';
import { Track } from '../core/track.js';
import { $ } from '../core/util.js';
import { ui } from '../rooms/load.js';
import { faces } from '../run/inn.js';
import { DEV, Fps } from './fps.js';
import { Title } from './menu.js';
import { askNick, nickname } from './nick.js';

export let shaky = read1('shake') ?? 1;
const optRow = () => [
  ['snd', 'Sound', game.snd ? 'On' : 'Off'],
  ['art', 'Art', game.mode ? 'All letters' : 'Pixels and letters'],
  ['rich', 'Lighting', game.rich ? 'Full' : 'Simple'],
  ['shk', 'Screen shake', shaky ? 'On' : 'Off'],
  ['bodies', 'Characters', SHOW.bodies ? 'New' : 'Old'],
  ['motion', 'Movement', ['Stiff', 'Cartoony', 'Heavy', 'Heavy + ragdoll'][SHOW.motion]],
  ['fire', 'Fire', SHOW.fire ? 'Rolling' : 'Simple'],
  ...(Track.HERE ? [['share', 'Save my fights', Track.on() ? 'On' : 'Off']] : []),
  ...(Track.on() ? [['nick', 'Your nickname', nickname() || 'None']] : []),
  ...(DEV ? [['fps', 'Frame counter', Fps.on ? 'On' : 'Off']] : []),
  ...(document.documentElement.requestFullscreen
    ? [['full', 'Full screen', document.fullscreenElement ? 'On' : 'Off']]
    : []),
];
function options() {
  $('tmain').hidden = true;
  $('topt').hidden = false;
  $('topt').innerHTML =
    optRow()
      .map(([i, n, v]) => `<button data-o="${i}"><span>${n}</span><i>${v}</i></button>`)
      .join('') + '<button data-o="back">Back</button>';
}
$('tset').onclick = options;
$('topt').onclick = async e => {
  const b = e.target.closest('button');
  if (!b) return;
  const o = b.dataset.o;
  if (o == 'back') {
    $('topt').hidden = true;
    $('tmain').hidden = false;
    return;
  }
  if (o == 'snd') $('snd').click();
  if (o == 'art') {
    game.mode ^= 1;
    ui();
  }
  if (o == 'rich') $('rch').click();
  if (o == 'fire') {
    SHOW.fire = SHOW.bend = SHOW.shim = SHOW.fire ? 0 : 1;
    keep1('show2', SHOW);
  }
  if (o == 'bodies' || o == 'motion') {
    SHOW[o] = o == 'bodies' ? (SHOW.bodies ? 0 : 1) : (SHOW.motion + 1) % 4;
    keep1('show2', SHOW);
    for (const k in faces) delete faces[k];
  }
  if (o == 'share') Track.flip();
  if (o == 'nick') return askNick(options);
  if (o == 'fps') Fps.flip();
  if (o == 'shk') {
    shaky ^= 1;
    keep1('shake', shaky);
  }
  if (o == 'full')
    try {
      await (document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen());
    } catch {}
  keep1('opts', { snd: game.snd, mode: game.mode, rich: game.rich });
  options();
};
$('home').onclick = () => {
  Title.open();
};
