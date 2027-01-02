# EGEN: The Labyrinth Within

**[Play EGEN in your browser](https://egen-labyrinth-within-7v2.valiantlabel128.chatgpt.site)** · [Controls](#controls) · [Run locally](#run-locally) · [Credits](#credits)

![EGEN — A lone traveller faces a golden eye above a ruined city](source/public/gate.webp)

> How much life will you trade for sight?

EGEN is a first-person roguelike about descending as far as you can on a single life. You wake inside a labyrinth with no memory of entering it. Somewhere below, something is calling you home.

Press **Q** and the way down appears in gold. Hidden traps glow red. Time slows. Five seconds later, the path fades, but the **8 maximum HP** you gave up are still gone.

## Your first descent

1. **Find the gold double chevron.** Press **E** beside it to descend. The route revealed by your eye can cross a trap.
2. **Decide which fights are worth taking.** Every 45 seconds, a pulse strengthens the floor and calls reinforcements. Each native monster you kill brings the next pulse 15 seconds closer. Some of that pressure follows you downstairs.
3. **Look for Shinki on floor 2.** Follow its marker with Q and open the chest. The vessel starts with enough pure essence for two uses of sight. It also lets you harvest corrupted essence from monsters.
4. **Reach Stillwater Grove on floor 5.** Spend corrupted essence on weapons, or offer it at the jade shrine for a chance at 6–10 pure essence per 10 corrupted. Use pure essence to power sight or restore lost maximum health.

Every fifth floor is a sanctuary. Between them, a stone passage can give way to a sunlit meadow. If you pass a blindfolded statue, try looking back.

## Controls

Play on a desktop browser with a keyboard and mouse. Choose **Begin Descent** and allow mouse capture when prompted.

| Action | Input |
| --- | --- |
| Move / look | WASD / Mouse |
| Sprint / jump | Left Shift / Space |
| Attack a target in front of you | Hold left click or F |
| Dodge | Right click |
| Open the eye | Q |
| Interact or descend | E |
| Equip blade / revolver | 1 / 2 |
| Open pack | Tab |
| Toggle weapon visibility | V |
| Pause and release mouse | Esc |

If your browser blocks mouse capture, choose **Play with keyboard**. Use the arrow keys to look, **F** to attack and **X** to dodge.

## One more run

Death ends the expedition. Choose **Descend Again** to start on floor 1. To revisit a particular layout, copy the map seed from the pause or results screen into **Settings → Map seed**. Leave it blank for a fresh descent.

Your best depth and settings stay in your browser when local storage is available. Closing the page ends the current run.

## Run locally

**Offline play** — Download [EGEN.html](EGEN.html) and open it in a desktop browser. The standalone build includes the game assets.

**Development** — Install Node.js 24 and run the following from the repository root.

```bash
cd source
npm ci
npm test
npm run dev
```

Open the local URL printed by Vite. In Windows PowerShell, use `npm.cmd` if script execution is restricted.

| Command from `source/` | Result |
| --- | --- |
| `npm test` | Checks generation, traps, combat, progression and scene behaviour |
| `npm run build` | Creates a static web build in `source/dist/` |
| `npm run portable` | Bundles the game into `source/EGEN.html` |

After rebuilding the standalone game, copy `source/EGEN.html` to the repository root to update the download.

<details>
<summary>Explore the source code</summary>

- [main.js](source/main.js) handles the game loop, input, menus and progression.
- [labyrinth.js](source/labyrinth.js) generates seeded floors and finds paths.
- [combat.js](source/combat.js) and [hazards.js](source/hazards.js) handle attacks, pulses, traps and arrays.
- [render.js](source/render.js) and [software.js](source/software.js) provide WebGL and software rendering.
- [soundscape.js](source/soundscape.js) synthesizes positional sound effects.

</details>

## Credits

Created for the **Astra 6.3 Game Builders Challenge**. I designed the world, story and mechanics, playtested each build and directed the revisions. I used ChatGPT to develop the implementation and generate artwork.

Built with JavaScript, Three.js, WebGL and Vite. Typography uses Cinzel, EB Garamond and IBM Plex Mono. See [third-party credits and licences](source/public/credits.txt).
