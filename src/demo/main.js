// Starts the demo instead of the game. Always last

import { around } from '../core/hooks.js';
import { boot, reskin } from '../core/loop.js';
import { Demo } from './demo.js';
import { runLabel } from '../run/run.js';

around('eachFrame', next => () => {
  next();
  Demo.tick();
});
reskin();
runLabel();
boot({ ri: 0 });
Demo.start('home');
