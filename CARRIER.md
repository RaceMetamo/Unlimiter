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

## The FM-1: three ways to use it

The status box at the top of the **FM-1 — MIDI link** section says which of these is active.

### 1 · REMOTE: play Carrier from the whole FM-1 (PERF-1 firmware)

1. Press **Connect FM-1** under the screen.
2. On the FM-1, hold **SEL** and press **GLO**.

The FM-1 goes quiet and shows PLAYING THE BROWSER. It now sends its whole panel on MIDI channel 16, and Carrier
answers it:

- **Keys** arrive as notes 48–74 (F3–G5). They play the selected track and hit the lanes.
- **Buttons** arrive as CC 102–115.
- **Encoders** arrive as CC 85–91: SELECT, ALGORITHM, PRESETS, K1, K2, K3, K4.
- **MASTER** arrives as CC 7 and sets Carrier's volume.
- **Lights**: Carrier sends an acknowledgement (CC 117) every second, plus lights for the page's button, PLAY while
  playing, REC in PLAY mode, and the keys of the next note to hit (every octave of its lane). When nothing is coming,
  the scale's keys light instead.

Press **SEL + GLO** again to get the FM-1 back.

| Control | Does |
|---|---|
| **SELECT** | the track (KICK SNARE HATS PERC BASS LEAD PAD). The selected track is the one you play and hit |
| **ALGORITHM** | the selected track's DX algorithm, 1–32 (drums: the model) |
| **PRESETS** | the world. While playing, it changes on the next bar |
| **K1–K4** | the four parameters of the page, shown as one row of four cards at the top of the screen |
| **PLAY** | start / stop |
| **REC** | AUTO ⇄ PLAY |
| **SAVE** | mutate the selected track |
| **OCT−** | previous page |
| **OCT+** | mute / unmute the selected track (pick it with SELECT) |
| page buttons | **HOME** RUN · CAMERA · LOOK, **EDIT** VOICE · TONE, **ENV**, **LFO**, **FX** SENDS · SPACE, **SEL** SCALE, **ARP** GEN · STYLE, **SEQ** GROOVE · ARC, **GLO** COSMOS · SCOPE · POST. Pressing a button again shows its next page. On a drum track, the sound pages swap to tune, decay, tone and snap |

### 2 · FOLLOW: Carrier draws the FM-1's own music

Leave PERF-1 playing with MIDI out on. Its notes stream in on these channels:

| Part | MIDI channel |
|---|---|
| Pad | 1 |
| Pluck | 2 |
| Bass | 3 |
| Acid | 4 |
| Drums | 10 |

When **Music from** is set to auto, Carrier notices the stream (several notes a second, on two or more channels).
It then stops its own generator and draws PERF-1's music:

- each note launches from your ring and flies down its lane
- the drums push and twist the tunnel
- the beings, planets and comets play along

After 6 seconds of silence, Carrier goes back to its own generator.

Pick the FM-1 under **Its audio** (the FM-1 is a USB audio device) and the scopes, the bass-swollen planets and the
twinkling stars follow its actual sound too. Its tempo is followed. Its start/stop is not, unless you turn that on
in Advanced, because PERF-1's buttons send them.

### 3 · KEYS: any other firmware or keyboard

Its keys play the selected track and the lanes, and the knobs stay on the FM-1.

The **Advanced** section has the rest:

- **Its parameters → here**: Skiff's CC OUT and JIANT's MIDI OUT ALL send what their own knobs change, and Carrier
  moves the same parameter on the selected track.
- **Learn**: binds a CC or NRPN. Notes are never learned, because they're music, and anything already streaming
  when learn starts is ignored. Learned controls show as chips under the panel; click one to forget it.
- **Notes to FM-1**: plays Carrier's generator on the FM-1's own engines.
- **Send clock**: sends MIDI clock and start/stop.

### Without an FM-1

The on-screen panel works with the mouse: drag or scroll the encoders, click the buttons and keys. The computer
keyboard also works:

- `A W S E D F T G Y H U J K` play the keys, and `Z` / `X` change the octave
- `1`–`7` pick the track, `Tab` turns the page
- `Space` plays and stops, `R` switches AUTO / PLAY, `M` mutates, `V` changes the view
- the arrow keys turn ALGORITHM and PRESETS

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

- **One shader at low resolution** (FM-1 320×240, 384×216, 480×270 or 640×360) draws the cosmos and a
  **see-through neon tunnel**.
  - **Wall opacity** sets how much of the cosmos shows through.
  - **Neon colours** gives each lane its own accent; the rings cycle through them with depth.
  - The tunnel has N sides (one per lane), and they can morph round. It also has twist, curve, roll, fog, four wall
    styles and speed streaks.
  - Rings fall on the beat, and the kick pushes the tunnel.
