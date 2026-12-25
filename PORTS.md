# Ports — typed data between tools

`unlimiter-drive.js` moves **scalars** between tools. `unlimiter-ports.js` moves
everything else: points, strokes, fields, masks — the data each tool computes
internally, which until now never left its iframe except as a picture of itself.

**Status**

| Tool | Publishes | Notes |
|---|---|---|
| flow-weave | `out` image · `emitters` points in · `force` field in | `force` relaxes the fluid toward the field (uv/s) wherever it is non-zero |
| rack Vision nodes | `image`, `points`, `field`, `mask` | `unlimiter-vision.js` in the rack — motion, edges, foreground, tracked corners |
| rack generator nodes | `3D`, `2D` points · `image` | `unlimiter-points.js` running in the rack, no iframe |
| volume-renderer | `pushPoints()` on its API | the rack routes a points cable into it |
| tbg-facade | `out` image · `seeds` points in | each point roots a folding-panel growth, panel centred on the point and facing outward |
| flow-field-plotter | `out` image · `image` source in · `seeds` points in · `field` in · `mask` in | a Rack image replaces the file/webcam source; seeds start most agents (tangent heading); a field pushes and steers strokes; a mask confines where they start and run |
| time-cube | `out` image · `image` source in | a Rack image stands in for the camera, filling the time volume |
| melted-world | `mask` in · `field` in | the mask feeds the same texture as the mask image (lit = melts); the field pushes each pixel's lookup, scaled by that mask |
| sediment | `field` in · `mask` in | the field replaces the noise drift where it speaks; the mask gates where particles deposit |
| lattice | `points` in, `image` in; `points`, `mask`, `history` out (+ canvas) | tracks whatever it is given and draws streaks, plexus links, Delaunay/Voronoi, flow hair, contours (hull, defects, echoes) and motion history from it. `mask` is the silhouette its contours trace; `history` is the motion history image (bright = just moved, fading over its memory) — both 192×108, and null while that effect is off. Points out carry velocity: tangent = direction of travel, size = 1 + speed, colour = the palette colour, `ids` = stable identity. A cable arriving switches its source to that cable |
| ouroboros | `brushes` points in | every point is a stamped brush held down — a GL point-sprite pass into the loop's destination, same gaussian as the mouse brush, up to 1024 |
| overtone | `out` image · `score` points (uv: x = time, y = pitch, size flares on a note) · `particles` points (the fluid) out; `points` in · `field` in | points in become the score (*Score from: points in*) and/or stir its fluid, and always publish `points.*` Drive sources; a field stirs the fluid. Also hears `unlimiter-link.js` points from other tabs |
| tessera | `out` image · `points` (moved cloud, 3d) · `nuclei` (cell centres, 3d) · `depth` mask out; `image`, `depth` (mask, bright = near), `mask` in | the cloud is unprojected from depth through a lens; points out are computed on the CPU with the same cell maths as the shader, so they sit on the drawn points. A depth cable switches *Depth from* to it |
| arbor | `out` image · `nodes` points (every branch as a polyline: `offsets` + `parents`, tangent = growth direction, size = girth, colour = bark) · `leaves` points (tangent = the way the leaf points) out; `plant` points in | all normalised to a unit-ish radius around the tree, y up. `plant` stands one tree on each point — a flat cloud (all z the same) lays out on x/y, a real 3D cloud on x/z |
| flag | `out` image · `flag` image (the flat flag) · `cloth` points (the cloth grid in 3D, colour = the printed flag) out | `cloth` follows the simulation live, y up, normalised around the pole |
| carrier | `out` image · `notes` points out | every note in flight as a uv point where it is on screen, coloured by its track; the notes to hit have size 3, the scenery size 1 |
| emx1 | `out` image · `notes` points (every note and hit in the loop, uv: x = step; size 3 while sounding) out; `points`, `image` in | the image shows in the visualizer; points in write notes for one synth and/or the drums, live, and publish `points.*` Drive sources |
| anchor, phylo | — | next; ARCHITECTURE.md lists the seam in each |

---

## The four types

Scalars stay in the drive. Everything else is one of four types, each defined
once in `unlimiter-ports.js`:

```js
// image — a canvas, ImageBitmap or video
{ type:"image", source, w, h, version }

// points — the unlimiter-points frame, extended
{ type:"points", count, version,
  space: "uv" | "3d",               // see below
  aspect,                           // uv only: w/h of the frame the uvs are laid out on
  positions: Float32Array(n*3), colors: Float32Array(n*3),    // colours 0..1
  sizes: Float32Array(n), presence: Float32Array(n),           // presence 0..1
  tangents?: Float32Array(n*3),     // direction: strokes, agents, branch headings
  offsets?:  Uint32Array(m+1),      // polylines: points grouped into strokes or branches
  parents?:  Int32Array(m) }        // trees

// field — a 2D vector field (velocity, orientation, displacement)
{ type:"field", w, h, data: Float32Array(w*h*2), space:"uv", version }

// mask
{ type:"mask", w, h, data: Uint8Array(w*h), version }
```

