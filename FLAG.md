# Flag — design it flat, fly it in the wind (`flag.html`)

Two modes on one document. **Edit** shows the flag flat and big; **Fly** hangs the same flag as simulated cloth
on a pole. Switch with the Edit/Fly buttons or **Tab**.

## The document is a layer stack

Layers stack bottom to top: **Pattern** (stripes, bands, checks, cross, saltire, chevron, sunburst, gradients…),
**Shape** (circle, star, crescent, heart, polygons…), **Text** (font, size, outline, shadow), **Emblem**
(18 built-ins plus your own **Image**) and **Paint**. Each has opacity and a blend mode. Click the flag to pick a
layer, drag to move, corner handles scale, the round knob rotates. Looks (15, default Neo-Santara) replace the stack
with a starting design. The Flag doc group sets aspect, edge shape (rectangle, swallowtail, pennant, burgee), mount
(pole, rings, banner, tapestry, sail), hem and fabric.

## Brush

Press **B**. Round, airbrush, marker, calligraphy, ink, spray, chalk, stars, dots — with size, opacity, hardness,
smoothing, speed-to-width, pen pressure and mirror symmetry. **E** erases. `[` `]` change size. Painting works in
both modes: in Fly you paint on the waving cloth. Alt-click picks a colour.

## Cloth and wind

A Verlet cloth (structural, shear and bend constraints, fixed 120 Hz) with an aerodynamic wind force per triangle.
**Wind**: strength, direction, gusts, turbulence, flutter, direction drift. **Cloth**: fabric, weight, stiffness,
damping, grid resolution, solver passes. **Touch**: tap to rustle (a wave runs outward), drag to pull, **Shake**
button. Right-drag orbits, wheel zooms.

## Ports

`out` image · `flag` image (flat) · `cloth` points (live 3D grid, colour from the print). See PORTS.md.

## Export

PNG of the view, flat texture PNG (optionally cut to the edge shape), WebM recording, **GLB** of the current cloth
pose (UVs + embedded texture), and a JSON preset. Drive and Dice are on the usual groups; Dice re-colours and
re-styles, it never rebuilds the layers.

## Shortcuts

Tab mode · V select · B brush · E erase · `[` `]` size · Del delete · Ctrl+D duplicate · Ctrl+Z / Y undo / redo ·
arrows nudge · Esc deselect.
