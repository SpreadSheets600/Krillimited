<div align="center">

<a href="https://krillimited.spreadsheets600.workers.dev"><img src="docs/banner.webp" width="100%" alt="Krillimited. A krill-shaped submarine holds a wedge of cheese just under the surface at sunset."></a>

# Krillimited

**Trivia where the obvious answer is the wrong one.**<br>
Say something nobody else would think of, then watch it smash its way to the bottom of the sea.

<a href="https://krillimited.spreadsheets600.workers.dev"><img src="docs/play.png" width="180" alt="Dive in: play Krillimited in your browser"></a>

Free, in your browser, no account.

<img src="docs/dive.webp" width="100%" alt="The prompt is a type of cheese. Someone types Stinking Bishop, the submarine lets go of a wedge of cheese, and it crashes through shelf after shelf and past an anglerfish to land at 1,000 metres as One in a Krillion.">

</div>

<br>
<img src="docs/shelf-1.png" width="100%" alt="">

## How deep can you go?

You get seven prompts and 25 seconds for each. The sub drops your object, and the rarer your answer, the more shelves it breaks. It stays where it lands, and your next answer sends it down from there.

Take "a type of cheese":

| | You land on | You sink | Because you said |
|:-:|:--|--:|:--|
| <img src="docs/tier-plankton.png" width="36" alt=""> | **Plankton** | 100 m | Cheddar. So did everyone. |
| <img src="docs/tier-too-clever.png" width="36" alt=""> | **Too clever** | 150 m | Gouda, the "obscure" one everyone reaches for |
| <img src="docs/tier-schooler.png" width="36" alt=""> | **Schooler** | 300 m | Camembert. You had company. |
| <img src="docs/tier-rare.png" width="36" alt=""> | **Rare** | 600 m | Halloumi |
| <img src="docs/tier-deep-cut.png" width="36" alt=""> | **Deep cut** | 850 m | Wensleydale |
| <img src="docs/tier-krillion.png" width="36" alt=""> | **One in a Krillion** | 1,000 m | Stinking Bishop |
| <img src="docs/tier-miss.png" width="36" alt=""> | **Miss** | 0 m | Something that isn't a cheese |

Seven perfect answers take you to 7,000 m. There is no daily limit, so when it goes badly you just dive again.

<br>
<img src="docs/shelf-2.png" width="100%" alt="">

## Bring your friends

<img src="docs/crew.webp" width="100%" alt="Eight players' objects falling together, each with a name tag, while an anglerfish lunges at Sam's cactus.">

Start a room and send the four-letter code, or the link, to up to seven friends. Everyone gets the same prompts, everyone's objects drop at once, and you find out together who said cheddar.

If you're all on one sofa, pass a single phone or laptop around instead.

<br>
<img src="docs/shelf-3.png" width="100%" alt="">

## What's down there

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/zone-reef.webp" alt="A coral arch in bright, shallow water"><br><b>Sunlit reef</b><br>0 m</td>
    <td align="center" width="25%"><img src="docs/zone-kelp.webp" alt="A blue whale passing behind hanging kelp"><br><b>Kelp forest</b><br>1,000 m</td>
    <td align="center" width="25%"><img src="docs/zone-wreck.webp" alt="A sunken galleon with torn sails"><br><b>Wreck field</b><br>2,000 m</td>
    <td align="center" width="25%"><img src="docs/zone-ruins.webp" alt="A giant stone krill inside a drowned temple"><br><b>Sunken ruins</b><br>3,000 m</td>
  </tr>
  <tr>
    <td align="center" width="25%"><img src="docs/zone-caves.webp" alt="Tall violet and red crystals in a dark cave"><br><b>Crystal caves</b><br>4,000 m</td>
    <td align="center" width="25%"><img src="docs/zone-vents.webp" alt="An undersea volcano streaked with lava and a pink octopus"><br><b>Hydrothermal vents</b><br>5,000 m</td>
    <td align="center" width="25%"><img src="docs/zone-hadal.webp" alt="The skeleton of something enormous"><br><b>Hadal deep</b><br>6,000 m</td>
    <td align="center" width="25%"><img src="docs/zone-palace.webp" alt="A palace with golden domes at the very bottom"><br><b>The krill palace</b><br>7,000 m</td>
  </tr>
