<a href="https://nebula-cruise.vercel.app/"><img src="images/hangar.jpg" width="100%" alt="Nebula Cruise — fly the Kestrel above the twin suns of Ember Reach"></a>

<div align="center">

<a href="https://nebula-cruise.vercel.app/"><img src="images/launch.svg" width="100%" alt="Launch flight — systems online at Aster Prime"></a>

[Pilot guide](#pilot-guide) &nbsp; · &nbsp; [Run locally](#run-locally) &nbsp; · &nbsp; [Flight systems](#flight-systems)

</div>

# Nebula Cruise

Fly the **Kestrel**, a split-prow fighter with copper-tipped fins and twin ion cannons. Launch with two wingmates into the twin-sun skies of Ember Reach. Cross a glacial valley at full boost, then jump into the asteroid field above Aster Prime. Fly from the cockpit or watch the engines burn from behind the ship.

**Single player** &nbsp; / &nbsp; **WebGL 2** &nbsp; / &nbsp; **Keyboard, mouse or touch**

<details>
<summary><strong>▶ Watch a flight in 6 seconds</strong> · Silent GIF with fast motion and a bright jump flash</summary>

<p align="center"><img src="images/flight.gif" width="720" alt="The fighter fires on a drone, switches to the cockpit and jumps from Aster Prime to Ember Reach"></p>

</details>

## Pilot guide

**Choose your approach** &nbsp; Press **Launch** for a formation approach to Ember Reach. The chase camera swings behind your interceptor as the wingmates break formation. Use **Launch point** to start above Vega Drift or go straight into combat at Aster Prime.

| Formation entry | Hyperspace |
| :--- | :--- |
| [![Interceptor banking into the desert atmosphere](images/entry.jpg)](images/entry.jpg) | [![Blue gas and trails of light in the jump corridor](images/transit.jpg)](images/transit.jpg) |

| Ember Reach · Desert | Vega Drift · Ice |
| :--- | :--- |
| [![Sunset over the dunes of Ember Reach](images/desert.jpg)](images/desert.jpg) | [![A moon rises over the glacier on Vega Drift](images/glacier.jpg)](images/glacier.jpg) |
| Follow the dunes between sandstone shelves under twin suns. | Bank between snow-covered ridges and use the valley floor as your flight path. |

**Atmospheric entry** &nbsp; Steer left and right during the six-second approach. The autopilot follows a smooth descent and looks ahead for ridges until the intercept prompt appears. AGL shows your height above the local terrain in meters. Ground clearance assistance keeps you airborne. The landscapes repeat beyond the local flight area. Landing and seamless orbital ascent are outside this build.

**First intercept** &nbsp; In orbit, select **Launch** and hold **Space** or **Fire**. A drone starts directly ahead while a second interceptor sweeps past your left wing. Keep the red diamond near the center ring for aim assist. When the target breaks apart, follow the red arrows to find the next one.

| Chase camera | Cockpit |
| :--- | :--- |
| [![Four engines and the surrounding asteroid field](images/combat.jpg)](images/combat.jpg) | [![First-person canopy with scanner and illuminated instruments](images/cockpit.jpg)](images/cockpit.jpg) |
| Watch the wingtips as you bank past rocks. The lower display shows speed, hull and kills. | Read speed on the left and hull on the right. The center scanner shows bearing. Small triangles point up or down for altitude. |

**Aster Prime** &nbsp; Look above the first wave for the Meridian-class carrier. Its illuminated bays mark the stern. The carrier is a stationary obstacle, so give the hull room when boosting.

**Sector jumps** &nbsp; Jump at any time to restore your hull and keep your kills. After the last sector the route loops back to the first. Press **J** or use **Jump**. Watch the stars stretch, the blue corridor form and the new world come into view. The next sector loads automatically.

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

**Radar** &nbsp; Your nose points up on the scope. Red triangles point up for contacts above you and down for contacts below you. The amber circle marks the nearest hostile, with its range in meters on the right. The outer ring represents 800 m. More distant contacts stay at the edge.

**Sound** &nbsp; Launch starts the engines and a continuous deep-space ambience. Even at zero throttle you can hear the cabin resonate. Use the speaker button to mute or restore the mix. In stereo, listen for the passing interceptor on your left. Hold **Shift** for the afterburner, then release it to hear the turbines wind down.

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
| Combat | [combat.js](combat.js) | Swept-wing interceptors, twin ion cannons, muzzle glow and impact flares |
| Airframe | [fighter.js](fighter.js) | Merged Three.js geometry, panel detailing and additive engine glow |
| Hulls | [carrier.js](carrier.js) · [hull.js](hull.js) | Faceted carrier sections, running lights and weathered armor shared by the fleet |
| Terrain | [surface.js](surface.js) · [terrain.py](tools/terrain.py) | Fixed terrain tiles keep ridges anchored as the camera moves. GPU displacement and predictive flight clearance sample the same elevation data. Python builds the elevation, slope and lighting maps offline with NumPy, SciPy and Pillow. |
| Cockpit | [cockpit.js](cockpit.js) | A banking canvas overlay with live gauges and ship-relative radar |
| Orbit | [sky.js](sky.js) | The sky shader samples the atmosphere, orbit maps and layers of gas in the jump corridor. [Jump trails](jump.js) project a star field over each exposure. |
| Audio | [audio.js](audio.js) | Web Audio mixes [eight stereo clips](public/sfx) with throttle-dependent engine pitch, a continuous ambient layer, directional flybys, synthesized ion pulses, hull impacts, explosions and jump cues |

### Keep this guide in sync

- Run `node --test tools/check-flight.js` to check terrain stability across tile boundaries and validate the social card and weapon sound routing.
- After changing the title art, run `python tools/card.py` against the local preview to regenerate the [1200 × 630 share image](public/nebula-cruise-kestrel.jpg) before refreshing the captures.

- Run `npm run docs:sync` to regenerate the route and keyboard table from the game. Edit the surrounding prose when mechanics change.
- Run `npm run docs:check` to detect stale controls, route data or visual captures. The production build reports drift as a warning.
- With the production preview running, run `python tools/touch.py` to test direct planet selection, multi-touch input and pause behavior in mobile Chromium. Run `python tools/sound.py` to check audio decoding, loop playback, combat, jump and mute controls. Both tests use Python Playwright and Chromium.
- To refresh the media, install Python Playwright, Chromium and FFmpeg. Start a fresh production preview on port 4173, then run `python tools/capture.py` in another terminal. Set `GAME_URL` for another port. The script uses a fixed seed and simulation clock for repeatable captures. Inspect the images and GIF before committing them with the updated media fingerprint.

### Credits

Built by [Markus Weldon](https://github.com/markusweldon). The launch artwork, armor panels, orbital desert map and rock texture were generated for this project. The ships in flight are 3D meshes. The galaxy backdrop grew out of the original Nebula Cruise starfield. The launch art uses a render of the playable Kestrel as its reference. The ion pulse uses frequency modulation. The other flight and combat sounds were generated with Sound and edited for the game. Earth [surface](https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg) and [cloud](https://threejs.org/examples/textures/planets/earth_clouds_1024.png) maps come from the Three.js examples. Orbitron and Space Grotesk are bundled through Fontsource.

[MIT license](LICENSE) &nbsp; · &nbsp; [Back to launch ↑](#nebula-cruise)
