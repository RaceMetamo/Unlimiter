/* ============================================================
   unlimiter-link.js — points, notes and pictures between tabs (schemaVersion 1)

   Inside the Rack, points travel by reference on a ports cable. Two
   tools open in two separate tabs (Lattice on the webcam in one,
   Overtone in another) share nothing — so this carries a points frame
   across tabs over a BroadcastChannel, downsampled and throttled.

   It costs nothing until someone listens: a receiver says "want"
   every two seconds; a sender only sends while it has heard a want in
   the last five. ARCHITECTURE.md keeps cross-tab traffic small on
   purpose — 256 points at 20 fps is about 5 KB a message.

   sender:    UnlimiterLink.sendPoints("lattice", frame)   // call every frame; it throttles
   receiver:  UnlimiterLink.listen(name => …, (name, frame) => …)
              UnlimiterLink.senders()   // [{name, count, age}]
   notes:     UnlimiterLink.sendNotes("overtone", step, bar, bpm, notes)
              UnlimiterLink.listenNotes((name, msg) => …)   // call listen() too, it asks for traffic
   picture:   UnlimiterLink.sendImage("lattice", canvas)    // call at the end of every frame; it throttles
              UnlimiterLink.wantImages(true)                // ask for pictures (about 0.6 MB each, 20 a second)
              UnlimiterLink.latestImage("lattice")          // a canvas, or null once it is 1.5 s old
              UnlimiterLink.imageSenders()                  // [{name, age}]
   ============================================================ */
