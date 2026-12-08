# Carrier — an FM tunnel runner for the M-VAVE FM-1 (`carrier.html`, `unlimiter-fm1.js`)

Carrier is a tunnel game, a generative groovebox and a visual instrument in one, built around the FM-1. A generator
writes the music a few beats ahead. Every note flies down a polygon tunnel and lands on the ship's ring exactly when
it sounds. It plays like Tempest crossed with WipEout, at the FM-1's own screen resolution.

**The lanes are the scale's degrees.** A pentatonic tunnel has five sides and Phrygian has seven, so playing the
right key on the FM-1 *is* hitting the right lane, in any octave. The note names sit on the rim in PLAY mode.

- **AUTO**: the ship flies itself and every note sounds. This is the VJ mode.
- **PLAY**: the selected track's notes only sound when you hit them (PERFECT / GREAT / GOOD inside the hit window).
  Misses break the combo, and hits fill the **evolve** bar. When the bar is full, the selected track's *being* and its
  *voice* mutate together, and the tunnel changes shape, walls or palette.
- A key with no note to hit still plays the selected track, in key: it works as an instrument too.

## The FM-1

The panel under the screen is the FM-1. It mirrors what arrives over MIDI, and it can be played with the mouse: drag
or scroll the encoders, click the buttons and keys. The computer keyboard also works:

- `A W S E D F T G Y H U J K` play the keys, and `Z` / `X` change the octave
- `1`–`7` pick the track, `Tab` turns the page
- `Space` plays and stops, `R` switches AUTO / PLAY, `M` mutates, `V` changes the view
- the arrow keys turn ALGORITHM and PRESETS

| Control | Does |
|---|---|
| **SELECT** | the track (KICK SNARE HATS PERC BASS LEAD PAD). The selected track is the one you play and hit |
| **ALGORITHM** | the selected track's DX algorithm, 1–32 (drums: the model) |
| **PRESETS** | the world. While playing, it changes on the next bar |
| **K1–K4** | the four parameters of the page, shown as one row of four cards at the top of the screen |
| **PLAY** | start / stop |
| **REC** | AUTO ⇄ PLAY |
| **SAVE** | mutate the selected track |
| **OCT− / OCT+** | previous / next page |
| page buttons | **HOME** RUN · CAMERA · LOOK, **EDIT** VOICE · TONE, **ENV**, **LFO**, **FX** SENDS · SPACE, **SEL** SCALE, **ARP** GEN · STYLE, **SEQ** GROOVE · ARC, **GLO** POST · BEINGS. Pressing a button again shows its next page. On a drum track, the sound pages swap to tune, decay, tone and snap |
| mod / expression | opens the selected track (FM index, drum tone) |
| pressure | pushes the tunnel's speed |
| bend | bends the selected track |

### What the firmwares actually send

None of the community firmwares send the raw panel over MIDI. What comes out is the firmware's *parameters*, so
`unlimiter-fm1.js` listens on three layers:

1. **Keys**: notes are notes on every firmware.
2. **Parameters**: these come from what the unit's own knobs change.
   - Skiff: turn on MENU › MIDI › **CC OUT ON**. It sends the CC map (5 glide, 7 level, 10 pan, 71 resonance,
     72 release, 73 attack, 74 brightness, 75 decay, 91/93/94 sends).
   - JIANT: set MENU › CONTROL › **MIDI OUT ALL**. Every panel knob goes out as an NRPN (CC99 0 + CC98 id, 14-bit).

   With **Its knobs → here** on, Carrier moves the same parameter on its own track, so the hardware's sound and the
   tunnel turn together. **…on the selected track** sends everything to the selected track instead of to the
   track matching the channel.
3. **Controls**: **Learn all** walks through the 7 encoders and 14 buttons. Move each one on the FM-1, or Skip it.
   Whatever it sends (a CC, either relative or absolute, an NRPN, a note or a program change) becomes that control.
   Bindings persist per browser and are saved in presets. **Skiff REMOTE map** binds Skiff's REMOTE CCs on channel 16
   (102–115 the buttons, 116–119 and 85–87 the encoders, relative) for a controller set up the same way.

The other direction:

- **Notes to FM-1** plays the generator on the unit's own engines (the selected track, or every track on channels
  1–7), timed with Carrier's sound.
- **Send clock** sends MIDI clock and Start/Stop.
- **Follow its clock** takes tempo and transport from the FM-1 when it sends clock (CLOCK INT with MIDI OUT CLOCK
  or ALL).

The FM-1 is also a USB audio device. Pick it as Drive's audio input and the hardware's own sound can drive any target.

## Sound

The sound runs in one AudioWorklet, roughly 15% of a core for a full mix.

- **Six-operator FM** on the DX7's 32 algorithms. The table is msfa's (Apache-2.0), the engine under Dexed and the
  FM-1 firmwares' FM6. Each operator has a linear attack and exponential decay and release, and feedback is averaged
  over the last two samples, as the DX does it.
- **12 voices**: TINE EP, DX BASS, SAW FB, BRASS, BELL, ORGAN, PLUCK, GLASS PAD, METAL, CHIP SQR, SUB, HOLLOW.
- **Macros** sit on top of each voice: ratio (modulators only, which turns metallic between the integers), index,
  feedback, detune spread, ADSR scaling, a resonant filter with its own envelope, drive, glide and a per-track LFO
  (to pitch, index or cutoff). Changing the algorithm keeps the operators, so the same six operators get rewired,
  which is the classic DX trick.
