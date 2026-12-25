# Algorhyth-EM-X — EMX-1 patterns driven by the suite (`emx1.html`, `unlimiter-emx1.js`)

Writes patterns and sounds for the Korg Electribe EMX-1 and saves them as the `.emx` file its SD card
uses. Everything in the suite that moves can move the pattern; **Print** turns what you heard into
data the EMX plays by itself.

`unlimiter-emx1.js` is the headless core (card format, voice, pattern movement, print).
`node test_emx1.js [card.emx]` tests it. The same source runs in an AudioWorklet for playback.

## What plays

    your pattern → Overtone's notes → points → pattern movement → knobs + Drive

Nothing before Print changes your pattern. Striped cells were added, faded cells were taken away.
**Modulation on/off** switches every layer at once.

- **Drive** — 173 targets: every continuous knob of all 14 parts, FX edits, accent levels, swing, BPM,
  the visualizer's zoom, crop and ink,
  and per part *density*, *rotate*, and for synths *transpose* and *gate length*. The **~** beside a slider adds a route.
  The red tick on a slider shows where the modulator has it.
- **Points** — from a Rack cable or a Lattice tab. *Points play* a synth: x is the step, height the pitch,
  snapped to the scale. Or the drums: height picks one of the nine parts. They are always `points.*` Drive sources too.
- **Overtone** — open it in another tab and tick *Follow Overtone's notes*. Kick, clap, hat, perc, bass,
  lead and pad go to the parts you choose; a pad chord sends its first note, since EMX parts play one note.
- **Dice** — sound knobs by default; levels, pans, tune, movement and tempo start unticked.

## Two views

**Panel view** is for playing: knobs, part pads and 16 step keys, with the same controls as the hardware in the
suite's own layout. **Grid view** shows all parts and the piano roll. Both edit the same pattern.

The panel is an original design (celadon enamel, ivory knobs, a tile strip after Singapore's shophouses), not a copy of
Korg's. In the ink tank, one drop per part jumps with its hits: pink for drums, lilac for synths. A synth's Drive makes the ink hotter.

- **Knobs**: drag up or down (Shift for fine), wheel or arrow keys. Double-click adds a modulator; the red dot shows where it has the knob.
- **Pads** play and select a part. **Step keys** switch steps or accents on and off, or become a 16-note keyboard for a synth.
- **Record**: while playing, pads and keys are written to the nearest step.
- **Motion rec**: while playing, knob movement is kept per step and repeats each loop until you Print or clear it. The knob's stored value is not changed.

## Simple mode

One full-screen panel for people who know the hardware: no sidebar, tabs or scrolling (*Simple mode* in the header, or
`emx1.html?simple`). It scales to any landscape screen, and every control stays in the same place for all 14 parts.

- All three effects show at once, arrows step through every list, and the 16 keys also choose patterns. While playing, a new pattern starts at the end of the loop.
- **Motion rec** is one button: on to record, off to keep. It prints by itself after one clean loop.
- The strip at the bottom explains whatever you point at. Double-click a knob to reset it.
- **Volume** is for listening only and is not saved to the card.
- Drive routes and points set up in the full tool keep working; a *Modulation* button appears when there are any.

## Visualizer

The window at the top of the panel shows a live picture under the ink: Lattice or Overtone open in another tab
(no cable needed), or any tool's image patched into **visualizer** in the Rack. *Whatever is sending* takes the Rack
cable first, then Lattice. *Incoming points* draws the points instead. When a picture stops, the ink tank returns.

*Fit* fills, fits or mirrors the picture. *Also behind the pattern display* puts it on the canvas that the output
window and the Rack use. Zoom, crop and ink amount are Drive targets. Keep the sending tab visible: browsers pause hidden tabs.

## Print

*Print last loop* takes the last complete pass:

- hits, notes and gates are written as steps
- each knob that moved becomes one of the pattern's **24 motion-sequence slots**, one value per step
- if more than 24 moved, the widest movements get the slots and the rest are set to their average; so are
  Tune, swing and accent level, which have no known motion number

A print is one pass, so an LFO longer than the pattern is cut off: give the pattern more bars, or a
shorter LFO. Parameters nothing touched stay byte for byte, existing motion included.

## Clock

*Tempo from this pattern*: the pattern leads and Drive's clock follows, so synced LFOs line up with the
bar. *Drive clock*: the pattern follows tap tempo, MIDI clock or, inside the Rack, the Rack's clock (the default there).

## Suite hooks

- **Drive sources**: `emx.d1`…`emx.s5` (hit envelopes), `emx.energy`, `emx.pos`, also registered in the Rack
- **Ports**: `out` image, `notes` points (uv, size 3 while sounding) out; `points`, `image` (visualizer) in
- **Link**: `unlimiter-link.js` gained `sendNotes` / `listenNotes`; Overtone sends one message per step, only while a tab listens.
  `sendImage` / `wantImages` / `latestImage` carry a 512-pixel picture 20 times a second, only while a tab asks. One line adds another tool

## Motion numbers

32 per part: synths 1–5 at 0–159, drums 1–7B at 160–447, FX edits at 485/486, 489/490, 493/494. Worked out
from the lanes in real card dumps, where they agree with each part's motion status, and from the ESX-1's
published table. **Not yet confirmed by loading a printed pattern on an EMX.** Also unconfirmed: the
length of gate values above 16 steps.

## Limits

- The voice is an approximation with no Korg samples. Audio In parts are silent.
- Songs, arpeggiator, saved mute/solo and output bus are kept but not edited.
- Modulators update from the page, so keep the tab visible; the pattern itself keeps playing in the background.
- Opened as a local file, audio works with a little more latency, but the microphone, MIDI and links to
  other tabs may not. Use localhost or GitHub Pages.
