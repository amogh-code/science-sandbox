import './style.css';
import { App } from './ui/app';
import { TOUR } from './ui/tour';
import { page } from './ui/page';

const start = async () => {
  page();
  await Promise.race([document.fonts.load('700 60px Quicksand', 'Drop a hammer'), new Promise(r => setTimeout(r, 2500))]);
  let app: App; try { app = new App(); } catch { document.getElementById('flat')!.hidden = false; document.getElementById('line')!.style.color = 'inherit'; document.getElementById('line')!.textContent = TOUR[0]; return; }
  const open = (h: string, rake: boolean) => { const [a, q] = decodeURIComponent(h.replace(/^#/, '')).split(' ~ '); if (!a) return; if (q) app.show(q, rake, a); else app.show(a, rake); };
  if (location.hash.length > 1) { app.hold = false; open(location.hash, false); } else app.show(TOUR[0], false);
  document.getElementById('wall')!.addEventListener('click', e => { const a = (e.target as HTMLElement).closest('a'); if (!a) return; e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); app.hold = false; open(a.hash, true); });
  addEventListener('hashchange', () => { app.hold = false; open(location.hash, true); });
  (window as unknown as { sandbox: App }).sandbox = app; app.start();
};
start();