- **FM drums**:
  - kick: pitch-swept sine with an FM click; PUNCH, BOOM, CLICK and DIST models
  - snare, clap, FM snare and rim snare
  - 808-style metallic hats (six square oscillators at the 808's ratios through a high-pass), with open/closed choke
  - perc: tom, FM rim, inharmonic bell and an arcade "zap"
- The **mix**: per-track pan and sends into a synced ping-pong delay with a tone filter and a generated reverb, then
  a compressor and a soft clipper.

## Music

Tracks: KICK SNARE HATS PERC BASS LEAD PAD.

- **Drums** play the world's patterns or euclid rhythms. Density adds ghost notes or carves hits away, and Variation
  moves hits around.
- **Bass** has six styles: OFFBEAT, ROLL (psy), ACID, SUB, ARP and WALK. ACID is a 16-step line with accents and
  slides, and its second bar answers the first.
- **Lead** has four styles: MOTIF, ARP, SPARSE and CALL. A motif lives for 8 bars and mutates every pair of bars;
  CALL answers itself inverted.
- **Pad** has three styles: HOLD, STAB and SWELL.
- **Chords** follow the progression, one chord every 2 bars.
- **Auto-DJ** runs the arc INTRO, GROOVE, BREAK, BUILD, DROP, each section bringing tracks in and out. BUILD rolls
  the snare 1/4 → 1/8 → 1/16. With Auto-DJ off, every track plays and Energy sets the density.
- **Worlds** set tempo, key, drum patterns, every track and the tunnel's look: HYPNOTIC, PSY, ACID, ELECTRO, DUB,
  JUNGLE, AMBIENT and ARCADE.

## Picture

- A **tunnel shader** at low resolution: FM-1 320×240, 384×216, 480×270 or 640×360. Its controls are N sides (one
  per lane) morphing to round, twist, curve, roll, fog, four wall styles and speed streaks. Rings fall on the beat,
  and the kick pushes the tunnel.
- A **software pixel layer** on top draws the ship, the gates, the notes of every track, the beings and the 3×5 font.
  Each track's notes have their own scenery:
  - the target's notes are filled gates, with tails on long notes
  - kicks are rings, snares are dotted rings, hats are streaks
  - bass is a light trail on its lane, perc is diamonds, pad is chord ribbons
- One **post pass** handles trails, glow, palette lock to eight colours with ordered dither, scanlines and CRT
  curvature, then integer upscaling.
- **Palettes**: THERMAL (JIANT's isotherm ramp), PSYBER (Geylang Crunk), PHOSPHOR, VAPOR, ACID, DMG, C64 and INK.
- **Views**:
  - **RUN**: the tunnel
  - **COLONY**: every track's being, full size, labelled
  - **ALGO**: the selected track's DX algorithm as boxes, with each operator lit by its envelope live, next to its
    being and a scope
- **Beings**, after JIANT's thermal organisms: four isotherms from a cold membrane to a hot core. The body comes
  from the sound:
  - spikes from the FM index, and their length from feedback
  - lobes from the ratio, and a nucleus per carrier
  - fray from drive, and ripple from resonance

  A being swells and heats as its track plays.

The HUD is drawn into the picture. It shows the page and track, K1–K4, the world, the score and combo, the section,
and the evolve bar. Turn **HUD on output** off for a clean projection.

## Suite hooks

- **OUTPUT**: the shared output window (`unlimiter-ui.js`), for OBS, MetaMapper or a projector.
- **Drive**: every continuous parameter is a target. The sources are `carrier.kick … carrier.pad` (track levels),
  `carrier.energy`, `carrier.hit`, `carrier.combo`, `carrier.evolve`, `fm1.mod`, `fm1.bend` and `fm1.pressure`.
  Drive's internal clock follows Carrier's tempo and beat.
- **Ports**:
  - `out`: the image.
  - `notes`: every note in flight as a uv point where it is on screen, coloured by track. The notes to hit are
    size 3. This can feed Lattice's plexus, Ouroboros brushes or Flow Weave emitters.
- **Dice**: every Drive target plus palette, walls and view. Levels, master, hit window and look-ahead start out
  of the Dice.
- **Rack**: listed as `Carrier`, captured by pull. Audio needs a click inside it.
- **Record**: WebM with sound. **Save preset** keeps the parameters, drum patterns, beings' seeds, FM-1 bindings and
  Drive routing.

## Credits

The control map and MIDI behaviour come from reading the community firmwares' sources:

- **Skiff** (illuminus5): the FM-1 input HAL, the CC map and REMOTE
- **JIANT FM** (Juan Jiant): the NRPN map, and the thermal "beings" idea and their genome shapes
- **PERF-1** (deamonSLINKY): the auto-DJ arc, the acid line that answers itself, and visualizers drawn from engine
  state rather than audio analysis
- **Felucca** (Hügelton Instruments), which all three build on

Those firmwares are GPL-3.0. Carrier re-implements these ideas in its own code and copies none of their source,
except the DX algorithm table, which is data from msfa (Apache-2.0).

## Limits

- Look-ahead means a change to density, style or section is heard and seen a few beats later, once the notes it
  shapes arrive. Sound parameters (cutoff, index, envelopes, sends) act at once.
- The physical buttons only reach Carrier if the firmware sends something when they're pressed. Most firmwares send
  nothing for buttons, so use Learn on whatever does arrive, or the on-screen panel. A small firmware patch that
  sends the raw panel (Skiff already *receives* REMOTE) would make every button and encoder live.
- The Drive clock and the frame loop run on `requestAnimationFrame`. Keep the tab or its output window visible.
