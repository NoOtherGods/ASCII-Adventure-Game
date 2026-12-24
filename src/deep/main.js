// Starts the big mine floor instead of the game. Always last

import { around } from '../core/hooks.js';
import { boot, reskin } from '../core/loop.js';
import { Life } from './life.js';
import { Roam } from './roam.js';
import { Alive } from '../world/alive.js';

around('eachFrame', next => () => {
  next();
  Roam.tick();
});
// The room's own moving things, plus the mine's
const was = Alive.items;
Alive.items = (list, t) => {
  was(list, t);
  Life.items(list, t);
};
reskin();
boot({ ri: 0 });
Roam.start();
