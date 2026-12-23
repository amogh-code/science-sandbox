import './style.css';
import { App } from './ui/app';
import { TOUR } from './ui/tour';
import { page } from './ui/page';

declare global { interface Window { sandbox: App; lost(why: string, act: string): void } }
const start = async () => {
  page();
  await Promise.race([document.fonts.load('700 60px Quicksand', 'Drop a hammer'), new Promise(r => setTimeout(r, 2500))]);
  let app: App; try { app = new App(); } catch { document.querySelector('.wall')!.remove(); window.lost('This browser cannot draw the sand. It needs WebGL 2.', 'Try again'); return; }
  const open = (h: string, rake: boolean) => { let t = ''; try { t = decodeURIComponent(h.replace(/^#/, '')); } catch { /* a broken link starts fresh */ } const [a, q] = t.split(' ~ '); if (!a) { app.show(TOUR[0], rake); return; } if (q) app.show(q, rake, a); else app.show(a, rake); };
  if (location.hash.length > 1) { app.hold = false; open(location.hash, false); } else app.show(TOUR[0], false);
  document.getElementById('wall')!.addEventListener('click', e => { const a = (e.target as HTMLElement).closest('a'); if (!a) return; e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); app.hold = false; open(a.hash, true); });
  addEventListener('hashchange', () => { app.hold = false; open(location.hash, true); });
  // A phone can take the graphics chip away at any time. Say so, and come back by ourselves if it returns.
  const sand = document.getElementById('sand')!; sand.addEventListener('webglcontextlost', e => { e.preventDefault(); app.still = true; window.lost('The sand slipped off the tray.', 'Put it back'); }); sand.addEventListener('webglcontextrestored', () => location.reload());
  window.sandbox = app; app.start(); document.documentElement.classList.remove('loading');
};
start().catch(() => window.lost('Something jammed.', 'Try again'));
