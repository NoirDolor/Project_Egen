# EGEN — The Labyrinth Within

Competition release 1.0. Desktop browser with keyboard and mouse. Follow the double gold chevron and press E to descend. Every fifth floor is a safe haven. Death ends the expedition. The local depth record and settings persist if storage is available.

## Play offline

Open EGEN.html in a desktop browser and click Begin Descent. Grant mouse capture if prompted. Opening the file directly in Brave worked for the prior control build. Some embedded previews block mouse capture.

## First descent

Begin Descent opens a short introduction on your first run of the session. Click Open your eye or press Enter to play immediately. Esc returns to the title. How to play covers the first run. First-time hints can be toggled in Settings. The run ends on death or when you end the expedition through Pause. The result shows your deepest floor, best, time, actual essence collected, kills, distinct sanctuaries visited, sight uses and seed. Descend Again starts on floor 1 and skips the introduction.

If your browser refuses mouse capture, select Play with keyboard. Use arrow keys to look, WASD to move, F to attack, Space to jump and X to dodge. Esc pauses. Switch to mouse in the pause menu to try capture again.

## Stillwater Grove

Every fifth floor opens into an orchard. Follow the lanterns and use E near a service. The jade basin under the vermilion gate is on your left. The smith and red stall on your right share a shop. The monk walks along the second crossing and stops nearby. The violet ring connects discovered sanctuaries. Bellfall's abandoned shrine stays dry.

### Arms and essence

| Weapon | Base damage | Critical chance | Earliest floor | Corrupted cost |
|---|---:|---:|---:|---:|
| Rusty sword | 18 | 8% | 1 | Starting weapon |
| Tempered sword | 42 | 14% | 5 | 95 |
| Revolver | 96 | 18% | 10 | 145 |

Hold attack to strike. Both blades recover in 0.42 seconds. The revolver recovers in 0.64 seconds and reaches 19 metres. Buying tempering replaces the rusty sword. Press 1 or 2 to switch between your blade and revolver.

Critical hits double damage before resistance. A full-health enemy can lose at most 90% of its health from a normal first hit, even if you stack Bloodlust. Guard means that limit applied. A critical hit can kill outright if the damage is sufficient. The displayed hit number is health actually removed. Use Tab to see the active weapon and bonuses.

A full Shinki stores 150 corrupted essence. Tempering leaves 55 for purifying essence, armour and healing. The revolver leaves just 5. If you also want to forge Hōhin, save part of the harvest for the shrine.

At the jade shrine, every 10 corrupted essence yields a weighted roll. Rolls use a dedicated random stream tied to the expedition seed. A roll averages 6.91 pure before overflow. The shrine warns before you spend if fewer than 10 fit and requires room for at least 6.

| Pure gained | 6 | 7 | 8 | 9 | 10 |
|---|---:|---:|---:|---:|---:|
| Chance | 45% | 30% | 16% | 7% | 2% |

### Health and pressure

Each enemy keeps one health roll. Before depth and pressure bonuses the ranges are 35–43 for Briars, 41–64 for Hollows, 64–155 for Ash Eaters and 195–325 for Keepers. Ash Eaters tend toward the upper end. Ranged variants share their family's range. Depth adds 9.2% of the rolled base per floor.

- Thornspitters fire after 0.27 seconds. Darts travel at 24 metres per second. Sidestep, interrupt or take cover.
- Kilncallers brace and track for 0.54 seconds, then hold their aim for 0.32 seconds before firing at 28 metres per second. Dodge as the red crown locks on. Both projectiles fly straight and slow under the Eye.
- Hostile floors pulse every 45 seconds, up to four times. Killing a native monster advances the clock by 15 seconds, even if you have no vessel or it is full. Reinforcements and summoned shades are exempt. Each pulse adds 9% of depth-adjusted base health, 10.5% of base damage at that depth and 3.5 percentage points of resistance. Remaining health scales proportionally. Reinforcements arrive away from you if space permits. Enemy resistance from depth alone rises by half a percentage point per floor after the first, capped at 18%.
- Tab shows the countdown. Menus and Slaughter seals pause it. Up to 90 seconds of pressure from kills carry into each subsequent hostile floor. Bellfall stays quiet. Entering a sanctuary clears the hunt.

## The Long Meadow

