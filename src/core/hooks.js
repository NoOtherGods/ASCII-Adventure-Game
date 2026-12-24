// Moments other files can add to. The owner writes   const endTurn = moment('endTurn', async function () {...})
// and anyone else can wrap it with                   around('endTurn', next => async (...a) => { ...; await next(...a); ... })
// The last one added runs outermost. Asking for a moment that doesn't exist is an error, so nothing breaks quietly.

const moments = {};
export const moment = (name, run) => {
  moments[name] = run;
  return (...a) => moments[name](...a);
};
export const around = (name, wrap) => {
  if (!moments[name]) throw Error('There is no moment called ' + name);
  moments[name] = wrap(moments[name]);
};