</table>

Each run hands you one of nineteen objects to take down with you.

<img src="docs/objects.png" width="100%" alt="Kettle, toaster, cheese, burger, flask, magnet, arcade cabinet, television, globe, mountain, books, letter block, computer, robot, cactus, toadstool, amphora, crested helmet and mystery crate.">

Every sprite, letter and rock in the game is drawn by code, and every sound is synthesised. There are no sprite sheets or audio files to download.

<br>
<img src="docs/shelf-4.png" width="100%" alt="">

## Run it yourself

```sh
git clone https://github.com/SpreadSheets600/Krillimited.git
cd Krillimited
npm install
npm run dev
```

The game and its answer judge start together. The judge uses Workers AI through your own Cloudflare login, so run `npx wrangler login` once first. If the judge can't be reached, any answer the game doesn't already know scores as a Schooler.

```sh
npm test
npm run deploy   # to your own Cloudflare account
```

### Use another model

The default judge is Gemma on Workers AI, set by `LLM_MODEL` in `wrangler.jsonc`. Any OpenAI-compatible API works too. Put this in `.dev.vars`:

```sh
LLM_BASE_URL=http://localhost:11434/v1   # Ollama; or https://api.openai.com/v1 etc.
LLM_MODEL=gemma3
LLM_API_KEY=...                          # not needed for Ollama
```

For a deployed site, set the first two as `vars` in `wrangler.jsonc` and the key with `npx wrangler secret put LLM_API_KEY`. A deployed Worker can't reach an Ollama on your own machine.

### Limits

The Workers AI free plan allows 10,000 neurons a day, roughly 2,300 judged answers. Answers from the built-in prompt bank don't count, and neither does an answer someone nearby already gave to the same prompt, as verdicts are remembered for a month. Past that, unknown answers score as Schoolers until the next day. Each IP address gets 40 API calls a minute.

<br>
<img src="docs/shelf-5.png" width="100%" alt="">

## Under the hood

Preact and Vite in the browser, one Cloudflare Worker behind it.

**The sea.** Sprites are sculpted onto small canvases, then a WebGL2 shader adds the water, rock and light.

| File | What it does |
|:--|:--|
| `src/pix.js` | Sculpting tools and colour ramps |
| `src/sprites.js` | Every object, animal and rock |
| `src/world.js` | What sits at which depth, and which shelves break |
| `src/scene.js` | The submarine, falling, camera and particles |
| `src/shader.js` | Water, rock and light |
| `src/Pixel.jsx` | Lettering, frames and icons |
| `src/sound.js` | Effects and music |

**The prompts.** `src/bank.txt` holds 300 prompts and about 14,500 known answers. Each run draws seven at random, from different categories, and you won't see a repeat until you've been through nearly all of them.

**The judge.** Known answers score instantly, forgiving small typos, plurals and accents. Anything else goes to the model in `worker/llm.js`, which works out what you meant (“bomkeysh” is Byomkesh Bakshi), picks a tier and writes the reaction. If the bank already knows what you meant, the bank's tier wins. Points always come from code, never from the model. When you're running low on prompts you haven't seen, the model writes new ones.

**The rooms.** Each room is a Durable Object named after its code. The server owns the clock, the answers and the scores.

- `worker/rules.js` holds the rules as plain functions, covered by `npm test`. `worker/room.js` adds sockets, storage and alarms.
- `src/room.js` is the browser's connection, which rejoins after a refresh or lost signal. `src/Room.jsx` is the lobby.
- A round ends when everyone connected has answered or time runs out. Before each prompt, everyone lines up at the deepest player's depth so all the objects drop together. Scores stay separate.
- A room is deleted ten minutes after the last player leaves.

<br>

<div align="center">

Inspired by Krillion, and not affiliated with it.

<a href="https://krillimited.spreadsheets600.workers.dev"><b>Go and drop something in the sea</b></a>

</div>