- In the main menu, open Settings and type up to eight digits into Map seed. Try 00000345 or clear the field for random layouts. Your choice lasts until you change it or reload the page. Pause, open the pack or check the death screen to see the current code.
- Within this build a seed repeats the floor layout, trap and chest positions, starting enemy placements and blessing rolls. A new descent resets your inventory and progress. Changes to the generator in future builds may change the layout for a given code.
- Floor 2 has 84, 92 or 100 metres of playable width. Look for the aqueduct on the horizon. Follow your sight to find the chest near the entry. Hostile floor sizes and Bellfall retain the v0.9 layouts.
- Briar imps live in Fields of Glass. Ash Eaters live in Cinder Hollow. Hollows travel between regions. Keepers still appear on guardian floors. The first statue introduces the mystery. Later Keep floors can have a single statue and Bellfall retains its full sequence.
- Each full segment of the pure essence bar pays for one use of sight. Insight adjusts the segment width. On a kill, violet or blue wisps return to the relevant counter. Listen for the chime. The inventory updates on the killing blow. Reduced combat effects keeps the gain text and skips the trails.
- After forging Hōhin, activate Butsugen with Q in Fields of Glass and look toward the sun. Let the timer run out and compare the sky.

## Combat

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

- Check narrow passages for seams, rivets or a low wire. The plate springs after 0.245 seconds. The wire releases five bolts after 0.155 seconds. Watch the mechanism and listen for the snap. Jump early. Walking straight through can get you hit. Egen slows both mechanisms.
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
- Mouse look requires pointer lock. Start with Begin Descent. Move the mouse to look. Esc releases the mouse and pauses. Click the backdrop or Resume to recapture. The game waits for actual pointer lock. On a restricted preview, open the game directly or extract EGEN.html and open it in a desktop browser. V toggles the visible weapon.
- Hold left click or F to auto-target in front of you. Right click dodges. Keys 1 and 2 equip the sword and revolver.
- Q reveals a route and hazards, slowing the world for five seconds. The gold path can cross a trap. Sidestep or jump over the red marks.
- E to descend or use sanctuary services away from the exit. Tab opens the pack. Esc pauses.

## Playtest milestones
- Floor 1 costs 8 maximum HP per activation. On floor 2, use Q to find the off-path chest and press E to retrieve Shinki with 20 pure essence. If skipped, the chest returns on later hostile floors. Repeated presses while sight is active do not charge or refresh it. Hunt for corrupted essence after that.
- Keepers on floors 4, 9, 14 and so on hold the Hōhin recipe. Killing them is optional. A cleared floor yields only shade on return.
- At a sanctuary choose one blessing, then approach the person or place you need and press E. Jade offers purification and forging, red sells arms and armour, gold marks the blind monk and violet opens travel. Each 5 pure restores up to 8 lost capacity. Healing current HP is separate. Only discovered sanctuaries are waygate destinations. After reaching floor 10, travel back to 5 and descend through cleared floors to harvest shade.
- Forge Hōhin with the recipe, 30 shade, 40 pure and 75 corrupted. Use Q and look up in Fields of Glass.
- One seed per expedition. Progress is session-only. There is no account, tracking or remote leaderboard.

## Files
main.js handles gameplay and menus. hazards.js drives physical traps, projectile timing and Slaughter array waves. combat.js controls critical rolls, attack timing, monster projectiles, pulse strength and reinforcements. impact.js drives hit reactions, contact effects and death poses in both renderers. soundscape.js synthesizes positional effects locally. labyrinth.js generates seeded levels and navigation. render.js builds Three.js scenes. software.js draws an alternative first-person view without WebGL. The two renderers share gameplay but differ visually. The generated title art is in public/gate.webp. The bestiary portraits and masonry are original generated art. Both renderers use the same articulated geometry from creatures.js. models.js defines the weapons, bell, chimes, travelling pack, sanctuary landmarks, trees and residents. facets.js builds shared geometry. software-figures.js projects the same meshes in the CPU fallback. Other visuals and effects are procedural. See public/credits.txt for Three.js and font licenses.

The simulation tests stub rendering or DOM interactions. They do not measure GPU performance or replace playtesting.


## Future playtests

- Revisit both open-field and labyrinth dimensions after testing the new combat pacing. Keep their v0.9 dimensions for this release.
- Refine death animation weight and timing without delaying loot or cage release.
- Compare weapon affordability with purification, healing and the cost of forging Hōhin.
