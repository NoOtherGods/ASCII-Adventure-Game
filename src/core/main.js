// Starts the game. Always last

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
