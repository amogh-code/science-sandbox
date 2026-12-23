import { TOUR, slug } from './tour';
export function page() {
  const wall = document.getElementById('wall')!, first = 12; TOUR.forEach((t, i) => { const li = document.createElement('li'); li.hidden = i >= first; const a = document.createElement('a'); a.href = '#' + encodeURIComponent(t); a.dataset.touch = ''; const img = document.createElement('img'); img.loading = 'lazy'; img.alt = ''; img.width = 640; img.height = 400; img.src = `trays/${slug(t)}.jpg`; const s = document.createElement('span'); s.textContent = t; a.append(img, s); li.append(a); wall.append(li); });
  const proof = document.getElementById('proof')!; for (const [id, t] of [['gold', 'Particles bouncing off gold, counted by eye in 1913.'], ['flu', 'Boys sick in bed at a boarding school in 1978.'], ['rain', 'Raindrops of every size, timed in 1949.'], ['years', 'The year on all eight planets.']]) { const li = document.createElement('li'), img = document.createElement('img'), s = document.createElement('span'); img.src = `proof/${id}.jpg`; img.alt = t + ' The pebbles sit on the groove.'; img.loading = 'lazy'; img.width = 1000; img.height = 600; s.textContent = t; li.append(img, s); proof.append(li); }
  const more = document.createElement('li'); more.className = 'more'; const b = document.createElement('button'); b.className = 'pill'; b.dataset.touch = ''; b.textContent = `Show all ${TOUR.length}`; b.onclick = () => { wall.querySelectorAll('li').forEach(l => { l.hidden = false; }); more.remove(); }; more.append(b); wall.append(more); fold();
}

const link = (t: string, u: string) => `<a href="${u}">${t}</a>`;
function fold() {
  const put = (id: string, items: string[]) => { document.getElementById(id)!.innerHTML = `<ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>`; };
  put('how', [
    'Your sentence is read by a small hand-written grammar in this page. It finds numbers, units, things, places and verbs, and picks one of 40 experiments. It is not a chatbot, and nothing you type leaves your device.',
    'Each experiment runs on its own engine: falling with real air, orbits, waves, light rays, wind, colliding blocks, bouncing gas, spreading illness and more.',
    'Anything you did not say is filled in, and offered as a small + button so you can change it.',
    'Press ? and it runs the experiment up to a hundred times, changing one thing at a time, then says what it found. Nobody told it the rules. Tap a pebble to go there.',
    'The same sentence always gives the same run, so a link is an experiment you can send.',
  ]);
  put('sources', [
    'Planets: ' + link('JPL orbital elements', 'https://ssd.jpl.nasa.gov/planets/approx_pos.html') + '. Gravity and air: NASA planetary fact sheets.', 'Gold foil counts: ' + link('Geiger and Marsden, 1913', 'https://www.desy.de/~hoffmann/Physik/GeigerMarsden-1913') + '.', 'School flu: ' + link('England, 1978', 'https://search.r-project.org/CRAN/refmans/outbreaks/html/influenza_england_1978_school.html') + '. Two numbers were fitted: how many each boy infected, and for how long.',
    'Drag on a ball: ' + link('Morrison, 2013', 'https://pages.mtu.edu/~fmorriso/cm310/DataCorrelationsforExaminations2013.pdf') + '. Raindrops: Gunn and Kinzer, 1949.', 'Swirls behind a pole: ' + link('Williamson, 1989', 'https://apps.dtic.mil/sti/pdfs/ADA224798.pdf') + '.', 'Jump from the edge of space: ' + link('Red Bull Stratos', 'https://en.wikipedia.org/wiki/Red_Bull_Stratos') + '. The sandbox gets the fall time within 1% and the top speed within 5%.', 'Peas: ' + link('Mendel, 1866', 'https://www-archiv.fdm.uni-hamburg.de/b-online/library/bio201/mendmonoresult.html') + '.',
  ]);
  put('limits', [
    'It knows 40 kinds of experiment. No chemistry, no circuits, no cooking. When it does not know, it says so.', 'Small things are drawn bigger than life, or you would not see them. Slits, atoms and planets are not to scale. The numbers are.', 'Most scenes are flat: two directions, not three.', 'Things it has never heard of become a 1 kg crate until you say what they weigh.', 'Crater sizes can be off by a third. Meteor Crater comes out as 1.5 km; the real one is 1.2 km.', 'Drops wider than 2 mm flatten as they fall. These ones stay round, so they fall too fast.', 'Sick people, foxes and rabbits are simple dots with simple rules. It shows why outbreaks boom and fade. It is not a forecast.', 'The wind picture always uses gentle wind. The number uses yours.',
  ]);
}