A polyline is a point set plus grouping, so strokes and branches are the same
type as clouds — they just carry `offsets`.

### Spaces

| Space | Meaning |
|---|---|
| `"uv"` | u right, v **down**, both 0..1 across a frame of `aspect`; z is depth −1..1, **+1 nearest the viewer** |
| `"3d"` | centred on the origin, roughly unit radius, y up |
| `"world"` | whatever the producer measures in. Never on a port — normalise to `"3d"` first |

Producers normalise **on publish**. A consumer should never have to know how the
producer measured things. `UnlimiterPorts.fitUV()` maps a uv laid out for one
aspect into a frame of another, contain-fit, so a circle stays a circle.

---

## Publishing a tool's ports

Load the module, then declare what the tool gives and takes, once, after its
state exists:

```html
<script src="unlimiter-drive.js"></script>
<script src="unlimiter-ports.js"></script>
```

```js
if(window.UnlimiterPorts){
  UnlimiterPorts.publish({
    tool: "flow-weave", label: "Flow Weave",
    outputs: { out:      { type:"image",  label:"image",    get: () => cv } },
    inputs:  { emitters: { type:"points", label:"emitters", set: setEmitters } }
  });
}
```

- `get()` is called only for outputs that are actually patched, so an expensive
  output (a GPU readback) costs nothing until someone wants it.
- `set(value)` is called every host frame with the current value, and **once
  with `null`** when the cable goes away — deleted, muted, or its producer gone.
  On `null`, fall back to the tool's own content.
- An output named `out` of type image replaces the host's guessing: the rack
  captures whatever it returns.
- `publish` throws on a malformed contract (an output without `get`, an unknown
  type), so the mistake shows up while the tool is being written.

A host reads the contract off the tool's own window:

```js
const io = UnlimiterPorts.read(toolWindow);   // null if the tool publishes nothing
```

Each iframe loads its own copy of the module, so each tool's contract lives on
its own window. A tool that publishes nothing keeps working exactly as before:
the rack falls back to its old behaviour for it.

## Receiving points — the pattern Flow Weave uses

```js
function setEmitters(frame){
  EM.src = frame || null;              // keep the reference; never mutate it
  if(!frame){ EM.n = 0; EM.ver = -1; }
}
// in the tool's own frame loop
if(EM.src && EM.src.version !== EM.ver){
  EM.ver = EM.src.version;             // only repack when the producer moved
  …read EM.src.positions / colors / presence…
}
```

Velocity, when a consumer needs it, is the change since the last *version* seen,
not since the last frame — so it is an impulse per real displacement whatever
the producer's and consumer's frame rates are.

## Rules

- **By reference, never copied.** Inside the rack every tool shares one JS heap:
  the frame Flow Weave holds is the very object the generator produced. So
  consumers must not mutate what they receive.
- **Structural checks, never `instanceof`.** A `Float32Array` from another iframe
  fails `instanceof Float32Array` in yours. The module's `isPoints` /
  `isField` / `isMask` use `ArrayBuffer.isView` and the internal type tag, and
  are tested against a value made in a foreign realm.
- **Publish on `window` explicitly.** A top-level `const` in a classic script is
  never a window property. The module does `globalThis.UnlimiterPorts = …`
  itself; a tool's contract is reached through that.
- **Fresh frames are visible.** `makePoints()` defaults presence, colour and size
  to 1, so a producer that fills positions and forgets the rest gets visible
  points, not silently invisible ones.

## Helpers

| Function | Does |
|---|---|
| `makePoints(capacity, space)`, `ensurePoints(frame, count, space)` | allocate, or reuse — growth goes to the next power of two so a wobbling count never reallocates every frame |
| `makeField(w, h)`, `makeMask(w, h)`, `bump(value)` | constructors; bump the version |
| `isType(type, v)`, `isPoints`, `isField`, `isMask`, `isImage` | cheap, cross-realm-safe validation |
| `normalize3d(src, centre, scale, out)` | world → `"3d"` |
| `project(src, view, out)` | `"3d"` → `"uv"` through `{yaw, pitch, roll, zoom, persp, aspect}` |
| `fitUV(u, v, srcAspect, dstAspect)` | contain-fit a uv into another aspect |
| `packVolume(src, cutoff, out)` | → the volume renderer's 16-float layout, reusing `out` |
| `publish(contract)`, `read(win)`, `compatible(a, b)` | the contract |

## Cost

Normalise + project + pack of 16,800 points: about 1.3 ms. The transport layer
is a small fraction of a frame; the generator itself is the cost.

## Testing

```
node test_ports.js      # values, validation, cross-realm, projection, packing, contract
node test_points.js     # the geometry module the generator nodes run
```
