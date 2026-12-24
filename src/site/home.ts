import { $, calm, reveal, rouse, site, tray } from './site';
import { HERO, hero, type Show } from './show';
import './home.css';

// ---- the big tray ----
const main = tray($('hero'), hero(), { cap: 44 });
const next = () => { const s = main.show ?? (calm.matches ? rouse(main) : null); if (!s) { $<HTMLAnchorElement>('start').click(); return; } if (calm.matches) { s.turn = (s.turn + 1) % HERO.length; s.jump(HERO[s.turn]); return; } const i = s.turn; s.cue(function* (q) { yield* q.rake(HERO[i % HERO.length]); yield* hero(i)(q); }); };
$('more').addEventListener('click', next); $('hero').addEventListener('click', next);

// ---- coming back ----
let last = ''; try { last = localStorage.getItem('sandbox:last') ?? ''; } catch { /* private window */ }
if (last) { const a = $<HTMLAnchorElement>('skip'); a.hidden = false; a.textContent = 'Carry on where you were'; a.href = 'play.html#' + encodeURIComponent(last); }
new IntersectionObserver(e => { document.body.classList.toggle('past', !e[0].isIntersecting); }).observe($('start'));

// ---- the guess ----
let away = false; const back = $<HTMLButtonElement>('back'), picks = $('picks'), say = (s: Show) => { s.play = null; if (away) s.once('Remove the Sun from the solar system.'); else s.once('Watch the planets go round the Sun.'); };
const sun = tray($('sun'), null, { first: 'space', ready: say });
const go = (gone: boolean) => { away = gone; back.hidden = false; back.textContent = gone ? 'Put the Sun back' : 'Take it away again'; if (sun.show) say(sun.show); reveal(sun.host); };
back.addEventListener('click', () => go(!away));
picks.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return; const mine = b.dataset.a!; picks.querySelectorAll('.mine').forEach(q => q.classList.remove('mine')); b.classList.add('mine'); picks.classList.add('told'); picks.querySelector('[data-a=straight]')!.classList.add('right');
  $('answer').textContent = (mine === 'straight' ? 'Yes. ' : mine === 'falls' ? 'There is nothing left to fall to. ' : 'Only the Sun was turning it. ') + 'It sails straight on, at 30 km a second.'; go(true);
});
site();
