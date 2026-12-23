import { TOUR, slug } from './tour';
export function page() {
  const wall = document.getElementById('wall')!, first = 12; TOUR.forEach((t, i) => { const li = document.createElement('li'); li.hidden = i >= first; const a = document.createElement('a'); a.href = '#' + encodeURIComponent(t); a.dataset.touch = ''; const img = document.createElement('img'); img.loading = 'lazy'; img.alt = ''; img.width = 640; img.height = 400; img.src = `trays/${slug(t)}.jpg`; img.onerror = () => { img.remove(); a.classList.add('blank'); }; const s = document.createElement('span'); s.textContent = t; a.append(img, s); li.append(a); wall.append(li); });
  const more = document.createElement('li'); more.className = 'more'; const b = document.createElement('button'); b.className = 'pill'; b.dataset.touch = ''; b.textContent = `Show all ${TOUR.length}`; b.onclick = () => { wall.querySelectorAll('li').forEach(l => { l.hidden = false; }); more.remove(); }; more.append(b); wall.append(more);
}
