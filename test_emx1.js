/* node test_emx1.js [card.emx]   checks for unlimiter-emx1.js; pass a real card file to add the round-trip checks */
const E = require("./unlimiter-emx1.js"), fs = require("fs");
let pass = 0, fail = 0;
const ok = (c, m) => { if(c) pass++; else { fail++; console.log("FAIL", m); } };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const P = k => E.PARAMS.find(q => q.key === k);
function play(p, drive, passes){            // run the engine and collect the last full pass
  const e = E.createEngine(), L = new Float32Array(128), R = new Float32Array(128), all = [];
  e.setPattern(p); e.start(0);
  const n = E.bars(p) * E.lastStep(p); let cur = [], done = null, peak = 0, bad = 0, laps = 0;
  while(laps < (passes || 1)) {
    if(drive) drive(e, all.length);
    e.process(L, R, s => { all.push(s); if(s.i === 0) cur = []; cur.push(s); if(s.i === n - 1){ done = cur.slice(); laps++; } });
    for(const v of L){ if(v !== v) bad++; peak = Math.max(peak, Math.abs(v)); }
  }
  return { snaps: done, peak, bad, all };
}
function demo(){
  const p = E.initPattern(); E.setTempo(p, 130);
  for(let i = 0; i < 16; i++){ if(i % 4 === 0) E.setStep(p, 0, i, 1); if(i % 2) E.setStep(p, 6, i, 1); if(i % 3 === 0) p[E.noteByte(0, i)] = 36 + i; }
  return p;
}
{ // table
  const keys = E.PARAMS.map(q => q.key).concat(E.MOVES.map(m => m[0]));
  ok(new Set(keys).size === keys.length, "unique keys");
  const ops = E.PARAMS.filter(q => q.op).map(q => q.op); ok(new Set(ops).size === ops.length, "unique motion numbers");
  ok(P("s1.cut").op === 7 && P("s5.pan").op === 140 && P("d1.pit").op === 161 && P("d7B.pit").op === 417 && P("fx1.e1").op === 485 && P("fx3.e2").op === 494, "motion numbers seen in the card dumps");
}
{ // tempo
  for(const t of [20, 98.7, 120, 299.9, 300]){ const p = E.initPattern(); E.setTempo(p, t); ok(Math.abs(E.tempo(p) - t) < 1e-9, "tempo " + t); }
}
{ // playing and printing with nothing moving changes nothing
  const p = demo(), r = play(p), out = E.printLoop(p, r.snaps, new Set());
  ok(r.snaps.length === 16 && !r.bad && r.peak > 0.05 && r.peak <= 1, "plays, peak " + r.peak.toFixed(2));
  ok(same(out.pattern, p), "print with nothing moving is byte-identical");
}
{ // a moving cutoff becomes a motion lane, and that lane plays back as the same movement
  const p = demo(); p[P("s1.cut").off] = 60;
  const r = play(p, (e, n) => e.setDelta([P("s1.cut").off, Math.round(50 * Math.sin(n / 16 * 2 * Math.PI)), P("d1.pit").off, n % 16 < 8 ? 10 : -10, P("swing").off, n % 2 ? 6 : 0]), 2);
  const t = new Set(["s1.cut", "d1.pit", "swing"]), out = E.printLoop(p, r.snaps, t), q = out.pattern;
  ok(out.report.lanes.length === 2 && out.report.averaged.length === 1, "two lanes, swing averaged: " + JSON.stringify(out.report));
  ok(q[E.statusByte(9)] === 1 && q[E.statusByte(0)] === 1, "motion switched on for both parts");
  const back = play(q), ix = ["s1.cut", "d1.pit"].map(k => E.PARAMS.findIndex(x => x.key === k));
  ok(r.snaps.every((s, i) => ix.every(j => s.vals[j] === back.snaps[i].vals[j])), "the printed pattern replays the same values");
  ok(E.lanes(q).length === 2 && q[E.MOTION(2)] === 255, "unused slots are empty");
}
{ // more than 24 moving parameters: the widest win, the rest take their average
  const p = demo(), offs = E.PARAMS.filter(q => q.op).slice(0, 30);
  const r = play(p, (e, n) => e.setDelta(offs.flatMap((q, i) => [q.off, (n % 2 ? 1 : -1) * (5 + i)])), 2);
  const out = E.printLoop(p, r.snaps, new Set(offs.map(q => q.key)));
  ok(out.report.used === 24 && out.report.lanes.length === 24 && out.report.averaged.length >= 1, "24 slots at most " + out.report.used);
}
{ // pattern movement
  const base = demo(), Q = {}; const opt = { root: 0, scale: "minor", seed: 3 };
  ok(same(E.applyMoves(base.slice(), Q, opt), base), "no movement, no change");
  const rot = E.applyMoves(base.slice(), { "d1.rot": 1 }, opt); ok([0,1,4,5].map(i => E.getStep(rot, 0, i)).join("") === "0101", "rotate");
  const thin = E.applyMoves(base.slice(), { "d1.dens": -100 }, opt); ok([...Array(16).keys()].every(i => !E.getStep(thin, 0, i)), "density -100 empties");
  const more = E.applyMoves(base.slice(), { "d1.dens": 60 }, opt); let n = 0; for(let i = 0; i < 16; i++) n += E.getStep(more, 0, i); ok(n > 4 && n < 16, "density adds hits " + n);
  const tr = E.applyMoves(base.slice(), { "s1.trans": 5 }, opt); ok([...Array(16).keys()].every(i => { const v = tr[E.noteByte(0, i)]; return v > 127 || E.SCALES.minor.includes(v % 12); }), "transpose lands in the scale");
  ok(same(tr.slice(1638), base.slice(1638)), "movement leaves the rest alone");
}
{ // points
  const p = demo(), pts = [{ x: 0.01, y: 0, w: 1 }, { x: 0.51, y: 1, w: 1 }, { x: 0.99, y: 0.5, w: 0.1 }];
  E.pointsToSynth(p, 1, pts, { max: 2, low: 36, span: 24, root: 0, scale: "minor" });
  ok(p[E.noteByte(1, 0)] === 60 && p[E.noteByte(1, 8)] === 36 && p[E.noteByte(1, 15)] > 127, "points to notes, weakest dropped");
  E.pointsToDrums(p, pts, { max: 16 }); ok(E.getStep(p, 0, 0) && E.getStep(p, 8, 8) && E.getStep(p, 4, 15) && !E.getStep(p, 0, 4), "points to drums");
}
{ // every effect and oscillator, with everything swinging hard
  for(let t = 0; t < 16; t++){
    const p = demo(); p[E.FX(0)] = t; for(let k = 0; k < 9; k++) p[E.DRUM(k) + 5] |= 4; p[E.SYNTH(0) + 14] |= 4; p[E.SYNTH(0) + 2] = t; p[E.SYNTH(0) + 16] = (t % 5) << 4 | t % 6; p[E.SYNTH(0) + 18] = 127;
    const r = play(p, (e, n) => e.setDelta(E.PARAMS.flatMap((q, i) => [q.off, ((n * 37 + i * 61) % 255) - 127])), 2);
    ok(!r.bad && r.peak <= 1, "stable: " + E.FXN[t] + " / " + E.OSC[t]);
  }
}
{ const f = (0, eval)(E.source); ok(f.PARAMS.length === E.PARAMS.length && same(f.initPattern(), E.initPattern()), "source text evaluates on its own (Worker, AudioWorklet)"); }
if(process.argv[2]){
  const img = new Uint8Array(fs.readFileSync(process.argv[2])); ok(E.isEmx(img), "is a card file");
  let id = 0, lanesSeen = 0, known = 0;
  for(let i = 0; i < 256; i += 5){ const p = E.block(img, i), r = play(p); ok(!r.bad, "plays " + E.label(i)); if(same(E.printLoop(p, r.snaps, new Set()).pattern, p)) id++; else console.log("not identical", E.label(i)); }
  for(let i = 0; i < 256; i++) E.lanes(E.block(img, i)).forEach(l => { lanesSeen++; if(l.off >= 0) known++; });
  console.log(id + "/52 patterns print back byte-identical; motion lanes understood " + known + "/" + lanesSeen); ok(id === 52, "identity on real patterns");
}
console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
