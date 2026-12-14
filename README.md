# Dodo Forest

**[Play Dodo Forest in your browser](https://dodo-forest-mauritius.web.app/)**

Choose Didi or Tiko on the home screen, explore the [island map](https://dodo-forest-mauritius.web.app/island.html) or open your [discovery passport](https://dodo-forest-mauritius.web.app/island.html#passport). Use **Pause → Choose a story** to switch adventures. Progress is stored in this browser for the site you play on. Saves from GitHub Pages stay on that site and do not transfer automatically.

One evening the forest goes quiet. Help Didi mend her nest, follow a blue feather beyond the clearing and bring the island’s song home to the chicks.

![Didi and Ziggy beside the wooden bridge in Bamboo Valley](images/bamboo-valley.jpg)

## Tiko and the Flying Dodo

Choose **Play as Tiko** on the home screen, or [start in the village](https://dodo-forest-mauritius.web.app/tiko.html). Build a flying cart, race through [Port Louis Market](https://dodo-forest-mauritius.web.app/tiko.html#market) and sail through [The Harbour Lights](https://dodo-forest-mauritius.web.app/tiko.html#harbour). The stories save progress separately.

For the earlier offline edition, save [Tiko’s adventure](https://github.com/lolepaille/dodo-forest/raw/refs/heads/main/offline/tiko.html) as `tiko.html` alongside Didi’s `index.html`. Each file also plays independently.

## Didi and the Secret of the Singing Tree

[Download the single-file game](https://github.com/lolepaille/dodo-forest/raw/refs/heads/main/offline/index.html) and open it in a browser with WebGL 2. The game runs offline and includes the models, paintings, music and recorded dialogue.

Choose **Begin the story** for all seven chapters. **Explore the island** starts at the map with a separate save. Cross the bridge in Bamboo Valley, catch fruit in Mango Grove and follow the hatchlings to Coral Lagoon. Bring all three sounds to Moonlight Mountain, then return to the glowing Singing Tree to conduct the evening concert. Meet one of twelve friends, turn the model around and answer a question to grow a flower beside the nest.

| Action | Keyboard |
| --- | --- |
| Move | WASD or arrow keys |
| Hop | Space |
| Peck, carry or interact | E |
| Meet an animal | F |
| Map and field book after chapter two | Tab and J |
| Close or skip | Escape |

Touch and gamepad controls are also supported. Each browser saves progress locally. Changing devices or switching between a downloaded file and a website starts a separate save.

## Build

The standalone adventures are in `offline/index.html` and `offline/tiko.html`. To rebuild them from the source and embedded assets, install Node.js and run these commands from the repository root.

```sh
npm ci
npm run build
```

Run `npm run serve` with Python 3 installed to test at [localhost](http://127.0.0.1:8080/). This serves the offline edition. GitHub Pages publishes the redirects in `docs/` from `main`. The Firebase app is deployed separately.

## Test

With Chrome installed, run these commands from the repository root. Tests use temporary browser profiles.

```sh
npm install --no-save --package-lock=false playwright-core
npm run build:qa
cd chapter-01
node checks/route.cjs
node checks/storybook.cjs
node checks/island.cjs
node checks/regions.cjs
node checks/placement.cjs
node checks/pickups.cjs
node checks/dives.cjs
node checks/revisits.cjs
node checks/release.cjs
node checks/covers.cjs
node checks/gamepad.cjs
node checks/wildlife.cjs
```

The QA build stays outside the published folder. The release, gamepad and wildlife checks use the standalone game directly.

## Storybook interface

The [interface artwork](chapter-01/storybook) includes the controls, animal portraits and puzzle cues. The build embeds the three sprite sheets and [Fraunces](chapter-01/storybook/Fraunces-LICENSE.txt) for offline play. The buttons keep their text, input handlers and keyboard focus in HTML. The storybook check verifies title, music puzzle and Mango Grove controls at six viewport sizes.

## Credits

Built with [Three.js](THREE-LICENSE.txt). Wildlife learning draws on the [Mauritian Wildlife Foundation’s forest guide](https://www.mauritian-wildlife.org/news/2025-03-21/international-day-of-forests--mauritian-forests-sustain-endemic-wildlife) and [work on Île aux Aigrettes](https://www.mauritian-wildlife.org/news/2024-06-06/anou-protez-nou-bann-zil--mautourco-driverguides-visit-ile-aux-aigrettes).
