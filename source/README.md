# EGEN — The Labyrinth Within

Desktop playtest 0.2. Follow the double gold chevron and press E to descend. Every fifth floor is a safe haven. Death ends the expedition. The local depth record and settings persist if storage is available.

## Run from source on Windows
Use Node.js 24. Open a terminal in the source folder and run these commands in order.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run dev
```

Open the localhost address printed by Vite. To create a static deployment, run `npm.cmd run build` and serve the contents of dist at the site root. Never upload the development folder to a public static host.

## Controls
- WASD to move, mouse to look, Shift to run, Space to jump.
- Native pointer lock releases in menus. If a browser blocks it, move the mouse freely, hold near an edge to keep turning, or use left/right arrows. Click inside the game to retry.
- Hold left click or F to auto-target in front of you. Right click dodges. Keys 1 and 2 equip the sword and revolver.
- Q reveals a route and hazards, slowing the world for five seconds. The gold path can cross a trap. Sidestep or jump over the red marks.
- E to descend or use sanctuary services away from the exit. Tab opens the pack. Esc pauses.

## Playtest milestones
- Floor 1 costs 8 maximum HP per activation. On floor 2, walk up to the glowing chest and press E to retrieve Shinki with 20 pure essence. If skipped, the chest returns on later hostile floors. Repeated presses while sight is active do not charge or refresh it. Hunt for corrupted essence after that.
- Keepers on floors 4, 9, 14 and so on hold the Hōhin recipe. Killing them is optional. A cleared floor yields only shade on return.
- At a sanctuary choose one blessing, then approach a stall and press E. Jade offers purification and forging, red sells arms and armour, gold marks the blind monk and violet opens travel. Each 5 pure restores up to 8 lost capacity. Healing current HP is separate. Use travel to return to an earlier floor, harvest shade and descend again.
- Forge Hōhin with the recipe, 30 shade, 40 pure and 75 corrupted. Look up in Fields of Glass.
- One seed per expedition. Progress is session-only. There is no account, tracking or remote leaderboard.

## Files
main.js handles gameplay and menus. labyrinth.js generates seeded levels and navigation. render.js builds Three.js scenes. software.js draws an alternative first-person view without WebGL. The two renderers share gameplay but differ visually. The generated title art is in public/gate.webp. The painted monster sprites and masonry are original generated art. Switch off painted sprites in Settings for the geometric enemies. Other visuals and effects are procedural. See public/credits.txt for Three.js and font licenses.

The simulation tests stub rendering or DOM interactions. They do not measure GPU performance or replace playtesting.
