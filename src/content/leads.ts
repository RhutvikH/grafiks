/** Plain-language lead for Acts 3–17. Acts 0–2 use a ## Beginner block in the body instead. */
export const LEADS: Record<string, string> = {
  '3.1-coordinate-spaces':
    'A vertex is not “in 3D”. It lives in a named space (model, world, view, clip, NDC, window). This lesson names those spaces and the matrices that move you between them. If you skip a name, you will debug the wrong multiply for a day. Draw the chain on paper before you type.',
  '3.2-pinhole-camera':
    'A camera is an eye point plus a frame — right, up, forward — not a mysterious object. We push vertices onto the film instead of tracing rays. look-at builds that frame; guard the case when eye and target coincide.',
  '3.3-projection-matrix':
    'Projection is the matrix that makes parallel lines meet and puts depth into w. After it you divide by w. Near and far planes live here; a tiny near and a huge far will wreck depth even if the picture “looks OK”.',
  '3.4-clip-ndc-viewport':
    'Clip space is 4D. A vertex is inside the volume only if it satisfies the ±w tests. Then you divide (NDC) and map to pixels (viewport). Y-up clip vs top-left framebuffer is a flip, not a shader bug.',
  '3.5-winding-culling':
    'A closed mesh has two sides. After projection, a 2D cross product tells you which way a triangle faces. Drop the back faces. Mixing left- and right-handed conventions inverts this test and the world looks inside-out.',
  '3.6-homogeneous-clip':
    'If any vertex is behind the camera (w ≤ 0), the projected 2D triangle is not the intersection of the 3D triangle with the film. You must clip in 4D, lerping every attribute including w. Dropping the whole triangle punches holes in walls.',
  '3.7-depth-reversez':
    'Two facts: you need a depth buffer so nearer surfaces win, and you should store reverse-Z (near → 1, far → 0) in a float so precision sits where you look. Clear to 0; keep a fragment if z ≥ stored.',

  '4.1-textures':
    'A texture is a 2D array of texels. A shader asks for a colour at (u, v). Wrap, filter, and colour space (sRGB albedo vs linear roughness) are policy. Sampling is not “the GPU knows”.',
  '4.2-mipmaps':
    'When a polygon is far, one pixel covers many texels and nearest/bilinear sparkles. A mipmap is the texture pre-blurred at every power-of-two size. Pick a level from how fast UVs change on screen.',
  '4.3-shader-model':
    'OpenGL’s programmable pipeline is two functions. You write them in C++ and the rasterizer calls them: vertex (transform) and fragment (colour). Bind a function pointer. That is a shader without GLSL.',
  '4.4-phong':
    'Light is not a colour you add. Lambert is cosine(n, l) in linear space. Phong/Blinn adds a shiny lobe so you can see interpolated normals. Act 5 replaces the trick with a real BRDF.',
  '4.5-normals-shadows':
    'A normal map sits in tangent space (TBN). Shadows are a second depth buffer from the light (shadow map) or a ray against the same collision world. Both are visibility queries with a bias to fight acne.',

  '5.1-radiometry-brdf':
    'A BRDF is a function with units: incoming direction plus outgoing direction → how much light bounces. It should conserve energy. “Add a white spec blob” is a drawing trick; this lesson is the replacement vocabulary.',
  '5.2-cook-torrance':
    'A microfacet surface is a statistical soup of tiny mirrors. Cook–Torrance / GGX is the BRDF games actually ship: D (distribution) × F (Fresnel) × G (shadowing) over a Jacobian. Roughness and metallic are artist knobs on that function.',
  '5.3-hdr-aces':
    'Shade in float. Values may exceed 1. Tone-map (ACES or similar) to 0–1, then encode sRGB. If you clamp to bytes in the shader, highlights become a white plate and bloom has nothing to bloom.',
  '5.4-deferred-visibility':
    'Forward shading evaluates the BRDF even for pixels later covered. Deferred writes a G-buffer (or a visibility ID) and lights only what you see. On a CPU renderer this is still “don’t shade twice”.',

  '6.1-why-naive-dies':
    'Acts 1–5 are correct and O(bbox pixels × triangles) with a gather into a linear framebuffer. That is a 50×50 mesh at 720p, not a game. This lesson times the inner loop so the rest of Act 6 has a number to beat.',
  '6.2-tiled-binning':
    'Bin each triangle into the tiles it overlaps, then for each tile walk its short list. Cache stays hot; tiles are independent for opaque work. Immediate mode (what you have) walks a huge bbox per triangle instead.',
  '6.3-hierarchical-z':
    'If a triangle’s nearest depth is still behind everything already in a tile, skip the tile. Reverse-Z makes the inequality easy to invert — write it on paper. This is the CPU version of early-Z / Hi-Z.',
  '6.4-simd-edge':
    'An 8-wide packet of pixels has edge functions that differ by a constant dE/dx. Load eight copies, add {0…7}×dEdx, compare to 0, get a mask. That is the competitive rasterizer’s inner loop.',
  '6.5-jobs-meshlets':
    'After bins are full, tiles are independent. N workers take the next tile index; no lock on the framebuffer. Meshlets let you cull a cluster of triangles as one AABB/cone before binning.',

  '7.1-game-loop':
    'The loop from 0.0c now has a world. Fixed-timestep simulate, variable render, clamp hitches, pump input. This is the spine of the engine; everything else hangs off simulate() and render().',
  '7.2-memory-arenas':
    'A 120 Hz sim that mallocs a path array every tick will hitch. The frame allocates only from an arena that dies at the end of the tick. Long-lived objects live in pools. This is a systems lesson, not a renderer one.',
  '7.3-scene-ecs':
    'A scene graph is a tree of transforms (viewmodel under camera). An ECS is ids plus arrays (hp[id]). You need both shapes. Dirty flags so you do not multiply 10k identities.',
  '7.4-assets-gltf':
    'OBJ is the teaching format: text, no transforms. Parse it, triangulate, then graduate to glTF (meshes, PBR, skins). Indices are 1-based in OBJ and can be negative. Do not support every glTF extension in v1.',
  '7.5-cull-collision-skin':
    'Three systems that are not “just a mesh”: frustum cull with AABBs, collide-and-slide with capsules, and skinning (bones deform vertices). They share the scene’s transforms and nothing else.',

  '8.1-fps-camera':
    'The camera is a character controller that owns the view. Mouse look (yaw/pitch, clamped), WASD on the XZ plane, collide-and-slide against the same world the AI uses. Do not drop in a physics engine because jumping felt hard.',
  '8.2-weapons':
    'A weapon is a query plus a payload. The query is a hitscan trace against Act 7 primitives. The payload is damage, an optional impulse, and a noise event Act 9 will hear. The mesh is decoration.',
  '8.3-entities-hud':
    'You now move and shoot. That is not a game until something has health, something counts, and the player can read both. HP, score, a feed — data first, then a HUD that draws it without reloading anything.',

  '9.1-perception':
    'Game AI is Sense → Think → Act. This lesson is Sense: who can I see? A trace from eye to target against the collision world. If you skip it and write `if distance < 10: chase`, enemies see through walls.',
  '9.2-steering':
    'Reynolds’ steering outputs a desired velocity. Your capsule already knows how to move. Do not write a second mover. Seek, flee, arrive, and a little wall avoidance on top of collide-and-slide.',
  '9.3-astar-navmesh':
    'Grid A* is the laboratory: 1 m cells, blocked if an AABB overlaps, octile heuristic. It is what the teaching FPS uses. Recast is the graduation. Rebuild the graph when the map changes.',
  '9.4-fsm-bt':
    'A four-state switch is fine. A seven-state switch explodes. Behavior trees (selectors, sequences, leaves) are the replacement. One tree per archetype, data-driven later in Act 13.',
  '9.5-combat-ai':
    'Tactics is utility over a small set of actions: hold, peek, relocate, rush, flank. Score 0–1, pick argmax, hysteresis so they do not flicker. The BT leaf then fires the same weapon function the player uses.',

  '10.1-assemble-fps':
    'Everything you wrote is a library until it is a match: spawn, win/lose, a clock. Wire player, weapons, three AI archetypes, and the HUD into one loop. This is the engine capstone, not the WebGL playable.',
  '10.2-scene-workshop':
    'Blender is a DCC. You built a runtime editor — a window onto the same structs the game uses. That is closer to an engine viewport than to Blender. Name the remaining gap; do not pretend you closed it.',
  '10.3-profiling':
    'Act 6.1’s timers, now honest. A playable slice will be raster-bound or present-bound on CPU. AI is cheap at three agents. Measure before you rewrite the BRDF in SIMD “because PBR is slow”.',
  '10.4-after-foundry':
    'You implemented OpenGL’s pipeline without OpenGL. A real GPU does the same hops with more parallelism and a driver. This lesson is the dictionary (warps, ROPs, bindless) so the next book is engineering, not magic.',

  '11.1-why-it-leaks':
    'Dropping any triangle with a vertex behind the camera is not clipping. A wall you walk toward has w ≤ 0 vertices; the triangle vanishes; you see the room behind it. “Inner parts of walls” is the camera sitting in the plaster of a 40 cm box.',
  '11.2-clip-in-the-loop':
    'Clip every triangle against the six (plus w) planes in 4D, lerp every attribute, then rasterize. This is Act 3.6 welded into the real frame loop so the match’s walls stay solid.',
  '11.3-camera-vs-solids':
    'If the camera radius is 40 cm and the wall is a 40 cm box, the eye sits in plaster and you will always see backfaces. Push the camera out of solids (the same collide-and-slide, with a skin width).',
  '11.4-real-objects':
    'Boxes were a lie to get the gun working. A crate is eight verts with a wood albedo. An enemy is a handful of boxes parented (head, torso, limbs) until you skin a glTF. Same pipeline.',
  '11.5-occlusion-holds':
    'After clip and hulls, remaining “see through” is a depth bug, a missing face, or drawing the HUD in world space. Write a test: from spawn, no enemy pixel is visible through a wall.',
  '11.6-a-place':
    'Art direction is not optional once the pipeline is honest. A checker floor, plaster walls, darker metal cover, humanoid silhouettes — the minimum for a senior engineer’s demo you would actually show.',

  '12.1-pcm':
    'A speaker is a DAC on a stream of numbers. Your mixer fills a ring buffer; the OS callback copies it out. 48 kHz, stereo, s16 is the default. Generate a sine so you know the path works.',
  '12.2-mixer':
    'Sim says play(sfx, pos, gain). Mixer picks a voice, copies the handle, sets cursor = 0. The callback advances cursors and sums into the ring. Voice steal when you run out of voices.',
  '12.3-spatial':
    'The listener is the camera. A shot at world p is quieter with distance and panned by direction. Occlusion is a trace — the same query as AI sight. Do not spatialise the UI click.',
  '12.4-audio-content':
    'You may generate sines forever. A game uses files. Parse RIFF/WAV. Reject compressed formats in v1. Keep a tiny bank: fire, foot, hit, death, UI.',
  '12.5-juice':
    'A correct renderer that feels dead loses to a sloppy one that kicks. Recoil, a frame of freeze, hit markers, camera punch — data you schedule, not a rewrite of simulate().',

  '13.1-resources':
    'fopen in simulate() is a hitch. The resource system owns bytes: load on a thread or at boot, hand out handles, free on level change. The rasterizer never sees a path string.',
  '13.2-input-ui':
    'Raw KeyW in the character controller is a prototype. An action map is a table: action → source. WASD writes a 2D axis. Fire is an edge. Pause is a toggle. Rebind without recompiling.',
  '13.3-animation':
    'A clip is the missing time axis on a skinned mesh. Sample with lerp/slerp at t mod duration (loop) or clamp (one-shot). The viewmodel’s fire animation is a one-shot on top of idle.',
  '13.4-data-driven':
    'Rusher / cover / flank should already be numbers. Put them in a file. Adding a fourth enemy does not require a rebuild — only a new row (mesh handle, weights, clip).',
  '13.5-save-config':
    'Config is a small JSON/ini next to the binary (sens, mute, invert Y). Save is a versioned blob. If the version mismatches, start a new match. The browser match already persists settings; copy the idea.',
  '13.6-ship':
    'This is the last engine-track lesson. Menu → play in your binary, no page reload (there is no page). Package assets, write a README, record a 30-second capture. Then the match track (14–17) specifies the game you already play in /play.',

  '14.1-game-states':
    'window.location.reload() is not a game-over screen. It destroys the tree, pointer lock, and audio. A match is a state machine: menu, playing, paused, dead, win. Restart resets world state in place.',
  '14.2-hud':
    'The match HUD is DOM. Your engine HUD is quads + a 5×7 font. Same data: hp, score, feed, ammo. Update every frame from sim state, not from “a React re-render of the whole app”.',
  '14.3-pause-settings':
    'Pointer lock and pause are coupled. Esc in the browser already drops lock; map that to PAUSE. Sensitivity, invert Y, mute persist in localStorage. Do not fight the browser.',
  '14.4-two-uis':
    'No confusion: the course engine never uses the DOM. The Foundry app may. Copy the state diagram, not the JSX. This lesson is the explicit split so you do not paste three.js into engine/.',

  '15.1-viewmodel':
    'The old demo put a box at eye + offset with identity rotation. Turning the camera left the gun facing world −Z. Parent the gun to the camera. That is the whole lesson, and it is the difference between a tech demo and an FPS.',
  '15.2-tracers':
    'If you only subtract HP, the player cannot tell they were shot. A tracer is the debug line you ship: a short-lived segment from muzzle to hit. AI fire must emit them too.',
  '15.3-move-jump':
    'One collision world. Jump is an impulse on the same collide-and-slide mover. The GPU match uses MAP boxes; your engine uses the same numbers from a scene file (15.5).',
  '15.4-visible-ai-fire':
    'Act 9 decided whether to shoot. This lesson makes the shot exist: tracers, damage, sound, from the BT leaf calling the same fire() as the player. If you cannot see enemies shoot, the game is a shooting gallery.',
  '15.5-one-scene':
    'If the GPU match hardcodes geometry and your engine hardcodes different geometry, you have two games. src/play/map.ts is the spec. Export JSON. Load it in C.',

  '16.1-authoritative-sim':
    'A cheat is a client that says “I am at the enemy spawn.” The fix: the sim accepts buttons, not poses. Foundry’s teaching server is in-process; the messages are the same as a real one.',
  '16.2-prediction':
    'Without prediction, WASD waits RTT/2. With it, you simulate locally, then correct. Store unacked inputs; on a snapshot, snap and replay. If you predicted well, nothing visible happens.',
  '16.3-interp':
    'Drawing the latest remote pose teleports on a lost packet. A ~100 ms buffer lets you interpolate between snapshots. Bots can dead-reckon if their think is deterministic; humans lerp.',
  '16.4-rewind':
    'Without rewind you shoot at a lagged silhouette and miss on the server. Valve: command execution time = server_now − latency − lerp. Rewind, trace, restore. That is fair hitscan.',
  '16.5-bots-same-sim':
    'If the client runs AI and the server runs AI, they desync. One behavior tree, on the authority. Bots are players with a different input source.',
  '16.6-join-in-progress':
    'Delta snapshots are an optimization. Join is a full snapshot. Advertise tick Hz so prediction matches. Then you can late-join without a page reload — same state-machine rule as Act 14.',

  '17.1-layout-repair':
    'A pretty map with a trapped spawn is a failed map. Generators (Cube 2, ARENA, snappable meshes) all repair connectivity. Flood-fill from spawn; if a region is unreachable, knock a door or reject the seed.',
  '17.2-spawns-items':
    'Fair spawns are constraints: far apart, not in geometry, not LOS to an enemy spawn. Mixed near/far items. Copy the constraints from Cachia-style Cube 2 maps, not the genetic algorithm.',
  '17.3-nav-generated':
    'Recast is overkill for a 32×32 grid. Use the grid. Rebuild the graph whenever the seed changes on Restart so bots do not path through new walls. Stairs later → then navmesh.',
  '17.4-scoreboard-stop':
    'Foundry as a product ends here: a generated arena, a scoreboard, a match you can win or lose, no reload. Stop. Ship the binary. The rest is a different career (tools, networking at scale, art).',
}
