# Science Sandbox

**Write an experiment. Watch it happen in sand.**

[Start here](https://amogh-code.github.io/science-sandbox/) or [go straight to the sand](https://amogh-code.github.io/science-sandbox/play.html). [How it works](https://amogh-code.github.io/science-sandbox/how.html) says what was checked and what was not.

![A hammer and a feather landing together on the Moon](public/pictures/moon.jpg)

Type a sentence like "Drop a piano and a cat from the Eiffel Tower." or "What if the Sun disappeared?" and it happens in a tray of sand. Press **?** and the sandbox runs the experiment up to a hundred times and tells you what changes the result.

| | Phone | Laptop |
|---|---|---|
| Change a number | tap it, then pull the dial | drag it, scroll over it, or arrow keys |
| Swap a word | tap it, choices rise from the bottom | click it |
| Write your own | the pencil | just start typing |
| Next | flick the sand sideways | right arrow |
| Again | the round arrow | space |

| | |
|---|---|
| ![](public/pictures/prism.jpg) | ![](public/pictures/galaxies.jpg) |
| ![](public/pictures/pond.jpg) | ![](public/pictures/question.jpg) |

## What it can do

40 kinds of experiment: falling, throwing, ramps, pendulums, springs, dominoes, wrecking balls, crashes, seesaws, pulleys, floating, orbits, the solar system, black holes, galaxies, craters, a tunnel through the Earth, ripples, two slits, sirens, singing plates, prisms, raindrops, lenses, wind, gold foil, magnets, single electrons, gas, radioactive decay, epidemics, foxes and rabbits, animal coats, marbles through pegs, dice, needles and peas.

There is no chatbot and no server. A small grammar reads the sentence, and everything runs in the page.

## Checked against real measurements

| What | Real | Sandbox |
|---|---|---|
| Particles bouncing off gold at 9 angles (1913) | counted by eye | within 27% over a 4,000-fold range |
| Flu in a boarding school (1978), two numbers fitted | up to 298 boys in bed | off by 17 boys on a typical day |
| Falling raindrops, 0.2 to 2 mm (1949) | 0.72 to 6.49 m/s | within 6% |
| Length of the year on 8 planets | 88 days to 165 years | within 0.6% |
| Jump from the edge of space (2012) | 260 s of free fall, 377 m/s | within 2% and 5% |

Reading was tested on 107 handwritten sentences. 105 went to the right experiment the first time. The two that did not were then fixed.

## Run it yourself

```
npm install
npm run dev
npm test
npm run build
```

`tools/play.mjs` plays all three pages in a real browser, as a laptop and as a phone, and breaks them on purpose. `tools/pace.mjs` times every experiment with the processor slowed down four times. `tools/pictures.mjs` and `tools/start-pictures.mjs` make every picture by running the experiments.

## Where things are

- `index.html` is the start page, `play.html` the sandbox, `how.html` how it works
- `src/start` runs the three small trays on the start page
- `src/lang` reads sentences and answers questions
- `src/kinds` holds the 40 experiments
- `src/engine` holds the physics
- `src/tray` draws the sand
- `src/know` holds planets, things, materials and the real measurements

## Limits

Most scenes are flat. Small things are drawn bigger than life. Crater sizes can be off by a third. Outbreaks, foxes and rabbits are simple dots with simple rules, not forecasts. No chemistry and no circuits. Not yet tried on a real phone, in Safari or in Firefox. Nobody has measured whether playing with it teaches anything.

MIT licence. The font is Quicksand (Open Font License).