- **The cosmos plays along**:
  - the nebula breathes with the pad and the reverb send
  - stars stream out of the vanishing point with the travel, and twinkle on the hats
  - planets (0–3, from the seed) swell with the bass, light their bands with it, and throw a nova on the kick
  - moons blink on the perc
  - a pulsar's beams flare on the snare
  - each lead note throws a comet in its track's colour
  - the beings drift through it, behind the walls
- **Notes stand apart from the tunnel**: they are solid shapes in their track's colour, while the walls are only lines.
  - The notes to hit are filled panels outlined white, with a marker pointing into the lane.
  - Kicks are double rings, snares are dotted rings, hats are streaks, perc is filled diamonds.
  - Bass is light trails with crossbars, and pad is ribbons.
- **Scopes in wireframe on top**:
  - the waveform wrapped round the judge ring
  - a spectrum ring further down the tunnel
  - an XY phase scope at the vanishing point

  They read Carrier's own mix, or the FM-1's audio when it is selected and Carrier is following it.
- **Sound → sight**: the selected track's sound settings also move the picture. **Sound → sight** sets how strongly.

  | Sound | Picture |
  |---|---|
  | index (drum tone) | scope amplitude |
  | cutoff | glow |
  | resonance (snap) | ripple shimmer on the walls |
  | drive and detune | RGB split |
  | release (decay) | trails |
  | feedback | twist jitter |
  | delay send | echo rings |
  | reverb send | nebula brightness |
  | LFO depth and rate | a tunnel wobble at the LFO's rate |
- **Post**: trails, glow, RGB split, a lock to a 16-colour palette (eight ramp steps and eight neon accents) with
  ordered dither, scanlines and CRT curvature, then integer upscaling.
- **Palettes**: PSYBER (Geylang Crunk, the default), THERMAL (JIANT's isotherm ramp), VAPOR, ACID, PHOSPHOR, DMG,
  C64 and INK.
- **Views**:
  - **RUN**: the tunnel
  - **COLONY**: every track's being, full size, labelled, over the cosmos
  - **ALGO**: the selected track's DX algorithm as boxes, with each operator lit by its envelope
- **Beings**, after JIANT's thermal organisms: four isotherms from a cold membrane to a hot core. The body comes
  from the sound:
  - spikes from the FM index, and their length from feedback
  - lobes from the ratio, and a nucleus per carrier
  - fray from drive, and ripple from resonance

  A being swells and heats as its track plays.

The HUD is drawn into the picture. It shows the page and track, K1–K4 (each in its own colour), the mode (REMOTE or
FOLLOW) and world, the score and combo, the section, and the evolve bar. Turn **HUD on output** off for a clean
projection.

### Projectiles, the player's colour, and the sections

- Every sounding note fires its own projectile from the ship, in its track's colour: kick a shockwave ring, snare a dotted double ring, hats a fast needle, perc a spinning diamond, bass a fat beam, lead a winged bolt, pad a wide wave.
- The judge ring, the waveform ring, the XY scope and the lane the ship is in take the selected track's colour, separate from the rest of the tunnel.
- The tunnel follows the arc: faded and ghostly in a BREAK, solidifying through a BUILD, fully solid on the DROP, and every new section is a jump (a push forward and a flash).

### Full screen

**⛶ Full screen** (stage bar), the **`** key (or Shift+F), or a double-click on the picture hides the panel, the emulator and the bars and fills the window (and the browser's full screen). Esc, ` or a double-click brings them back. The FM-1 keeps working while they're hidden.

### The city

The sky behind the tunnel is two worlds. The cosmos (nebula, planets, beings) shifts into a neon city in the rain: four layers of towers running to the horizon, lit windows, vertical neon signs and billboards, antenna beacons, and a wet street that mirrors the skyline. The beings stay and float over both.

- **Scene** (GLO, CITY page): auto cycles cosmos and city every **Shift time**; or lock either.
- **Day length / Time of day** (GLO, SKY page): midnight, dawn, day, dusk. 0 freezes the day at Time of day. At night the cosmos shows through the sky.
- **Rain, Tower height, Neon signs**: kick pulses the neon, hats thicken the rain, the snare is lightning, the pad thickens the fog, bass lights the street.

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
- Every button and encoder reaches Carrier only in PERF-1's REMOTE. Other firmwares send keys, and some send their
  parameters.
- The Drive clock and the frame loop run on `requestAnimationFrame`. Keep the tab or its output window visible.
