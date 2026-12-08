/* =====================================================================
   unlimiter-fm1.js — the M-VAVE FM-1 as a first-class Unlimiter input
   ---------------------------------------------------------------------
   The FM-1's panel (from the community firmwares' input HAL, hal/fm1_input.h):
     7 endless encoders  K1 K2 K3 K4 · ALGORITHM · PRESETS · SELECT
     14 buttons          FX SEL ENV LFO EDIT GLO HOME SAVE ARP SEQ PLAY REC OCT- OCT+
     27 keys             (notes), plus the expression keys (CC1, pitch bend) and pressure

   PERF-1's REMOTE (on the FM-1: hold SEL, press GLO) sends the whole panel on channel 16 —
   keys as notes 48–74, buttons CC 102–115 (127 down / 0 up), the encoders CC 85–91
   (SELECT ALGORITHM PRESETS K1 K2 K3 K4, 64 ± clicks), MASTER CC 7, a hello CC 116 each
   second — and takes lights back the same way, with an ack CC 117 each second. This module
   speaks it: that is the way to play a tool from every control on the unit.

   Outside REMOTE, firmwares send their *parameters*, not the panel. So this module also hears:

     keys      notes are notes on every firmware                 → onKey
     params    what a knob turned on the unit changes            → onParam
                 Skiff  (MENU › MIDI › CC OUT ON)  the CC map: 5 7 10 71–75 91 93 94
                 JIANT  (MENU › CONTROL › MIDI OUT ALL)  NRPN 0/id per track, 1/id globals
     controls  the physical panel, wherever a binding exists      → onEncoder / onButton
                 learned bindings (Learn, below: any CC, NRPN, note, PC)
                 the on-screen panel (mouse / touch / wheel) — always

   Load before the tool script. No dependencies. Browser global.

     const fm1 = UnlimiterFM1.create({
       onEncoder(id, steps){}, onButton(id, down){}, onKey(note, vel, down, ch){},
       onParam(name, v01, ch, raw){}, onExpr(kind, v){}, onClock(kind, bpm){}, onStatus(text){}
     });
     fm1.connect();                 // asks for WebMIDI (needs a click on some browsers)
     fm1.mountPanel(el);            // the on-screen FM-1: mirror, mouse control, learn
     fm1.learn("K1");  fm1.learnAll();
     fm1.noteOn(n, v, ch); fm1.noteOff(n, ch); fm1.cc(c, v, ch)
     fm1.isRemote(); fm1.remoteLights(buttonBits, keyBits)   // PERF-1 REMOTE: light the unit's panel
   ===================================================================== */
