// Starts the big mine floor instead of the game. Always last

import { SHOW } from '../core/flags.js';
import { around } from '../core/hooks.js';
import { boot, reskin } from '../core/loop.js';
import { Critters } from './critters.js';
import { Glow } from './glow.js';
import { Life } from './life.js';
import { Roam } from './roam.js';
import { Alive } from '../world/alive.js';

around('eachFrame', next => () => {
  next();
  Roam.tick();
  Glow.bake();
});
// The room's own moving things, plus the mine's
const was = Alive.items;
Alive.items = (list, t) => {
  was(list, t);
  Life.items(list, t);
  Critters.items(list, t);
};
SHOW.fire = 0; // the drawn flames, not the rolling ones: they suit this better
reskin();
boot({ ri: 0 });
Roam.start();
