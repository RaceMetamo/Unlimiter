/* node test_fm1.js — the FM-1 link's MIDI parsing: notes, Skiff CCs, JIANT NRPNs, learn, relative encoders, REMOTE */
"use strict";
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const F = require("./unlimiter-fm1.js");
let fails = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if(!ok) fails++; console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : "  got " + JSON.stringify(got) + " want " + JSON.stringify(want))); };

const log = [];
const f = F.create({
  onEncoder: (i, s) => log.push(["enc", i, s]), onButton: (i, d) => log.push(["btn", i, d]),
  onKey: (n, v, d, ch) => log.push(["key", n, d, ch]), onParam: (n, v, ch) => log.push(["par", n, +v.toFixed(3), ch]),
  onExpr: (k, v) => log.push(["exp", k, +v.toFixed(2)])
});
const h = d => f.handle({ data: d });
const take = () => log.splice(0);

h([0x90, 60, 100]); h([0x80, 60, 0]); h([0x93, 64, 0]);
eq("notes, and note-on with velocity 0", take(), [["key", 60, true, 1], ["key", 60, false, 1], ["key", 64, false, 4]]);

h([0xB1, 74, 64]); h([0xB2, 73, 127]);
eq("Skiff CC map", take(), [["par", "brightness", 0.504, 2], ["par", "attack", 1, 3]]);

h([0xB0, 99, 0]); h([0xB0, 98, 4]); h([0xB0, 6, 127]); h([0xB0, 38, 127]);
eq("JIANT NRPN, 14-bit", take().pop(), ["par", "release", 1, 1]);

h([0xE0, 0, 64]); h([0xB0, 1, 127]); h([0xD0, 64]);
eq("bend, mod, pressure", take(), [["exp", "bend", 0], ["exp", "mod", 1], ["exp", "pressure", 0.5]]);

f.learn("K1"); f.state.learnAt -= 1000; h([0xB0, 20, 1]); h([0xB0, 20, 1]); h([0xB0, 20, 127]); h([0xB0, 20, 3]);
eq("learned relative encoder (two's complement)", take(), [["enc", "K1", 1], ["enc", "K1", -1], ["enc", "K1", 3]]);

f.learn("K2"); f.state.learnAt -= 1000; h([0xB0, 21, 40]); h([0xB0, 21, 45]); h([0xB0, 21, 43]);
eq("learned absolute knob → steps", take(), [["enc", "K2", 5], ["enc", "K2", -2]]);

f.learn("PLAY"); f.state.learnAt -= 1000; h([0x99, 36, 100]); h([0x89, 36, 0]);
eq("notes are never learned (they are music)", [f.bindingOf("PLAY"), take()], [null, [["key", 36, true, 10], ["key", 36, false, 10]]]);
f.cancelLearn();

f.learn("K3"); f.state.learnAt -= 1000; h([0xB0, 99, 0]); h([0xB0, 98, 1]); h([0xB0, 6, 64]); h([0xB0, 38, 0]); h([0xB0, 6, 66]); h([0xB0, 38, 0]);
eq("learned NRPN knob → steps", take().filter(x => x[0] === "enc"), [["enc", "K3", 2]]);

// PERF-1 REMOTE: the whole panel on channel 16
f.clearBindings(); f.state.btnAt = {};
h([0xBF, 116, 127]); eq("remote hello", f.isRemote(), true);
h([0xBF, 112, 127]); h([0xBF, 112, 0]); h([0xBF, 88, 67]); h([0xBF, 85, 62]); h([0xBF, 86, 65]);
h([0x9F, 48, 100]); h([0x8F, 48, 0]); h([0xBF, 7, 127]);
eq("remote buttons, encoders, keys (F3 = 53), master", take(), [["btn", "PLAY", true], ["btn", "PLAY", false], ["enc", "K1", 3], ["enc", "SELECT", -2], ["enc", "ALG", 1],
  ["key", 53, true, 16], ["key", 53, false, 16], ["exp", "master", 1]]);

// learn ignores what was already streaming before it began (a sequence playing out, automation)
f.clearBindings(); h([0xB0, 30, 10]); f.learn("SAVE"); f.state.learnAt = performance.now() - 300; f.state.seen["cc:1:30"] = f.state.learnAt - 500;
h([0xB0, 30, 90]); eq("streaming CC is not learned", f.bindingOf("SAVE"), null);
h([0xB0, 31, 127]); eq("a fresh CC is", f.bindingOf("SAVE"), "cc:1:31"); take();
h([0xB0, 31, 127]); h([0xB0, 31, 0]); h([0xB0, 31, 127]);
eq("button presses closer than 120 ms count once", take().filter(x => x[2] === true).length, 1);
f.turn("ALG", 2); f.state.btnAt = {}; f.press("FX", true); f.press("FX", false);
eq("the panel from code", take(), [["enc", "ALG", 2], ["btn", "FX", true], ["btn", "FX", false]]);

console.log(fails ? fails + " failed" : "all passed");
process.exit(fails ? 1 : 0);