(function(global){
"use strict";
const VERSION = "1.0";
const CH = "unlimiter-points";
const MAX = 256, HZ = 20;
const hasBC = typeof BroadcastChannel !== "undefined";
const bc = hasBC ? new BroadcastChannel(CH) : null;
let lastWant = 0, lastSend = {}, wantTimer = 0;
const seen = new Map();         // name -> {count, t, frame}
let lastWantImg = -1e9, wantImg = false, shotCv = null, shotG = null;
const pics = new Map();         // name -> {cv, g, data, t}
let onFrame = null, onSender = null, onNotes = null;

if(bc) bc.onmessage = e => {
  const m = e.data;
  if(!m || typeof m !== "object") return;
  if(m.k === "want"){ lastWant = performance.now(); if(m.img) lastWantImg = lastWant; return; }
  if(m.k === "pts" && m.name){
    const prev = seen.get(m.name);
    const f = toFrame(m, prev && prev.frame);
    const isNew = !prev;
    seen.set(m.name, { count: m.count, t: performance.now(), frame: f });
    if(isNew && onSender) onSender(m.name);
    if(onFrame) onFrame(m.name, f);
    return;
  }
  if(m.k === "img" && m.name){ if(wantImg) takeImage(m); return; }
  if(m.k === "notes" && m.name && onNotes) onNotes(m.name, m);
};

function toFrame(m, f){
  const n = m.count | 0;
  if(!f || f.capacity < n){
    let cap = 1; while(cap < n) cap <<= 1;
    f = { type: "points", space: m.space || "uv", aspect: m.aspect || 1, count: 0, capacity: cap, version: 0,
      positions: new Float32Array(cap * 3), colors: new Float32Array(cap * 3).fill(1),
      sizes: new Float32Array(cap).fill(1), presence: new Float32Array(cap).fill(1), tangents: new Float32Array(cap * 3) };
  }
  f.count = n; f.space = m.space || "uv"; f.aspect = m.aspect || 1;
  f.positions.set(m.p.subarray(0, n * 3));
  if(m.c) f.colors.set(m.c.subarray(0, n * 3));
  if(m.s) f.sizes.set(m.s.subarray(0, n));
  if(m.t) f.tangents.set(m.t.subarray(0, n * 3)); else f.tangents.fill(0, 0, n * 3);
  if(m.pr) f.presence.set(m.pr.subarray(0, n)); else f.presence.fill(1, 0, n);
  f.version = (f.version + 1) >>> 0;
  return f;
}

function sendPoints(name, frame){
  if(!bc || !frame) return false;
  const now = performance.now();
  if(now - lastWant > 5000) return false;                  // nobody listening
  if(now - (lastSend[name] || 0) < 1000 / HZ) return false;
  lastSend[name] = now;
  const n = Math.min(frame.count | 0, MAX), total = frame.count | 0;
  const stride = total > MAX ? total / MAX : 1;
  const p = new Float32Array(n * 3), c = frame.colors ? new Float32Array(n * 3) : null;
  const s = frame.sizes ? new Float32Array(n) : null, t = frame.tangents ? new Float32Array(n * 3) : null;
  const pr = frame.presence ? new Float32Array(n) : null;
  for(let i = 0; i < n; i++){
    const j = Math.floor(i * stride);
    for(let k = 0; k < 3; k++){
      p[i * 3 + k] = frame.positions[j * 3 + k];
      if(c) c[i * 3 + k] = frame.colors[j * 3 + k];
      if(t) t[i * 3 + k] = frame.tangents[j * 3 + k];
    }
    if(s) s[i] = frame.sizes[j];
    if(pr) pr[i] = frame.presence[j];
  }
  try{ bc.postMessage({ k: "pts", name, count: n, space: frame.space || "uv", aspect: frame.aspect || 1, p, c, s, t, pr }); }
  catch(e){ return false; }
  return true;
}

function listen(senderCb, frameCb){
  onSender = senderCb || null; onFrame = frameCb || null;
  if(!bc || wantTimer) return;
  want(); wantTimer = setInterval(want, 2000);
}
function want(){ try{ bc.postMessage({ k: "want", img: wantImg }); }catch(e){} }

/* pictures: a small copy of a tool's canvas, sent only while a tab asks for pictures. Raw pixels, so a
   receiver needs no decoding. WebGL canvases must be sent in the same frame they were drawn. */
function sendImage(name, src){
  if(!bc || !src || typeof document === "undefined") return false;
  const now = performance.now(), key = "img:" + name;
  if(now - lastWantImg > 5000 || now - (lastSend[key] || 0) < 1000 / HZ) return false;
  const sw = src.videoWidth || src.width, sh = src.videoHeight || src.height; if(!sw || !sh) return false;
  lastSend[key] = now;
  const k = Math.min(1, 512 / sw, 512 / sh), w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k));
  try{
    if(!shotCv){ shotCv = document.createElement("canvas"); shotG = shotCv.getContext("2d", { willReadFrequently: true }); }
    if(shotCv.width !== w || shotCv.height !== h){ shotCv.width = w; shotCv.height = h; }
    shotG.fillStyle = "#000"; shotG.fillRect(0, 0, w, h); shotG.drawImage(src, 0, 0, w, h);
    bc.postMessage({ k: "img", name, w, h, px: shotG.getImageData(0, 0, w, h).data });
  }catch(e){ return false; }
  return true;
}
function takeImage(m){
  const w = m.w | 0, h = m.h | 0; if(!(w > 0 && h > 0 && w <= 1024 && h <= 1024) || !m.px || m.px.length !== w * h * 4) return;
  let v = pics.get(m.name); if(!v){ const cv = document.createElement("canvas"); pics.set(m.name, v = { cv, g: cv.getContext("2d"), t: 0 }); }
  if(v.cv.width !== w || v.cv.height !== h){ v.cv.width = w; v.cv.height = h; }
  v.g.putImageData(new ImageData(m.px, w, h), 0, 0); v.t = performance.now();
}
function wantImages(on){ on = !!on; if(on === wantImg) return; wantImg = on; if(bc) want(); }
function imageSenders(){ const now = performance.now(); return [...pics].map(([name, v]) => ({ name, age: (now - v.t) / 1000 })); }
function latestImage(name){ const v = pics.get(name); return v && performance.now() - v.t < 1500 ? v.cv : null; }
/* notes: one message per 16th step, sent when the step is composed. notes = [{part, midi, notes?, vel, dur}],
   dur in beats; an empty list means the step is silent, so a listener can clear it. */
function sendNotes(name, step, bar, bpm, notes){
  if(!bc || performance.now() - lastWant > 5000) return false;
  try{ bc.postMessage({ k: "notes", name, step, bar, bpm, notes }); }catch(e){ return false; }
  return true;
}
function listenNotes(cb){ onNotes = cb || null; }
function senders(){
  const now = performance.now(), out = [];
  seen.forEach((v, k) => out.push({ name: k, count: v.count, age: (now - v.t) / 1000 }));
  return out;
}
function latest(name){
  const v = seen.get(name);
  return v && performance.now() - v.t < 1500 ? v.frame : null;
}

global.UnlimiterLink = { version: VERSION, available: !!bc, sendPoints, listen, senders, latest, sendNotes, listenNotes, sendImage, wantImages, imageSenders, latestImage };
})(typeof window !== "undefined" ? window : globalThis);
