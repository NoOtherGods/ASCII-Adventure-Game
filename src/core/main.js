// Starts the game. Always last

import { game } from './game.js';
import { boot, reskin } from './loop.js';
import { me } from './state.js';
import { runLabel } from '../run/run.js';

reskin();
runLabel();
window.claude?.hot?.snapshot(() => ({
  ri: game.ri,
  mode: game.mode,
  lamp: game.lamp,
  rich: game.rich,
  pos: [me.x, me.y],
}));
if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
else boot(window.claude?.hot?.data);
