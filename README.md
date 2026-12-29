<a href="https://nebula-cruise.vercel.app/"><img src="images/hangar.jpg" width="100%" alt="Nebula Cruise — launch an interceptor above the sunlit edge of Aster Prime"></a>

<div align="center">

<a href="https://nebula-cruise.vercel.app/"><img src="images/launch.svg" width="100%" alt="Launch flight — systems online at Aster Prime"></a>

[Pilot guide](#pilot-guide) &nbsp; · &nbsp; [Run locally](#run-locally) &nbsp; · &nbsp; [Flight systems](#flight-systems)

</div>

# Nebula Cruise

An arcade space fighter for the browser. Thread an asteroid field, intercept drones and jump to the next planet with your score intact. Fly from the cockpit or watch the engines burn from behind the ship.

**Single player** &nbsp; / &nbsp; **WebGL 2** &nbsp; / &nbsp; **Keyboard, mouse or touch**

<details>
<summary><strong>▶ Watch a flight in 5 seconds</strong> · Silent GIF with fast motion and a bright jump flash</summary>

<p align="center"><img src="images/flight.gif" width="720" alt="The fighter fires on a drone, switches to the cockpit and jumps from Aster Prime to Ember Reach"></p>

</details>

## Pilot guide

**First intercept** &nbsp; Select **Launch flight** and hold **Space** or **Fire**. A drone starts directly ahead. Keep the red diamond near the center ring for aim assist. When the target breaks apart, follow the red arrows to find the next one.

| Chase camera | Cockpit |
| :--- | :--- |
| [![Twin engines and the surrounding asteroid field](images/combat.jpg)](images/combat.jpg) | [![First-person canopy with scanner and illuminated instruments](images/cockpit.jpg)](images/cockpit.jpg) |
| Watch the wingtips as you bank past rocks. The lower display shows speed, hull and kills. | Read speed on the left and hull on the right. The center scanner shows bearing. Small triangles point up or down for altitude. |

**Aster Prime** &nbsp; Look above the first wave for the Meridian-class carrier. Its illuminated bays mark the stern. The carrier is a stationary obstacle, so give the hull room when boosting.

**Sector jumps** &nbsp; Jump at any time to restore your hull and keep your kills. After the last sector the route loops back to the first. Each sector has a new asteroid field. The planets are distant scenery.

<!-- flight-data -->

**01** · Aster Prime &nbsp; → &nbsp; **02** · Ember Reach &nbsp; → &nbsp; **03** · Vega Drift

| Flight control | Desktop |
| --- | --- |
| Pitch & yaw | <kbd>Mouse</kbd> / <kbd>Arrows</kbd> |
| Throttle | <kbd>W</kbd> / <kbd>S</kbd> |
| Roll | <kbd>A</kbd> / <kbd>D</kbd> |
| Boost | <kbd>Shift</kbd> |
| Fire cannons | <kbd>Click</kbd> / <kbd>Space</kbd> |
| Cockpit / chase | <kbd>C</kbd> |
| Jump sector | <kbd>J</kbd> |
| Pause / Resume | <kbd>Esc</kbd> |

<!-- /flight-data -->

**Mouse** &nbsp; Move away from screen center to turn. Bring the pointer back to center to fly straight. Hold the primary button for sustained fire.

**Touch** &nbsp; Drag the left pad to steer while holding **Fire** or **Boost** on the right. Tap the canopy icon to change cameras. The pause button opens the flight menu.

**Sound** &nbsp; Use the speaker button for synthesized engine rumble, cannon pulses and the jump effect. Audio starts muted.

> [!CAUTION]
> Flight includes camera roll, rapid motion and bright flashes. Pause with **Esc** or the pause button.

## Run locally

Use Node.js 22.12+ or 24 LTS and a browser with WebGL 2 enabled.

```sh
git clone https://github.com/markusweldon/nebula-cruise.git
cd nebula-cruise
npm ci
npm run dev
```

Open the URL printed by Vite. To test the production bundle, run `npm run build` followed by `npm run preview`. Vercel serves `dist/` and deploys pushes to `main` to [the live game](https://nebula-cruise.vercel.app/).

## Flight systems

| System | Source | How it works |
| --- | --- | --- |
| Simulation | [main.js](main.js) | Quaternion steering, throttle, drone pursuit, collision checks and weapon targeting |
| Airframe | [fighter.js](fighter.js) | Merged Three.js geometry, panel detailing and additive engine glow |
| Hulls | [carrier.js](carrier.js) · [hull.js](hull.js) | Merged carrier sections and running lights, with procedural plating shared across both ships |
| Cockpit | [cockpit.js](cockpit.js) | A banking canvas overlay with live gauges and ship-relative radar |
| Orbit | [sky.js](sky.js) | A fragment shader draws the atmosphere, terrain, clouds and sun along each camera ray |
| Audio | [audio.js](audio.js) | Web Audio oscillators and filtered noise respond to speed, shots and jumps |

### Keep this guide in sync

- Run `npm run docs:sync` to regenerate the route and keyboard table from the game. Edit the surrounding prose when mechanics change.
- Run `npm run docs:check` to detect stale controls, route data or visual captures. The production build reports drift as a warning.
- To refresh the media, install Python Playwright, Chromium and FFmpeg. Start a fresh production preview on port 4173, then run `python tools/capture.py` in another terminal. Set `GAME_URL` for another port. The script uses a fixed seed and simulation clock for repeatable captures. Inspect the images and GIF before committing them with the updated media fingerprint.

### Credits

Built by [Markus Weldon](https://github.com/markusweldon). The galaxy backdrop and engine audio grew out of the original Nebula Cruise starfield. Earth [surface](https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg) and [cloud](https://threejs.org/examples/textures/planets/earth_clouds_1024.png) maps come from the Three.js examples. Orbitron and Space Grotesk are bundled through Fontsource.

[MIT license](LICENSE) &nbsp; · &nbsp; [Back to launch ↑](#nebula-cruise)
