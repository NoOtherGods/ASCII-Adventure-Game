// Moving things over time

const anim = (d, f = () => {}) => new Promise(res => game.anims.push({ t: 0, d, f, res }));
const wait = anim;
function fightStep(dt) {
  for (const a of [...game.anims]) {
    a.t += dt;
    a.f(Math.min(1, a.t / a.d));
    if (a.t >= a.d) {
      game.anims.splice(game.anims.indexOf(a), 1);
      a.res();
    }
  }
}
