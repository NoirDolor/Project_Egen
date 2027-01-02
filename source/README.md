# EGEN — The Labyrinth Within

Desktop playtest 0.8 • Aftershock. Follow the double gold chevron and press E to descend. Every fifth floor is a safe haven. Death ends the expedition. The local depth record and settings persist if storage is available.

## Play offline

Open EGEN.html in a desktop browser and click Begin Descent. Grant mouse capture if prompted. Opening the file directly in Brave worked for the prior control build. Some embedded previews block mouse capture.

## Combat in 0.8

- Hit a Hollow during its first wind-up. Interrupted confirms the attack stopped. A braced enemy still takes damage and continues its attack. Keep watching the amber warning.
- Try the tempered sword and revolver after a market visit. An impact catches the blade briefly. Attack timing, damage, automatic targeting and mouse sensitivity are unchanged.
- The four creatures fall differently. The kill counts immediately. Only essence that fits into storage leaves a trail towards you. Violet marks corrupted essence and pale blue marks shade.
- In Settings, Reduced combat effects dims the injury vignette, removes impact and muzzle flashes, and cuts the number of sparks. Sound effects has a separate switch.

## The bellmaker

- On Floor 1, approach the lantern on the left. Face the travelling pack and press E outside combat. The journal is optional. Return to the marked packs on Floors 2, 3 and 8. A visit to the home in Bellfall changes the final page.
- Listen for the bell when you read. Look up when using Egen near the entrance and check the tiny eye in the sword guard.
- Compare both sword cuts, the chipped iron and the tempered steel blades, and the revolver recoil after visiting the market. V hides the weapon.
- Look for the Hollow’s little bells, the imp’s moving frill, the Ash Eater’s furnace and the Keeper’s turning halo.

## Traps and exploration

- Check narrow passages for seams, rivets or a low wire. The plate clicks and springs after 0.56 seconds. The wire snaps and releases three crossbow bolts after 0.39 seconds. Jump before touching a trap, or keep moving when it triggers. Egen slows both mechanisms.
- Press Q to reveal every kind of trap in red. Look toward one to identify it. Arrays are invisible to the naked eye. Tripwires replace the damaging false descent.
- Slaughter arrays only form in open chambers. A cage 11.1 metres across rises around you. Fight six to ten enemies depending on depth. Pairs of shades emerge at least four metres away, at roughly two-second intervals on early floors. The cage stays closed between waves. The counter shows how many shades you have slain.
- Floor 7 is Bellfall, an abandoned village. Its ruined shrine offers no services. Look for a wooden horse by the lamp on the left. Explore the house and use E to investigate.
- The offline build includes original material textures for the floor, grass, wood and cobbles. WebGL and the software renderer use different geometry and lighting.

## Other things to try

- Walk up to the blindfolded figure just ahead and to your right on Floor 1. Face it and press E while out of combat.
- Watch the amber markers. The bar above the crosshair fills as an enemy prepares its attack. Red marks seen during Egen still indicate hidden traps.
- A Hollow can be interrupted during its rake. Sidestep an imp once it lines up a leap. Jump late in the Ash Eater’s wind-up. A Keeper hits the centre first, then the surrounding ring. Step inside the smaller circle after the first hit, or move well outside both.
- Listen for nearby creatures and the change in footsteps between floors. Directional sounds work best in stereo. Settings can mute the game.
- Revisit an effigy after forging Hōhin.

## Run from source on Windows
Use Node.js 24. Open a terminal in the source folder and run these commands in order.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run dev
```

Open the localhost address printed by Vite. Run `npm.cmd run portable` to create a new standalone EGEN.html in the source directory. To create a static deployment, run `npm.cmd run build` and serve the contents of dist at the site root. Never upload the development folder to a public static host.

## Controls
- WASD to move, mouse to look, Shift to run, Space to jump.
- The browser must grant pointer lock. Start with Begin Descent. Move the mouse to look. Esc releases the mouse and pauses. Click the backdrop or Resume to recapture. The game waits for actual pointer lock. On a restricted preview, open the game directly or extract EGEN.html and open it in a desktop browser. V toggles the visible weapon.
- Hold left click or F to auto-target in front of you. Right click dodges. Keys 1 and 2 equip the sword and revolver.
- Q reveals a route and hazards, slowing the world for five seconds. The gold path can cross a trap. Sidestep or jump over the red marks.
- E to descend or use sanctuary services away from the exit. Tab opens the pack. Esc pauses.

## Playtest milestones
- Floor 1 costs 8 maximum HP per activation. On floor 2, use Q to find the off-path chest and press E to retrieve Shinki with 20 pure essence. If skipped, the chest returns on later hostile floors. Repeated presses while sight is active do not charge or refresh it. Hunt for corrupted essence after that.
- Keepers on floors 4, 9, 14 and so on hold the Hōhin recipe. Killing them is optional. A cleared floor yields only shade on return.
- At a sanctuary choose one blessing, then approach a stall and press E. Jade offers purification and forging, red sells arms and armour, gold marks the blind monk and violet opens travel. Each 5 pure restores up to 8 lost capacity. Healing current HP is separate. Only discovered sanctuaries are waygate destinations. After reaching floor 10, travel back to 5 and descend through cleared floors to harvest shade.
- Forge Hōhin with the recipe, 30 shade, 40 pure and 75 corrupted. Look up in Fields of Glass.
- One seed per expedition. Progress is session-only. There is no account, tracking or remote leaderboard.

## Files
main.js handles gameplay and menus. hazards.js drives physical traps, projectile timing and Slaughter array waves. combat.js controls attack timing and collision. impact.js drives hit reactions, contact effects and death poses in both renderers. soundscape.js synthesizes positional effects locally. labyrinth.js generates seeded levels and navigation. render.js builds Three.js scenes. software.js draws an alternative first-person view without WebGL. The two renderers share gameplay but differ visually. The generated title art is in public/gate.webp. The bestiary portraits and masonry are original generated art. Both renderers use the same articulated geometry from creatures.js. models.js defines the weapons, bell, chimes and travelling pack. facets.js builds shared geometry. software-figures.js projects the same meshes in the CPU fallback. Other visuals and effects are procedural. See public/credits.txt for Three.js and font licenses.

The simulation tests stub rendering or DOM interactions. They do not measure GPU performance or replace playtesting.