(function(global){
"use strict";
if(global.UnlimiterFM1) return;

const ENCODERS = ["K1","K2","K3","K4","ALG","PRE","SELECT"];
const ENC_LABEL = {K1:"KNOB 1",K2:"KNOB 2",K3:"KNOB 3",K4:"KNOB 4",ALG:"ALGORITHM",PRE:"PRESETS",SELECT:"SELECT"};
const BUTTONS = ["FX","SEL","ENV","LFO","EDIT","GLO","HOME","SAVE","ARP","SEQ","PLAY","REC","OCTM","OCTP"];
const BTN_LABEL = {OCTM:"OCT−",OCTP:"OCT+"};
const NKEYS = 27;
const LS = "unlimiter.fm1.v3";   // v2: bindings learned before learn ignored streaming traffic are dropped

/* Skiff's CC map (README › MIDI implementation), in and out, on the track's channel */
const SKIFF_CC = {5:"glide",7:"level",10:"pan",71:"resonance",72:"release",73:"attack",74:"brightness",75:"decay",91:"reverb",93:"chorus",94:"delay"};
/* JIANT's NRPN map (docs/NRPN.md): CC99 0 + CC98 id on the track's channel */
const JIANT_NRPN = {0:"level",1:"attack",2:"decay",3:"sustain",4:"release",5:"brightness",6:"pitch",7:"shape",
  9:"lfoRate",10:"lfoWave",12:"lfoFade",13:"lfoPitch",14:"lfoFilter",15:"lfoShape",16:"lfoAmp",
  33:"drive",34:"chorus",35:"delay",36:"reverb",38:"glide",39:"pan",44:"detune",
  115:"e0",116:"e1",117:"e2",118:"e3",119:"e4",120:"e5",121:"e6",122:"e7"};

const clamp=(v,a,b)=>v<a?a:v>b?b:v;

function create(opts){
  opts = opts || {};
  const cb = n => typeof opts[n] === "function" ? opts[n] : ()=>{};
  const onEncoder=cb("onEncoder"), onButton=cb("onButton"), onKey=cb("onKey"), onParam=cb("onParam"),
        onExpr=cb("onExpr"), onClock=cb("onClock"), onRemote=cb("onRemote"), onStatus=cb("onStatus"), onLearn=cb("onLearn"), onAny=cb("onAny");

  const S = {
    access:null, inputs:[], outputs:[], inSel:"auto", outSel:"auto",
    profile:"auto",            // auto | skiff | jiant | none
    base:48,                   // the note under the first key
    bindings:{},               // msgKey → {ctl, mode}
    learnCtl:null, learnQueue:null,
    enc:{}, btn:{}, keys:new Set(), last:{},
    nrpn:{}, mod:0, bend:0.5, at:0, expr:0,
    clockTicks:[], bpm:0, running:false,
    lastMsg:"", activity:0, firmware:"", params:{},
    seen:{}, lastNoteAt:0, noteTimes:[], remoteAt:0, remoteMaster:-1, litB:0, litK:0, ackAt:0, learnAt:0, mon:[], btnAt:{}
  };
  ENCODERS.forEach(e=>S.enc[e]=0);
  BUTTONS.forEach(b=>S.btn[b]=false);
  const panels = [];

  /* ---------- persistence ---------- */
  function save(){
    try{ localStorage.setItem(LS, JSON.stringify({inSel:S.inSel,outSel:S.outSel,profile:S.profile,base:S.base,bindings:S.bindings})); }catch(e){}
  }
  (function load(){
    try{ const o=JSON.parse(localStorage.getItem(LS)||"null"); if(o){
      if(o.inSel) S.inSel=o.inSel; if(o.outSel) S.outSel=o.outSel; if(o.profile) S.profile=o.profile;
      if(typeof o.base==="number") S.base=o.base; if(o.bindings) S.bindings=o.bindings; } }catch(e){}
  })();

  /* ---------- the panel's state, from any source ---------- */
  function encoder(id, steps, src){
    if(!steps) return;
    S.enc[id] += steps; S.activity = performance.now();
    flash(id); onEncoder(id, steps, src||"midi");
  }
  function button(id, down, src){
    if(S.btn[id] === !!down) return;
    if(down){ const now = performance.now(), was = S.btnAt[id]; if(was !== undefined && now - was < 120) return; S.btnAt[id] = now; }
    S.btn[id] = !!down; S.activity = performance.now();
    paint(); onButton(id, !!down, src||"midi");
  }
  function key(note, vel, down, ch, src){
    if(down) S.keys.add(note); else S.keys.delete(note);
    S.activity = performance.now();
    paint(); onKey(note, vel, down, ch||1, src||"midi");
  }

  /* ---------- incoming MIDI ---------- */
  function msgKey(kind, ch, a, b){ return kind+":"+ch+":"+a+(b!==undefined?":"+b:""); }
  // a value stream → steps: relative (two's complement or offset-64) or absolute (difference)
  function stepsFrom(bindKey, mode, v){
    const last = S.last[bindKey]; S.last[bindKey] = v;
    if(mode === "rel2c") return v===0||v===64 ? 0 : v<64 ? v : v-128;
    if(mode === "rel64") return v-64;
    if(mode === "abs"){ return last===undefined ? 0 : v-last; }
    // auto: endless encoders that send relative values stay near the ends (1/127) or the middle (63/65)
    const nearEnds = v<=12 || v>=116, nearMid = v>=58 && v<=70 && v!==64;
    const lastNearEnds = last!==undefined && (last<=12||last>=116);
    if(nearEnds && (last===undefined || lastNearEnds)) return v===0?0 : v<64 ? v : v-128;
    if(nearMid && last!==undefined && last>=58 && last<=70) return v-64;
    return last===undefined ? 0 : v-last;
  }
  function bound(k, v, isOn){
    const b = S.bindings[k]; if(!b) return false;
    if(ENCODERS.indexOf(b.ctl)>=0){
      if(b.mode==="note"){ if(isOn) encoder(b.ctl, b.dir||1); }
      else encoder(b.ctl, stepsFrom(k, b.mode||"auto", v));
    } else if(BUTTONS.indexOf(b.ctl)>=0){
      if(b.mode==="toggle"){ if(isOn) { button(b.ctl,true); setTimeout(()=>button(b.ctl,false),90); } }
      else button(b.ctl, isOn);
    }
    return true;
  }
  /* every message's key, when it was last seen: learn ignores traffic that was already flowing before it began
     (the unit's own sequencer playing notes out, automation, an LFO), so only what you move gets bound */
  function seen(k){ const t = S.seen[k]; S.seen[k] = performance.now(); if(k.startsWith("note:")) S.lastNoteAt = S.seen[k]; return t; }
  function tryLearn(k, kind, v, prevSeen){
    if(!S.learnCtl) return false;
    const now = performance.now(), ctl = S.learnCtl;
    if(prevSeen && prevSeen < S.learnAt && prevSeen > S.learnAt - 2500) return false;       // already streaming
    if(kind === "note" && S.noteTimes.filter(t => t > S.learnAt - 2500 && t < S.learnAt).length >= 3) return false;   // notes were already playing out
    if(now - S.learnAt < 250) return false;                                                  // the click that started learn
    let mode = "auto";
    if(kind==="note") mode = ENCODERS.indexOf(ctl)>=0 ? "note" : "hold";
    if(kind==="pc") mode = "toggle";
    if(kind==="cc" && BUTTONS.indexOf(ctl)>=0) mode = "hold";
    // drop whatever else this control was bound to, and whatever this message drove
    for(const kk in S.bindings) if(S.bindings[kk].ctl===ctl) delete S.bindings[kk];
    S.bindings[k] = {ctl, mode};
    S.last[k] = v;
    S.learnCtl = null; save();
    onLearn(ctl, k); status("learned "+label(ctl)+" ← "+k);
    if(S.learnQueue && S.learnQueue.length){ setTimeout(nextLearn, 350); }
    else if(S.learnQueue){ S.learnQueue=null; status("learn: done"); }
    paint();
    return true;
  }
  function param(name, v01, ch, raw){
    S.params[ch+":"+name] = v01; onParam(name, v01, ch, raw);
  }

  /* ---------- PERF-1 REMOTE: the whole panel on channel 16 ---------- */
  const RM_ENC = ["SELECT","ALG","PRE","K1","K2","K3","K4"];
  function remoteMsg(type, a, b){
    if(type === 0xB0){
      if(a === 116){ const was = isRemote(); S.remoteAt = b ? performance.now() : 0; if(!was && b) { status("FM-1 REMOTE linked — its whole panel plays this tool"); onRemote(true); } else if(!b){ onRemote(false); } sendAck(true); return true; }
      if(a >= 85 && a <= 91){ S.remoteAt = S.remoteAt || performance.now(); encoder(RM_ENC[a - 85], b - 64); return true; }
      if(a >= 102 && a <= 115){ button(BUTTONS[a - 102], b >= 64); return true; }
      if(a === 7 && isRemote()){ onExpr("master", b / 127, 16); return true; }
      return false;
    }
    if((type === 0x90 || type === 0x80) && isRemote() && a >= 48 && a <= 74){
      const on = type === 0x90 && b > 0;
      key(53 + (a - 48), on ? b / 127 : 0, on, 16, "remote");          // key 0 is F3
      return true;
    }
    return false;
  }
  function isRemote(){ return S.remoteAt > 0 && performance.now() - S.remoteAt < 3500; }
  function sendAck(force){ const now = performance.now(); if(!force && now - S.ackAt < 900) return; S.ackAt = now; send([0xBF, 117, 127]); }
  /* the lights on the unit: a bit per button (FM-1 order) and per key (0 = F3) */
  function remoteLights(btnMask, keyMask){
    if(!isRemote()) return;
    sendAck(false);
    const cb = btnMask ^ S.litB, ck = keyMask ^ S.litK;
    for(let i = 0; i < 14; i++) if(cb >> i & 1) send([0xBF, 102 + i, btnMask >> i & 1 ? 127 : 0]);
    for(let i = 0; i < 27; i++) if(ck >> i & 1) send(keyMask >> i & 1 ? [0x9F, 48 + i, 100] : [0x8F, 48 + i, 0]);
    S.litB = btnMask; S.litK = keyMask;
  }

  function handle(ev){
    const d = ev.data; if(!d || !d.length) return;
    const st = d[0];
    if(st >= 0xF8){                        // realtime
      if(st===0xF8) clockTick();
      else if(st===0xFA){ S.running=true; S.clockTicks.length=0; onClock("start", S.bpm); }
      else if(st===0xFB){ S.running=true; onClock("continue", S.bpm); }
      else if(st===0xFC){ S.running=false; onClock("stop", S.bpm); }
      return;
    }
    if(st >= 0xF0) return;                 // sysex etc.
    const type = st & 0xF0, ch = (st & 0x0F) + 1, a = d[1]|0, b = d[2]|0;
    S.lastMsg = Array.from(d).map(x=>x.toString(16).padStart(2,"0")).join(" ");
    S.mon.push(S.lastMsg); if(S.mon.length > 10) S.mon.shift(); monDirty = true;
    onAny(d, ch);
    if(ch === 16 && remoteMsg(type, a, b)) return;
    if(type===0x90 || type===0x80){
      const on = type===0x90 && b>0, k = msgKey("note",ch,a);
      const now = performance.now();
      if(on){ S.noteTimes.push(now); if(S.noteTimes.length > 16) S.noteTimes.shift(); }
      seen(k);                               // notes are music: never learned as a button or a knob
      key(a, on?b/127:0, on, ch);
      return;
    }
    if(type===0xC0){
      const k = msgKey("pc",ch,a);
      if(tryLearn(k,"pc",a,seen(k))) return;
      if(bound(k,a,true)) return;
      param("program", a/127, ch, a); return;
    }
    if(type===0xD0){ S.at=a/127; onExpr("pressure", S.at, ch); return; }
    if(type===0xE0){ S.bend=((b<<7)|a)/16383; onExpr("bend", S.bend*2-1, ch); return; }
    if(type!==0xB0) return;
    // CC — NRPN first (99/98 select, 6/38 data); 101/100 is RPN and ends the NRPN
    const N = S.nrpn[ch] || (S.nrpn[ch] = {msb:-1,lsb:-1,dm:0,rpn:false});
    if(a===99){ N.msb=b; N.rpn=false; return; }
    if(a===98){ N.lsb=b; N.rpn=false; return; }
    if(a===101||a===100){ N.rpn=true; if(a===101&&b===127) N.msb=-1; return; }
    if((a===6||a===38) && N.msb>=0 && !N.rpn){
      if(a===6){ N.dm=b; nrpnValue(ch,N,b<<7, true); }
      else nrpnValue(ch,N,(N.dm<<7)|b, false);
      return;
    }
    const k = msgKey("cc",ch,a);
    if(tryLearn(k,"cc",b,seen(k))) return;
    if(bound(k,b,b>=64)) return;
    // the firmwares' fixed CCs
    if(a===1){ S.mod=b/127; onExpr("mod", S.mod, ch); return; }
    if(a===11){ S.expr=b/127; onExpr("expr", S.expr, ch); return; }
    if(a===64||a>=120) { onExpr(a===64?"sustain":"panic", b/127, ch); return; }
    if(S.profile!=="jiant" && SKIFF_CC[a]){ if(!S.firmware) S.firmware="Skiff-style CCs"; param(SKIFF_CC[a], b/127, ch, b); return; }
    param("cc"+a, b/127, ch, b);
  }
  function nrpnValue(ch, N, v14, coarse){
    const k = msgKey("nrpn",ch,N.msb,N.lsb);
    const v7 = v14>>7;
    const ps = coarse ? S.seen[k] : seen(k); if(coarse) S.seen[k] = performance.now();
    if(tryLearn(k,"nrpn",v7,ps)) return;
    if(S.bindings[k]){
      const b = S.bindings[k];
      if(ENCODERS.indexOf(b.ctl)>=0){
        const last = S.last[k+"#14"]; S.last[k+"#14"] = v14;
        if(last!==undefined){ const st = Math.round((v14-last)/128); if(st) encoder(b.ctl, st); }
      } else button(b.ctl, v7>=64);
      return;
    }
    if(coarse && S.nrpnFine) return;      // a 14-bit sender follows with CC38: take that one
    if(!coarse) S.nrpnFine = true;
    if(S.profile!=="skiff" && N.msb===0 && JIANT_NRPN[N.lsb]!==undefined){
      if(!S.firmware) S.firmware="JIANT NRPN";
      param(JIANT_NRPN[N.lsb], v14/16383, ch, v14); return;
    }
    param("nrpn"+N.msb+"."+N.lsb, v14/16383, ch, v14);
  }
  function clockTick(){
    const t = performance.now(), T = S.clockTicks; T.push(t);
    if(T.length>48) T.shift();
    if(T.length>=24){ const span=(T[T.length-1]-T[0])/(T.length-1); if(span>0){ S.bpm = 60000/(span*24); } }
    onClock("tick", S.bpm);
  }

  /* ---------- ports ---------- */
  function status(t){ onStatus(t); panels.forEach(p=>p.status&&(p.status.textContent=t)); }
  function wantInput(i){
    if(S.inSel==="all") return true;
    if(S.inSel==="auto") return /fm-?1|felucca|jiant|skiff|perf|m-?vave|smk/i.test(i.name||"") || S.inputs.length===1;
    return i.id===S.inSel;
  }
  function wantOutput(){
    if(S.outSel==="none") return null;
    if(S.outSel==="auto") return S.outputs.find(o=>/fm-?1|felucca|jiant|skiff|perf|m-?vave/i.test(o.name||"")) || null;
    return S.outputs.find(o=>o.id===S.outSel) || null;
  }
  function rewire(){
    if(!S.access) return;
    S.inputs = Array.from(S.access.inputs.values());
    S.outputs = Array.from(S.access.outputs.values());
    S.inputs.forEach(i=>{ i.onmidimessage = wantInput(i) ? handle : null; });
    const on = S.inputs.filter(wantInput).map(i=>i.name);
    const out = wantOutput();
    status(on.length ? "listening: "+on.join(", ")+(out?"  ·  out: "+out.name:"") : (S.inputs.length? "no FM-1 found — pick an input" : "no MIDI inputs"));
    panels.forEach(p=>p.fillPorts&&p.fillPorts());
  }
  async function connect(){
    if(S.access){ rewire(); return true; }
    if(!navigator.requestMIDIAccess){ status("WebMIDI not available (use Chrome or Edge)"); return false; }
    try{
      S.access = await navigator.requestMIDIAccess({sysex:false});
      S.access.onstatechange = rewire;
      rewire(); return true;
    }catch(e){ status("MIDI refused: "+e.message); return false; }
  }

  /* ---------- MIDI out ---------- */
  function send(bytes, at){ const o=wantOutput(); if(o) try{ o.send(bytes, at); }catch(e){} }
  const api = {
    ENCODERS, BUTTONS, NKEYS, ENC_LABEL, BTN_LABEL, label,
    get state(){ return S; },
    connect, rewire,
    noteOn(n,v,ch,at){ send([0x90|((ch||1)-1)&15, n&127, clamp(Math.round(v*127),1,127)], at); },
    noteOff(n,ch,at){ send([0x80|((ch||1)-1)&15, n&127, 0], at); },
    cc(c,v,ch,at){ send([0xB0|((ch||1)-1)&15, c&127, clamp(Math.round(v),0,127)], at); },
    nrpn(msb,lsb,v14,ch){ const c=0xB0|((ch||1)-1)&15; send([c,99,msb]); send([c,98,lsb]); send([c,6,(v14>>7)&127]); send([c,38,v14&127]); },
    clock(at){ send([0xF8], at); }, start(){ send([0xFA]); }, stop(){ send([0xFC]); },
    panic(){ for(let ch=0;ch<16;ch++) send([0xB0|ch,123,0]); },
    hasOutput(){ return !!wantOutput(); },
    /* the panel from code (keyboard shortcuts, the tool's own UI) */
    turn(id,steps){ encoder(id,steps,"ui"); },
    press(id,down){ button(id,down,"ui"); },
    key(note,vel,down){ key(note,vel,down,1,"ui"); },
    /* learn */
    setClickLearn(on){ panelLearn(on); },
    learn(ctl){ S.learnCtl = ctl; S.learnQueue=null; S.learnAt = performance.now(); status("learn: move "+label(ctl)+" on the FM-1"); paint(); },
    learnAll(){ S.learnQueue = ENCODERS.concat(BUTTONS); nextLearn(); },
    cancelLearn(){ S.learnCtl=null; S.learnQueue=null; status("learn cancelled"); paint(); },
    skipLearn(){ S.learnCtl=null; if(S.learnQueue&&S.learnQueue.length) nextLearn(); else { S.learnQueue=null; paint(); } },
    unbind(ctl){ for(const k in S.bindings) if(S.bindings[k].ctl===ctl) delete S.bindings[k]; save(); paint(); },
    clearBindings(){ S.bindings={}; save(); paint(); },
    isRemote, remoteLights,
    get mode(){ return isRemote() ? "remote" : S.access ? "midi" : "off"; },
    bindings(){ return Object.keys(S.bindings).map(k => ({ key:k, ctl:S.bindings[k].ctl, mode:S.bindings[k].mode })); },
    unbindKey(k){ delete S.bindings[k]; save(); paint(); },
    monitor(){ return S.mon.slice(); },
    bindingOf(ctl){ for(const k in S.bindings) if(S.bindings[k].ctl===ctl) return k; return null; },
    set profile(v){ S.profile=v; save(); }, get profile(){ return S.profile; },
    set base(v){ S.base=v|0; save(); paint(); }, get base(){ return S.base; },
    setInput(id){ S.inSel=id; save(); rewire(); }, setOutput(id){ S.outSel=id; save(); rewire(); },
    serialize(){ return {inSel:S.inSel,outSel:S.outSel,profile:S.profile,base:S.base,bindings:S.bindings}; },
    load(o){ if(!o) return; Object.assign(S,{inSel:o.inSel||S.inSel,outSel:o.outSel||S.outSel,profile:o.profile||S.profile,
      base:typeof o.base==="number"?o.base:S.base,bindings:o.bindings||S.bindings}); save(); rewire(); paint(); },
    mountPanel, handle,           // handle(): feed raw bytes ({data:[...]}) — tests, or another bridge
    setLegend(map){ legend=map||{}; paint(); }
  };
  function label(c){ return ENC_LABEL[c] || BTN_LABEL[c] || c; }
  function nextLearn(){
    const c = S.learnQueue.shift(); S.learnCtl = c; S.learnAt = performance.now();
    status("learn ("+(ENCODERS.length+BUTTONS.length-S.learnQueue.length)+"/"+(ENCODERS.length+BUTTONS.length)+"): "+
      (ENCODERS.indexOf(c)>=0?"turn ":"press ")+label(c)+" — or Skip");
    paint();
  }

  /* ---------- the on-screen FM-1 ---------- */
  let legend = {};           // ctl → short text the tool shows under it (the page's job)
  const flashT = {}; let monDirty = false; let panelLearn = () => {};
  function flash(id){ flashT[id]=performance.now(); paint(); }
  function paint(){ panels.forEach(p=>p.paint()); }
  function mountPanel(host){
    if(!host) return null;
    injectCss();
    const root = document.createElement("div"); root.className="fm1p";
    root.innerHTML =
      '<div class="fm1p-top"><div class="fm1p-encs"></div></div>'+
      '<div class="fm1p-btns"></div><div class="fm1p-keys"></div>'+
      '<div class="fm1p-bar"><button data-a="connect">Connect FM-1</button><span class="fm1p-mode"></span>'+
      '<button data-a="skip" class="fm1p-l">Skip</button><button data-a="cancel" class="fm1p-l">Stop learn</button></div>'+
      '<div class="fm1p-ports"><select data-a="in"></select><select data-a="out"></select></div>'+
      '<div class="fm1p-status">not connected</div><div class="fm1p-mon"></div><div class="fm1p-binds"></div>';
    host.appendChild(root);
    const encs=root.querySelector(".fm1p-encs"), btns=root.querySelector(".fm1p-btns"), keys=root.querySelector(".fm1p-keys");
    const el={}; let learnMode=false;
    ENCODERS.forEach(id=>{
      const d=document.createElement("div"); d.className="fm1p-enc"+(id[0]==="K"?" k":"");
      d.innerHTML='<div class="fm1p-dial"><i></i></div><b>'+(id[0]==="K"?id:label(id).slice(0,6))+'</b><span></span>';
      encs.appendChild(d); el[id]=d;
      const dial=d.querySelector(".fm1p-dial"); let y0=null, acc=0;
      dial.addEventListener("pointerdown",e=>{ if(learnMode){ api.learn(id); return; } y0=e.clientY; acc=0; dial.setPointerCapture(e.pointerId); });
      dial.addEventListener("pointermove",e=>{ if(y0===null) return; acc+=(y0-e.clientY); y0=e.clientY; const st=Math.trunc(acc/5); if(st){ acc-=st*5; encoder(id,st,"ui"); } });
      dial.addEventListener("pointerup",()=>{ y0=null; });
      dial.addEventListener("wheel",e=>{ e.preventDefault(); encoder(id, e.deltaY<0?1:-1, "ui"); },{passive:false});
    });
    BUTTONS.forEach(id=>{
      const b=document.createElement("button"); b.className="fm1p-btn"; b.innerHTML='<b>'+label(id)+'</b><span></span>';
      btns.appendChild(b); el[id]=b;
      b.addEventListener("pointerdown",e=>{ e.preventDefault(); if(learnMode){ api.learn(id); return; } button(id,true,"ui"); });
      b.addEventListener("pointerup",()=>{ if(!learnMode) button(id,false,"ui"); });
      b.addEventListener("pointerleave",()=>{ if(S.btn[id]&&!learnMode) button(id,false,"ui"); });
    });
    const BLACK=[1,3,6,8,10];
    let nWhite=0; for(let i=0;i<NKEYS;i++) if(BLACK.indexOf((S.base+i)%12)<0) nWhite++;
    let wi=0;
    for(let i=0;i<NKEYS;i++){
      const k=document.createElement("div"), blk=BLACK.indexOf((S.base+i)%12)>=0;
      k.className="fm1p-key"+(blk?" bk":"");
      if(blk){ k.style.left=(wi/nWhite*100-100/nWhite*0.32)+"%"; k.style.width=(100/nWhite*0.64)+"%"; }
      else { k.style.left=(wi/nWhite*100)+"%"; k.style.width=(100/nWhite)+"%"; wi++; }
      keys.appendChild(k); el["key"+i]=k;
      k.addEventListener("pointerdown",e=>{ e.preventDefault(); k.setPointerCapture(e.pointerId); key(S.base+i,0.8,true,1,"ui"); k._on=true; });
      const up=()=>{ if(k._on){ k._on=false; key(S.base+i,0,false,1,"ui"); } };
      k.addEventListener("pointerup",up); k.addEventListener("pointercancel",up);
    }
    const q=s=>root.querySelector('[data-a="'+s+'"]');
    q("connect").onclick=()=>connect();
    q("skip").onclick=()=>api.skipLearn();
    q("cancel").onclick=()=>api.cancelLearn();
    panelLearn = on => { learnMode = on; root.classList.toggle("learning", on); };
    q("in").onchange=e=>api.setInput(e.target.value);
    q("out").onchange=e=>api.setOutput(e.target.value);
    function fillPorts(){
      const fill=(sel,list,cur,extra)=>{ sel.innerHTML=""; extra.concat(list.map(p=>[p.id,p.name])).forEach(([v,t])=>{
        const o=document.createElement("option"); o.value=v; o.textContent=t; sel.appendChild(o); }); sel.value=cur; if(sel.value!==cur) sel.value=extra[0][0]; };
      fill(q("in"),S.inputs,S.inSel,[["auto","in: FM-1 (auto)"],["all","in: every input"]]);
      fill(q("out"),S.outputs,S.outSel,[["auto","out: FM-1 (auto)"],["none","out: none"]]);
    }
    fillPorts();
    const panel={ status:root.querySelector(".fm1p-status"), fillPorts, paint(){
      const now=performance.now();
      ENCODERS.forEach(id=>{ const d=el[id]; const ang=(S.enc[id]*12)%360;
        d.querySelector("i").style.transform="rotate("+ang+"deg)";
        d.classList.toggle("hot", now-(flashT[id]||-1e9)<180);
        d.classList.toggle("lrn", S.learnCtl===id); d.classList.toggle("bound", !!api.bindingOf(id));
        d.querySelector("span").textContent = legend[id]||""; });
      BUTTONS.forEach(id=>{ const b=el[id]; b.classList.toggle("on",!!S.btn[id]); b.classList.toggle("lit",!!legend["*"+id]);
        b.classList.toggle("lrn", S.learnCtl===id); b.classList.toggle("bound", !!api.bindingOf(id));
        b.querySelector("span").textContent = legend[id]||""; });
      for(let i=0;i<NKEYS;i++) el["key"+i].classList.toggle("on", S.keys.has(S.base+i));
      root.querySelector('.fm1p-bar').classList.toggle("learning", !!S.learnCtl);
      const md = root.querySelector(".fm1p-mode"), rmt = isRemote();
      md.textContent = rmt ? "REMOTE — the whole panel" : S.access ? (S.inputs.some(wantInput) ? "connected" : "no FM-1 input") : "";
      md.className = "fm1p-mode" + (rmt ? " on" : "");
      if(monDirty){ root.querySelector(".fm1p-mon").textContent = S.mon.length ? "in: " + S.mon.slice(-6).join(" · ") : ""; }
      const bl = api.bindings(), sig = bl.map(b => b.key + b.ctl).join();
      if(sig !== panel._sig){ panel._sig = sig; const host = root.querySelector(".fm1p-binds"); host.innerHTML = "";
        bl.forEach(b => { const c = document.createElement("span"); c.className = "fm1p-chip"; c.textContent = label(b.ctl) + " ← " + b.key + " ✕"; c.title = "click to forget";
          c.onclick = () => api.unbindKey(b.key); host.appendChild(c); }); }
    }};
    panels.push(panel); panel.paint();
    // fade the flashes
    (function tick(){ panel.paint(); setTimeout(()=>requestAnimationFrame(tick), 120); })();
    return panel;
  }
  return api;
}

let cssDone=false;
function injectCss(){
  if(cssDone) return; cssDone=true;
  const s=document.createElement("style");
  s.textContent=`
  .fm1p{--fa:#7fd1c0;font:11px/1.2 ui-monospace,Menlo,Consolas,monospace;color:#c9cdc8;background:#141618;border:1px solid #2e3338;border-radius:6px;padding:8px;user-select:none}
  .fm1p-encs{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
  .fm1p-enc{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0}
  .fm1p-enc b{font-weight:600;font-size:9.5px;color:#8d9490;letter-spacing:.05em}
  .fm1p-enc span{font-size:9px;color:var(--fa);height:11px;overflow:hidden;white-space:nowrap;max-width:100%;text-overflow:ellipsis}
  .fm1p-dial{width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#3a3f44,#1b1e21);border:1px solid #444b51;position:relative;cursor:ns-resize;touch-action:none}
  .fm1p-enc.k .fm1p-dial{border-color:#5a6066}
  .fm1p-dial i{position:absolute;left:50%;top:3px;width:2px;height:10px;margin-left:-1px;background:#e8e6e1;border-radius:1px;transform-origin:50% 12px}
  .fm1p-enc.hot .fm1p-dial{box-shadow:0 0 0 2px var(--fa)}
  .fm1p-enc.bound b::after,.fm1p-btn.bound b::after{content:"•";color:var(--fa);margin-left:2px}
  .fm1p-enc.lrn .fm1p-dial,.fm1p-btn.lrn{animation:fm1pulse .6s infinite alternate}
  @keyframes fm1pulse{from{box-shadow:0 0 0 1px #e0714f}to{box-shadow:0 0 0 3px #e0714f}}
  .fm1p-btns{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;margin-top:6px}
  .fm1p-btn{background:#202427;border:1px solid #33393e;border-radius:3px;color:#aeb4b0;padding:3px 0 2px;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;min-width:0}
  .fm1p-btn b{font-size:9.5px;font-weight:600}
  .fm1p-btn span{font-size:8.5px;color:#6f7673;height:10px;overflow:hidden;white-space:nowrap;max-width:100%}
  .fm1p-btn.lit{border-color:color-mix(in srgb,var(--fa) 55%,#33393e)}
  .fm1p-btn.lit span{color:var(--fa)}
  .fm1p-btn.on{background:var(--fa);color:#101314;border-color:var(--fa)}
  .fm1p-btn.on span{color:#101314}
  .fm1p-keys{position:relative;height:38px;margin-top:6px}
  .fm1p-key{position:absolute;top:0;bottom:0;background:#d9d6cf;border:1px solid #141618;border-radius:0 0 3px 3px;cursor:pointer;touch-action:none;box-sizing:border-box}
  .fm1p-key.bk{background:#2a2d30;bottom:38%;z-index:1;border-color:#0c0d0e}
  .fm1p-key.on{background:var(--fa)}
  .fm1p-bar,.fm1p-ports{display:flex;gap:4px;margin-top:6px;flex-wrap:wrap;align-items:center}
  .fm1p-bar button{background:#24282b;border:1px solid #33393e;color:#c9cdc8;border-radius:3px;font:inherit;padding:3px 6px;cursor:pointer}
  .fm1p-mode{font-size:10px;color:#8d9490;padding:0 4px}.fm1p-mode.on{color:#101314;background:var(--fa);border-radius:3px}
  .fm1p-bar .fm1p-l{display:none}.fm1p-bar.learning .fm1p-l{display:inline-block}
  .fm1p-ck{display:flex;align-items:center;gap:4px;margin-left:auto;color:#8d9490}
  .fm1p-ports select{flex:1;min-width:0;background:#24282b;color:#c9cdc8;border:1px solid #33393e;border-radius:3px;font:inherit;padding:2px}
  .fm1p-status{margin-top:5px;color:#8d9490;font-size:10px;min-height:12px}
  .fm1p-mon{color:#5f6663;font-size:9.5px;min-height:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .fm1p-binds{display:flex;flex-wrap:wrap;gap:3px;margin-top:4px}
  .fm1p-chip{background:#24282b;border:1px solid #33393e;border-radius:3px;padding:1px 5px;font-size:9.5px;cursor:pointer;color:#aeb4b0}
  .fm1p-chip:hover{border-color:#e0714f;color:#ffb39c}
  .fm1p.learning .fm1p-dial,.fm1p.learning .fm1p-btn{cursor:copy}
  `;
  document.head.appendChild(s);
}

global.UnlimiterFM1 = {create, ENCODERS, BUTTONS, NKEYS, SKIFF_CC, JIANT_NRPN};
if(typeof module!=="undefined" && module.exports) module.exports = global.UnlimiterFM1;
})(typeof window!=="undefined" ? window : globalThis);
