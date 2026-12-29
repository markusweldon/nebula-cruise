# Nebula Cruise

Fly an original interceptor through an asteroid field, hunt drones and jump between three orbital sectors. Each jump repairs the hull and keeps your score. This is a chase-camera arcade prototype with a shader-rendered planetary backdrop. The planets cannot be landed on.

![Hangar](images/hangar.jpg)

## Run locally

Use Node.js 24 and a browser with WebGL 2.

```sh
npm ci
npm run dev
```

Run `npm run build` to generate a static site in `dist`. Run `npm run preview` to test the build.

## Pilot guide

Move the mouse away from center to turn. Return it to center to fly straight. Arrow keys also steer. Press C or use the canopy button to switch between chase and cockpit views. The cockpit scanner shows bearing, with triangles pointing up or down to indicate relative altitude. Use W and S for throttle, A and D for roll, Shift to boost, click or Space to fire, J to jump and Escape to pause. On touchscreens use the steering pad and action buttons. Enable sound with the speaker button.

Fast movement, bright flashes and camera rotation may cause discomfort.

![Flight](images/combat.jpg)

## Implementation

- Three.js renders the model in `fighter.js` and the planetary atmosphere in `sky.js`. The game loop, combat and controls live in `main.js`.
- The galaxy backdrop and Web Audio engine originate in the previous Nebula Cruise project.
- The surface and cloud maps come from the Three.js examples [Earth texture](https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg) and [cloud texture](https://threejs.org/examples/textures/planets/earth_clouds_1024.png).
- Orbitron and Space Grotesk are bundled via Fontsource.
