// Draws the wallpapers off the main thread, so they can never hold up typing, scrolling or start-up.
import { start } from './runner.js';

const live = new Map();
onmessage = ({ data: m }) => {
  if (m.type === 'start') {
    try {
      live.set(m.key, start(m.canvas.getContext('2d', { alpha: false }), m, () => postMessage({ key: m.key, ok: true })));
    } catch (e) { postMessage({ key: m.key, ok: false, error: String(e) }); }
  } else if (m.type === 'run') live.get(m.key)?.run(m.run);
  else if (m.type === 'stop') { live.get(m.key)?.stop(); live.delete(m.key); }
};
