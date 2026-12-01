# Arbor — procedural trees (`arbor.html`)

A tree is a seed and a handful of rules. Run the same rules on every child
branch and you get the whole crown. Everything that moves — wind, growth,
autumn, blossom, falling leaves — happens in the shader, so none of it regrows
the tree.

## Two kinds of parameter

| | what | Drive / Dice |
|---|---|---|
| **structural** | seed, trunk, branching, leaf placement, forest, mesh detail | not offered to Drive. Moving one regrows the tree (throttled, ~10–40 ms). Dice can roll the shape, but only if you tick it |
| **uniforms** | wind, grow, leaf size/colour, autumn, leaves-on-tree, flowers, falling leaves, glow, light, camera | free to move every frame — all on the Drive matrix |

## The rules

- **Trunk** — height, girth, taper, wander, lean, root flare, buttress roots.
- **Branching** — levels (1–4), branches off the trunk, sub-branches each, bare trunk below, crown shape
  (conical, spherical, hemispherical, cylindrical, flame, vase, umbrella), angle, length/thickness ratios,
  whorls (3–6 makes pines), spiral step (137.5° = golden angle), gravity (negative lifts), wander.
- **Foliage** — leaves sit on the last N levels, either along the twig or clustered at the tips, in pairs or spiral,
  with an angle, droop and roll. Shapes: round, oval, lance, maple, needle, blossom, palm leaflet.
- **Seasons** — *Autumn* turns leaves one at a time in a random order; *Leaves on tree* drops them the same way;
  *Flowers* swaps a share of the leaves for blossoms; *Falling leaves* sheds a live fall of leaves that tumble,
  drift with the wind and rest on the ground.
- **Growth** — *Grow* 0→1 plays the tree outward from a seedling, trunk first, then each branch to its tip,
  then the leaves unfurl.

## Looks

Oak, Pine, Birch, Willow, Rain tree, Cherry blossom, Autumn maple, Coconut palm, Baobab, Bare winter and
Neo-Santara glow (black backdrop, no ground, glowing leaves — for projection). A look sets the tree and how it is
dressed; it never touches the seed, camera or stage (except a look that carries its own stage, like the glow look,
which hands the stage back when you switch away).

## Forest

*Trees* > 1 grows a few variants (*Different trees*) and stands them at random with their own turn and size.
A points cable into **plant** replaces that layout: one tree per point, spread across *Spread* metres.

## Ports

| | |
|---|---|
| `out` | the canvas |
| `nodes` | every branch as a polyline (`offsets`), with each branch's parent (`parents`) |
| `leaves` | one point per leaf, tangent = the way it points; honours *Leaves on tree*, *Autumn* and *Flowers* |
| `plant` (in) | points to stand trees on |

## Export

**Export GLB** writes bark (vertex colour) and leaves (textured quads, alpha-masked, texture embedded) in one file.
**Export OBJ** writes `.obj`, `arbor.mtl` and `arbor-leaf-atlas.png` (three downloads — keep them together).
Y up, metres, no wind. Tick *Include the whole forest* to bake every tree in place.
For Unreal: import the GLB, and use the leaf material's alpha as a masked opacity.

## Draw a line

Press **✎ Draw a line**, then drag on the canvas. The line (smoothed and resampled) becomes a stem and branches, tendrils and leaves grow out of it using the normal Branching and Foliage settings. The first line switches to the **Vines on a line** look (try **Neon vines** too); each further line grows after the last.

- Draw on: a wall facing the camera, or the ground. Right-drag orbits while drawing, so the next line can come from another side; lines are kept in 3D.
- Esc stops drawing, Ctrl/Cmd+Z undoes the last line, Undo / Clear buttons in the group.
- Growing time sets how long the new growth takes; untick "Grow as soon as it's drawn" to show it fully grown.
- Line thickness sets the stem radius; **Tendril curl** (Branching) makes the side shoots spiral.
- Lines are saved in presets. Ports, GLB and OBJ export use the drawn tree. Forest/plant are ignored while "Grow from the drawn line" is on.

## Materials & rainbow

Bark, leaves and flowers are separate materials. Each has its base colour plus **rainbow** (mix 0–1), **glow** and **shine** sliders (bark: rainbow/glow/shine, leaves: rainbow/shine plus the existing Glow, flowers: rainbow/glow). The rainbow is animated: **Rainbow speed** (cycles/s, negative runs it backwards), **Rainbow bands**, **saturation**, and **Rainbow runs** — up the tree, out along the branches, spiralling round, or random per leaf. Each part sits at its own point on the spectrum. All sliders are Drive/Dice targets. Try the **Rainbow tree** look. (Exports bake the base colours, not the animated rainbow.)

## Touch & rustle

Tap/click a branch, trunk or leaf: a wave of rustle runs outward from that point and nearby leaves let go, tumble down, lie on the ground, fade and grow back. Dragging still orbits; a tap is a press under ~0.6 s that barely moves. Controls: **Rustle strength**, **Leaves shaken off**, **Reach**, a **Shake the whole tree** button, and an on/off tick. Up to 8 touches overlap. Double-click on empty space still resets the view.

## Birds

Low-poly birds fly in from beyond the tree, slow down, flare their wings and land on real branches (outer crown, gentle slopes, grown twigs only). They sit for a while, then take off and fly away; the next one comes in. Perched birds ride the same wind sway and rustle as the twig, and a tap near a bird scares it off (or press **Scatter the birds**). Controls: **Birds** (0–40), **Bird size**, **Flight speed**, **Time on a branch**, **Colours** — Mixed species, One colour, Rainbow (animated, uses the Materials speed/bands), Random bright — and **Bird glow**. Birds are not included in GLB/OBJ export or ports.
