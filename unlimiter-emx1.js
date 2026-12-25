/* ============================================================
   unlimiter-emx1.js — Korg Electribe EMX-1 patterns, headless (schemaVersion 1)

   Card file format, an approximate software voice, pattern movement and
   "print" (a heard, modulated loop written back as steps, notes and the
   EMX's own motion sequences). No DOM, no Web Audio: emx1.html runs the
   same source on the page, in an AudioWorklet and in a Worker, and
   `node test_emx1.js` tests it. See EMX1.md.

   The voice follows the owner's manual; it is not Korg's engine and holds
   no Korg samples.
   ============================================================ */
(function(global){
"use strict";
function core(){
const DRUM_WAVES=["BD-Dark","BD-99 1","BD-99 2","BD-Syn1","BD-Syn2","BD-Syn3","BD-Syn4","BD-Syn5","BD-Syn6","BD-Syn7","BD-Syn8","BD-Syn9","BD-Syn10","BD-Dist1","BD-Dist2","BD-Dist3","BD-Dist4","BD-Dist5","BD-Dist6","BD-Dist7","BD-Squas","BD-88 1","BD-88 2","BD-Digi","BD-DDD1","BD-DDD2","BD-Lynn","BD-Dry1","BD-Dry2","BD-Dry3","BD-Dry4","BD-Soft","BD-Hip","BD-R&B","BD-Jazz","BD-Break","BD-Ambi","BD-Def","BD-D&B1","BD-D&B2","BigBreak","SD-99 1","SD-99 2","SD-99 3","SD-99 4","SD-99 5","SD-88 1","SD-88 2","SD-88 3","SD-Syn1","SD-Syn2","SD-77","SD-Lynn","SD-Disco","SD-Dry1","SD-Dry2","SD-Dry3","SD-Dry4","SD-Dry5","SD-Dry6","SD-Ambi1","SD-Ambi2","SD-Ambi3","SD-Picl1","SD-Picl2","SD-Picl3","SD-Bras1","SD-Bras2","SD-Crckl","SD-Brk1","SD-Brk2","SD-Brk3","SD-Brk4","SD-D&B","SD-Clap1","SD-Clap2","SD-R&B1","SD-R&B2","SD-R&B3","SD-R&B4","SD-R&B5","RM-Ambi1","RM-Ambi2","RM-Dry","RM-DDD","RM-Lynn","RM-88","Clp-99 1","Clp-99 2","Clp-88 1","Clp-88 2","Clp-Nois","Clp-R&B1","Clp-R&B2","HH-99 1C","HH-99 1O","HH-99 2C","HH-99 2H","HH-99 2O","HH-99 3C","HH-99 3O","HH-88 C","HH-88 O","HH-Syn1C","HH-Syn1H","HH-Syn1O","HH-Syn2C","HH-Syn2O","HH-Syn3C","HH-Syn3O","HH-Nrm1C","HH-Nrm1O","HH-Nrm2C","HH-Nrm2O","HH-CrspC","HH-CrspO","HH-OldC","HH-OldO","HH-LynnC","HH-LynnO","Rid-99 1","Rid-99 2","Rid-KPR","Rid-Edg1","Rid-Edg2","Rid-Jazz","Crs-99 1","Crs-99 2","Crs-Norm","Crs-Spls","Tom-99","Tom-88","Tom-Simm","Tom-NrmH","Tom-NrmL","Tom-NrmF","Tom-Jazz","Bng-Hi","Bng-Slap","Bng-Lo1","Bng-Lo2","Cng-Hi1","Cng-Hi2","Cng-HiMt","Cng-Lo1","Cng-Lo2","Cng-LoMt","Cng-LynH","Cng-LynL","Timb-Hi1","Timb-Hi2","Timb-Lo1","Timb-Lo2","Timb-Rim","Claves","Cowbell","ChaChaBl","MamboBel","Agogo","Triangle","Tambouri","Junk1","Junk2","SleighBl","Shaker1","Shaker2","Cabasa1","Cabasa2","Cabasa3","Guiro-S","Guiro-L","Wbl-DDDH","Wbl-DDDL","Whistle","Baya-Ghe","Baya-Mt1","Baya-Mt2","Tbla-Na","Tbla-Tin","Tbla-Mt1","Tbla-Mt2","Djmb-1a","Djmb-1b","Djmb-1c","Djmb-2a","Djmb-2b","Djmb-2c","Udu","Taiko-Op","Taiko-Rm","Tsuzumi","GtrWah","Zap1","Zap2","SynPerc1","SynPerc2","SynPerc3","SynPerc4","SynPerc5","SynPerc6","Rev-BD","Rev-SD1","Rev-SD2","Rev-Crsh","Scratch1","Scratch2","Scratch3"];
const SYNTH_WAVES=["Piano","E.Piano","Clav","M1-Organ","Organ","Marimba","Vibe","Cymbell","Flute","AltoSax","M1-T.Sax","Trumpet","MuteTp","BrassEns","VoiceAh","M1-Choir","VoiceWav","Violin","Strings","Pizzicat","F.Guitar","A.Guitar","MuteGtr","FunkGtr","Sitar","A.Bass","E.Bass","M1-Bass","PickBass","SlapBass","FMBass","88Bass","BoostSaw","SawSqMix","HPFSaw","OctBass1","OctBass2","Saw5th","Squ5th","SynSin1","SynSin2","SynSin3","SynSin4","SynSin5","SynWire1","SynWire2","Digi1","Digi2","Digi3","Digi4","SynVox1","SynVox2","Endless","Syn-FX1","Syn-FX2","OrchHit","BandHit1","BandHit2","DiscoHit","RaveHit1","RaveHit2","RaveHit3","RaveHit4","RaveHit5","RaveHit6","CH-Piano","CH-M1Pia","CH-EPian","CH-Organ","CH-Strgs","CH-Gtr1","CH-Gtr2","DR-BDs","DR-SDs","DR-CymTm"];
// EMX-1 card file layout: the pattern table supplied by Race, checked against two real card dumps. Every edit changes single bytes in place.
const HEAD=512, BLOCK=4806, SIZE=1736704, NPAT=256;
const DRUM=k=>24+26*k, SYNTH=k=>258+276*k, FX=s=>1674+4*s, MOTION=i=>1686+130*i;
const DRUM_PARTS=['1','2','3','4','5','6A','6B','7A','7B'];
const OSC=['Waveform','Dual Osc','Chord','Unison','Ring Mod','Osc Sync','Cross Mod','VPM','Waveshape','Additive','Comb','Formant','Noise','PCM + Comb','PCM + WS','Audio In + Comb'];
const OSC_EDIT=[['Waveform','OSC2 pitch'],['Balance','OSC2 pitch'],['Chord','Voicing'],['Detune','OSC1 pitch'],['Mod depth','Mod pitch'],['Waveform','Mod pitch'],['Mod depth','Mod pitch'],['Mod depth','Mod harmonic'],['Wave shape','OSC2 pitch'],['OSC2 harmonic','OSC3 harmonic'],['Feedback','Comb pitch'],['Formant','Offset'],['Rate','Colour'],['Feedback','Comb pitch'],['Shape depth','Character'],['Feedback','Comb pitch']];
const FILTERS=['LPF','HPF','BPF','BPF+'];
const FXN=['Reverb','BPM Sync Delay','Short Delay','Mod Delay','Grain Shifter','Chorus / Flanger','Phaser','Ring Mod','Talking Mod','Pitch Shifter','Compressor','Distortion','Decimator','EQ','LPF','HPF'];
const FX_EDIT=[['Time','Level'],['Delay time','Depth'],['Delay time','Depth'],['Delay time','Depth'],['Speed','Balance'],['Speed','Depth'],['Speed','Depth'],['Osc freq','Balance'],['Formant','Offset'],['Pitch','Balance'],['Sensitivity','Attack'],['Gain','Level'],['Frequency','Bit depth'],['Low gain','High gain'],['Cutoff','Resonance'],['Cutoff','Resonance']];
const CHAINS=['Parallel','FX1 > FX2','FX2 > FX3','FX1 > FX2 > FX3'];
const BEATS=['16','32','8 triplet','16 triplet'], BEAT_LEN=[1/4,1/8,1/3,1/6];
const DESTS=['Pitch','OSC Edit 1','OSC Edit 2','Cutoff','Amp','Pan'];
const str=(d,o,n)=>String.fromCharCode(...d.subarray(o,o+n));
const isEmx=d=>d.length===SIZE && str(d,0,4)==='KORG' && str(d,8,3)==='EMX';
const label=i=>'ABCD'[i>>6]+'.'+String((i&63)+1).padStart(2,'0');
const block=(img,i)=>img.subarray(HEAD+i*BLOCK,HEAD+(i+1)*BLOCK);
// tempo word: 9 bits of whole BPM, 3 zero bits, then one decimal digit
const tempo=p=>{const v=(p[8]<<8)|p[9]; return (v>>7)+(v&15)/10;};
const setTempo=(p,bpm)=>{const t=Math.round(Math.min(300,Math.max(20,bpm))*10), v=(Math.floor(t/10)<<7)|(t%10); p[8]=v>>8; p[9]=v&255;};
const word=(p,o)=>(p[o]<<8)|p[o+1], setWord=(p,o,v)=>{p[o]=v>>8; p[o+1]=v&255;};
const MODTYPES=['Saw','Square','Triangle','S&H','EG'];
const ACC=[1638,1656];   // drum accent, synth accent: level, motion status, 16 step bytes
const gateSteps=v=>v<64?(v+1)/4:16+(v-63)*112/192;   // values above 16 steps are an assumption
const bars=p=>(p[11]&7)+1, beat=p=>(p[11]>>4)&3, rollN=p=>Math.min(4,(p[11]>>6)+2), lastStep=p=>(p[13]&15)+1;
const getStep=(p,k,i)=>(p[DRUM(k)+10+(i>>3)]>>(i&7))&1;
const setStep=(p,k,i,on)=>{const o=DRUM(k)+10+(i>>3); p[o]=on?p[o]|(1<<(i&7)):p[o]&~(1<<(i&7));};
const noteByte=(k,i)=>SYNTH(k)+20+i, gateByte=(k,i)=>SYNTH(k)+148+i;
function initPattern(){
  const p=new Uint8Array(BLOCK);
  p.set([...'Init    '].map(c=>c.charCodeAt(0)));
  p.set([0x3c,0,0,0,0,0x0f,0,0x3c,0,0,0x3f,0xff,0x3f,0xff,0x3f,0xff],8);
  [0,0x29,0x57,0x82,0x7e,0x5e,0x5f,0x8e,0x90].forEach((w,k)=>p.set([w,0x40,0x64,0x40,0x7f,0,0x20,0x40,0x40,0],DRUM(k)));
  for(let k=0;k<5;k++){ p.set([0,0x32,0,0,0x40,0,0,0x7f,0,0x40,0,0x64,0x40,0x40,0,0,0x20,0x40,0x40,0],SYNTH(k));
    p.fill(0xbc,SYNTH(k)+20,SYNTH(k)+148); p.fill(2,SYNTH(k)+148,SYNTH(k)+276); }
  for(const o of [1638,1656]){ p[o]=0x40; p.fill(0xff,o+2,o+18); }
  for(let s=0;s<3;s++) p.set([13,0x40,0x40,0],FX(s));
  for(let i=0;i<24;i++){ p[MOTION(i)]=0xff; p[MOTION(i)+1]=0xff; p.fill(0x80,MOTION(i)+2,MOTION(i)+130); }
  return p;
}
// Approximate software voice. It follows the parameter list in the owner's manual; it is not Korg's engine and uses no Korg samples.
const SR=44100, TAU=Math.PI*2;
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const mtof=n=>440*Math.pow(2,(n-69)/12);
const egSec=v=>0.006*Math.pow(2,v/127*9.6);
const cutHz=v=>30*Math.pow(2,clamp(v,0,127)/127*9.2);
function rng(seed){let s=seed*2654435761>>>0||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/2147483648-1;};}
// state variable filter (TPT form), stable up to Nyquist; coefficients are kept while hz and res stand still
function svf(){let a=0,b=0,lh=-1,lr=-1,g=0,k=0,d=0;const o={lp:0,bp:0,hp:0};return (x,hz,res)=>{
  if(hz!==lh||res!==lr){lh=hz;lr=res;g=Math.tan(Math.PI*clamp(hz,20,SR*0.45)/SR);k=2-1.93*res;d=1/(1+g*(g+k));}
  const v1=d*(a+g*(x-b)),v2=b+g*v1;a=2*v1-a;b=2*v2-b;if(a<1e-20&&a>-1e-20)a=0;if(b<1e-20&&b>-1e-20)b=0;o.lp=v2;o.bp=v1;o.hp=x-k*v1-v2;return o;};}
function blep(t,dt){if(t<dt){t/=dt;return t+t-t*t-1;}if(t>1-dt){t=(t-1)/dt;return t*t+t+t+1;}return 0;}
const saw=(ph,dt)=>2*ph-1-blep(ph,dt);
const frac=x=>x-Math.floor(x);

// ---------- drums ----------
function drumSound(name,idx,pitch){
  const r=rng(idx+7), semi=(pitch-64)/63*24, m=Math.pow(2,semi/12), v=(idx%9)/9, f=svf(), f2=svf();
  const mk=(sec,fn)=>{const n=Math.ceil(sec*SR),out=new Float32Array(n);for(let i=0;i<n;i++)out[i]=fn(i/SR,i);return out;};
  const tone=(sec,f0,f1,drop,dec,noise,click)=>{let ph=0;return mk(sec,t=>{ph+=(f1+(f0-f1)*Math.exp(-t/drop))*m/SR;return Math.sin(TAU*ph)*Math.exp(-t/dec)+noise*r()*Math.exp(-t/0.02)+(t<0.002?click*r():0);});};
  const noise=(sec,hz,type,dec,res=0.2)=>mk(sec,t=>f(r(),hz*m,res)[type]*Math.exp(-t/dec));
  const metal=(sec,hz,dec)=>{const fr=[205,304,370,523,540,800],ph=fr.map(()=>0);return mk(sec,t=>{let x=0;for(let k=0;k<6;k++){ph[k]=frac(ph[k]+fr[k]*m*(1+v*0.3)*1.5/SR);x+=ph[k]<0.5?1:-1;}return f2(f(x/6+r()*0.3,hz,0.3).bp,hz*0.8,0).hp*Math.exp(-t/dec)*1.6;});};
  const is=p=>name.startsWith(p);
  if(is('BD')||is('BigB')){const long=/88|Ambi|Def/.test(name);const o=tone(long?0.9:0.4,150+v*120,42+v*18,0.025+v*0.02,long?0.25:0.11,/Break|Big|Hip|Squa/.test(name)?0.5:0.05,0.4);
    if(/Dist|Squa/.test(name))for(let i=0;i<o.length;i++)o[i]=Math.tanh(o[i]*4)*0.7;return o;}
  if(is('SD')){let ph=0;const hz=2200+v*3500;return mk(0.35,t=>{ph+=(170+v*90)*m/SR;return Math.sin(TAU*ph)*Math.exp(-t/0.05)*0.6+f(r(),hz*m,0.25).bp*Math.exp(-t/(0.07+v*0.07));});}
  if(is('RM'))return tone(0.08,1700,1650,0.01,0.012,0.6,0.5);
  if(is('Clp'))return mk(0.3,t=>f(r(),(1100+v*500)*m,0.45).bp*1.6*(t<0.03?Math.exp(-(t%0.01)/0.003):Math.exp(-(t-0.03)/0.08)));
  if(is('HH')){const open=/O$|O /.test(name)||name.endsWith('O'),half=name.endsWith('H');return metal(open?0.6:half?0.25:0.1,7000+v*3000,open?0.17:half?0.07:0.022);}
  if(is('Rid'))return metal(1.1,5200+v*2000,0.35);
  if(is('Crs'))return noise(1.4,5500,'hp',0.4);
  if(is('Tom'))return tone(0.5,230-v*90,110-v*40,0.05,0.16,0.15,0.1);
  if(/^(Bng|Cng|Djmb|Tbla|Baya|Udu|Taiko|Tsuz|Timb)/.test(name)){const hz=/Hi/.test(name)?330:/Lo|Baya|Taiko/.test(name)?150:240;return tone(0.4,hz*1.35+v*60,hz+v*40,0.015,is('Taiko')?0.2:0.09,0.2,0.3);}
  if(/^(Claves|Wbl)/.test(name))return tone(0.1,2300-v*900,2250-v*900,0.01,0.018,0,0.4);
  if(/^(Cowb|ChaCha|Mambo|Agogo|Triang|Sleigh)/.test(name)){const hz=is('Triang')?2600:is('Cowb')?540:860;let a=0,b=0;return mk(0.5,t=>{a=frac(a+hz*m/SR);b=frac(b+hz*1.48*m/SR);return f((a<0.5?0.5:-0.5)+(b<0.5?0.5:-0.5),hz*2.2,0.4).bp*Math.exp(-t/(is('Triang')?0.25:0.08));});}
  if(/^(Tamb|Shaker|Cabasa|Guiro|Junk)/.test(name))return noise(0.25,6000+v*3000,'bp',is('Guiro')?0.09:0.045,0.4);
  if(is('Zap'))return tone(0.3,3000+v*2000,60,0.035,0.09,0,0);
  if(is('Rev')){const o=/BD/.test(name)?tone(0.5,160,45,0.03,0.14,0.05,0.3):noise(0.8,/Crsh/.test(name)?6000:2500,'bp',0.22);return o.reverse();}
  if(is('Scratch')){let ph=0;return mk(0.3,t=>{ph+=(500+450*Math.sin(TAU*7*t))*m/SR;return f(r()+saw(frac(ph),0.01),(900+700*Math.sin(TAU*7*t))*m,0.6).bp*Math.exp(-t/0.12);});}
  return tone(0.35,600+v*900,200+v*300,0.04,0.09,0.2,0.2);
}

// ---------- synth oscillators ----------
const CHORDS=[[0,4,7],[0,4,7,9],[0,4,7,10],[0,4,7,11],[0,3,7],[0,3,7,10],[0,3,6],[0,4,8],[0,5,7],[0,7,12]];
const VOWELS=[[800,1150],[400,1700],[300,2300],[450,800],[325,700]];
function oscillator(type,waveName,seed){
  const p=[0,0.13,0.29,0.47,0.61,0.79,0.91],r=rng(seed+3),comb=new Float32Array(4096),f1=svf(),f2=svf();let ci=0,held=0,hp=0,lp=0;
  const adv=(i,hz)=>{p[i]=frac(p[i]+hz/SR);return p[i];};
  const sw=(i,hz)=>saw(adv(i,hz),Math.min(0.5,hz/SR));
  const semis=v=>(v-64)/63*24, up=(hz,s)=>hz*Math.pow(2,s/12);
  const combf=(x,hz,fb)=>{const d=clamp(SR/hz,2,4090),j=(ci-d+4096)%4096,a=j|0,y=comb[a]+(comb[(a+1)&4095]-comb[a])*(j-a);const o=x+y*fb;comb[ci]=o;ci=(ci+1)&4095;return o*(1-fb*0.6);};
  const pcm=(hz,t)=>{const n=waveName,ph=adv(0,hz),h=(k,a)=>Math.sin(TAU*ph*k)*a;
    if(/Piano|Clav|Guitar|Gtr|Sitar/.test(n)){const d=Math.exp(-t*2.5);return (h(1,1)+h(2,0.5*d)+h(3,0.35*d)+h(5,0.15*d))*0.7*(0.35+0.65*d);}
    if(/Organ/.test(n))return (h(1,0.7)+h(2,0.45)+h(3,0.3)+h(4,0.2)+h(8,0.12))*0.65;
    if(/Vibe|Marimba|Cym/.test(n))return (h(1,1)+h(4,0.4*Math.exp(-t*8)))*Math.exp(-t*3);
    if(/SynSin|Flute/.test(n))return h(1,1);
    if(/Bass/.test(n))return (saw(ph,hz/SR)*0.6+h(1,0.7))*0.75;
    if(/Voice|Choir|Vox/.test(n)){const s=saw(ph,hz/SR);return (f1(s,750,0.85).bp+f2(s,1200,0.85).bp)*0.5;}
    if(/Digi|Wire|Endless|FX/.test(n))return (ph<0.25?0.8:-0.27)+h(7,0.25);
    if(/Sax|Tp|Trumpet|Brass|Violin|String|Pizz/.test(n)){const x=(sw(1,hz*1.004)+saw(ph,hz/SR))*0.5;return /Pizz/.test(n)?x*Math.exp(-t*9):x;}
    if(/Hit|Saw5th|Squ5th|CH-/.test(n))return (saw(ph,hz/SR)+sw(1,up(hz,7))+sw(2,up(hz,4)))*0.33*(/Hit/.test(n)?Math.exp(-t*4):1);
    return saw(ph,hz/SR);};
  return (hz,e1,e2,t)=>{const a=e1/127;switch(type){
    case 0:{const s=sw(0,hz),q=frac(p[0]+0.5);const sq=(s-saw(q,hz/SR));return s*(1-a)+sq*0.8*a+(e2!==64?sw(1,up(hz,semis(e2)))*0.5:0);}
    case 1:return sw(0,hz)*(1-a)+sw(1,up(hz,semis(e2)))*a;
    case 2:{const c=CHORDS[Math.floor(a*(CHORDS.length-0.01))];let x=0;for(let i=0;i<c.length;i++)x+=sw(i,up(hz,c[i]));return x/c.length*1.2;}
    case 3:{const b=up(hz,semis(e2));let x=0;for(let i=0;i<6;i++)x+=sw(i,b*(1+(i-2.5)*a*0.012));return x*0.3;}
    case 4:{const c=sw(0,hz);return c*(1-a)+c*Math.sin(TAU*adv(1,up(hz,semis(e2))))*a*1.4;}
    case 5:{const m=adv(0,hz),slave=frac(m*(1+e2/127*5));return saw(slave,hz*(1+e2/127*5)/SR)*(0.5+0.5*a)+(2*m-1)*(0.5-0.5*a);}
    case 6:{const mod=Math.sin(TAU*adv(1,up(hz,semis(e2))));return sw(0,Math.max(1,hz*(1+mod*a*2)));}
    case 7:{const harm=e2<8?0.25*(e2+1):Math.min(32,e2/4);return Math.sin(TAU*adv(0,hz)+a*5*Math.sin(TAU*adv(1,hz*harm)));}
    case 8:return Math.sin(Math.sin(TAU*adv(0,hz))*(1+a*7)*Math.PI/2)*0.7+(e2!==64?sw(1,up(hz,semis(e2)))*0.35:0);
    case 9:return (Math.sin(TAU*adv(0,hz))+Math.sin(TAU*adv(1,hz*Math.max(0.25,e1/4)))*0.6+Math.sin(TAU*adv(2,hz*Math.max(0.25,e2/4)))*0.45)*0.55;
    case 10:return combf(sw(0,hz)*0.6+r()*0.15,up(hz,e2/127*48),a*0.96);
    case 11:{const i=a*(VOWELS.length-1),j=Math.min(VOWELS.length-2,i|0),w=i-j,s=sw(0,hz),sh=Math.pow(2,semis(e2)/24);return (f1(s,(VOWELS[j][0]*(1-w)+VOWELS[j+1][0]*w)*sh,0.9).bp+f2(s,(VOWELS[j][1]*(1-w)+VOWELS[j+1][1]*w)*sh,0.9).bp)*0.55;}
    case 12:{const q=p[0]+hz*(1+a*40)/SR;p[0]=frac(q);if(q>=1)held=r();lp+=0.2*(held-lp);hp=held-lp;const c=semis(e2)/24;return c>0?held*(1-c)+hp*c:held*(1+c)-lp*c;}
    case 13:return combf(pcm(hz,t)*0.6,up(hz,e2/127*48),a*0.96);
    case 14:{const x=pcm(hz,t);return x*(1-a)+Math.sin(x*(1+e2/127*5)*Math.PI)*a;}
    default:return 0; // Audio In + Comb: nothing to process on the computer
  }};
}


// ---------- parameters: every continuous byte, with its motion-sequence number ----------
/* Motion numbers: 32 per part, synths 1-5 first, then drums 1-7B, then the effects at 0x1E4. Worked out from the
   lanes in two real card dumps (each part's own motion status agrees) and the ESX-1's published table.
   op 0 = this byte has no known motion number, so it cannot be printed as movement. */
const PARAMS=[];
(function(){
  const add=(key,label,off,min,max,op,part)=>PARAMS.push({key,label,off,min,max,op,part});
  for(let k=0;k<5;k++){const o=SYNTH(k),b=32*k,n='Synth '+(k+1)+' — ',s='s'+(k+1)+'.';
    [['e1','OSC edit 1',3,3],['e2','OSC edit 2',4,4],['tune','Tune',1,0,101],['glide','Glide',5,5],['cut','Cutoff',7,7],['res','Resonance',8,8],['egi','EG intensity',9,9],['drv','Drive',10,10],['lvl','Level',11,11],['pan','Pan',12,12],['eg','EG time',13,13],['mspd','Mod speed',17,21],['mdep','Mod depth',18,20]]
      .forEach(([x,l,f,op,max])=>add(s+x,n+l,o+f,0,max||127,op?b+op:0,9+k));}
  for(let k=0;k<9;k++){const o=DRUM(k),b=32*(5+k),n='Drum '+DRUM_PARTS[k]+' — ',s='d'+DRUM_PARTS[k]+'.';
    [['pit','Pitch',1,1],['lvl','Level',2,7],['pan','Pan',3,8],['eg','EG time',4,9],['mspd','Mod speed',7,17],['mdep','Mod depth',8,16]]
      .forEach(([x,l,f,op])=>add(s+x,n+l,o+f,0,127,b+op,k));}
  for(let s=0;s<3;s++){add('fx'+(s+1)+'.e1','FX'+(s+1)+' — edit 1',FX(s)+1,0,127,0x1E5+4*s,14+s);add('fx'+(s+1)+'.e2','FX'+(s+1)+' — edit 2',FX(s)+2,0,127,0x1E6+4*s,14+s);}
  add('swing','Pattern — Swing',10,0,25,0,-1);add('acc.d','Pattern — Drum accent',1638,0,127,0,-1);add('acc.s','Pattern — Synth accent',1656,0,127,0,-1);
})();
const byOp=new Map(PARAMS.filter(q=>q.op).map(q=>[q.op,q]));
const statusByte=part=>part<9?DRUM(part)+9:part<14?SYNTH(part-9)+19:FX(part-14)+3;
/* switches can be in a motion lane too: op -> [part, byte, value -> new byte] */
function switchOp(op){const u=op>>5,f=op&31;if(u>13)return null;const synth=u<5,part=synth?9+u:u-5,g=synth?f-14:f-10,sw=synth?SYNTH(u)+14:DRUM(u-5)+5,mo=sw+(synth?2:1);
  if(synth&&f===6)return [part,SYNTH(u)+6,(b,v)=>v>>5];
  return g===0?[part,sw,(b,v)=>(b&~16)|(v>63?16:0)]:g===1?[part,sw,(b,v)=>(b&~8)|(v>63?8:0)]:g===3?[part,sw,(b,v)=>(b&~4)|(v>63?4:0)]:
    g===4?[part,sw,(b,v)=>(b&~3)|(v<43?0:v<86?1:2)]:g===5?[part,mo,(b,v)=>(b&~0x70)|(Math.min(4,v>>4)<<4)]:g===8&&synth?[part,mo,(b,v)=>(b&~7)|Math.min(5,v>>4)]:null;}
function lanes(p){const out=[];for(let m=0;m<24;m++){const q=MOTION(m),op=(p[q]<<8)|p[q+1];if(op===0xffff)continue;
  const prm=byOp.get(op),sw=prm?null:switchOp(op);out.push({m,op,at:q+2,part:prm?prm.part:sw?sw[0]:-1,off:prm?prm.off:sw?sw[1]:-1,set:sw&&sw[2]});}return out;}

// ---------- streaming effects ----------
function makeFx(type){
  const buf=[0,1].map(()=>new Float32Array(type<=3?SR*4+64:8192));
  const DIV=[1/64,1/48,1/32,1/24,1/16,1/12,3/32,1/8,1/6,3/16,1/4,1/3,3/8,1/2,3/4,1];
  const combs=type===0?[[1116,1277,1422,1557],[1139,1300,1445,1580]].map(ds=>ds.map(d=>({b:new Float32Array(d),i:0,z:0}))):null;
  const st=[0,1].map(ch=>({ph:ch*0.25,w:0,hold:0,cnt:0,env:0,ap:[0,0,0,0],f:svf(),f2:svf(),z:0,n:0,g:new Float32Array(8192),d0:0,d1:0,x:1}));
  return (L,R,n,e1,e2,bpm)=>{
    const a=e1/127,b=e2/127;
    if(type===0){const fb=0.7+a*0.27,wet=b*0.9*0.25;for(let i=0;i<n;i++){const m=(L[i]+R[i])*0.5;let l=0,r=0;
      for(let c=0;c<2;c++)for(let j=0;j<4;j++){const q=combs[c][j],o=q.b[q.i];q.z+=(o-q.z)*0.4;if(q.z<1e-20&&q.z>-1e-20)q.z=0;q.b[q.i]=m+q.z*fb;if(++q.i===q.b.length)q.i=0;if(c)r+=o;else l+=o;}
      L[i]+=l*wet;R[i]+=r*wet;}return;}
    for(let ch=0;ch<2;ch++){const x=ch?R:L,s=st[ch],B=buf[ch],N=B.length;
      if(type<=3){ // echoes; a new delay time crossfades in over 30 ms
        const sec=type===2?0.001+a*0.06:240/bpm*DIV[Math.min(15,(a*16)|0)],d=clamp(Math.round(sec*SR),1,SR*4),fb=b*(type===2?0.8:0.75),wet=b*0.8;
        if(!s.d1)s.d0=s.d1=d;if(s.x>=1&&d!==s.d1){s.d0=s.d1;s.d1=d;s.x=0;}
        for(let i=0;i<n;i++){const o1=B[(s.w-s.d1+N)%N],o=s.x<1?B[(s.w-s.d0+N)%N]*(1-s.x)+o1*s.x:o1;if(s.x<1)s.x+=1/1323;
          s.z+=(o-s.z)*0.7;if(s.z<1e-20&&s.z>-1e-20)s.z=0;B[s.w]=x[i]+s.z*fb;s.w=(s.w+1)%N;x[i]+=o*wet;}
        if(type!==3)continue;}
      const G=type===3?s.g:B,tap=d=>{const j=(s.n-d+16384)%8192,i=j|0;return G[i]+(G[(i+1)&8191]-G[i])*(j-i);};
      for(let i=0;i<n;i++){const v=x[i];let y=v;switch(type){
        case 3:case 5:{s.ph=frac(s.ph+(0.05+a*4)/SR);const t=tap((0.004+(type===5?b*0.006:0.002)*(1+Math.sin(TAU*s.ph)))*SR*0.6);G[s.n]=v+(type===5?t*b*0.5:0);s.n=(s.n+1)&8191;y=(v+t*(type===5?0.8:0.3))*0.7;break;}
        case 4:{const len=Math.min(8192,Math.round((0.02+a*0.16)*SR));if(s.cnt>=len*2)s.cnt=0;const k=s.cnt%len;if(s.cnt<len)B[k]=v;else y=v*(1-b)+B[k]*b;s.cnt++;break;}
        case 6:{s.ph=frac(s.ph+(0.05+a*3)/SR);if((i&7)===0){const t=Math.tan(Math.PI*(300+1400*(1+Math.sin(TAU*s.ph)))/SR);s.hold=(t-1)/(t+1);}const c=s.hold;for(let k=0;k<4;k++){const o=c*y+s.ap[k];s.ap[k]=y-c*o;y=o;}y=v*(1-b*0.5)+y*b*0.5;break;}
        case 7:s.ph=frac(s.ph+(20+a*a*3000)/SR);y=v*(1-b)+v*Math.sin(TAU*s.ph)*b;break;
        case 8:{const k=a*4,j=Math.min(3,k|0),q=k-j,sh=Math.pow(2,(e2-64)/63);y=(s.f(v,(VOWELS[j][0]*(1-q)+VOWELS[j+1][0]*q)*sh,0.92).bp+s.f2(v,(VOWELS[j][1]*(1-q)+VOWELS[j+1][1]*q)*sh,0.92).bp)*0.7;break;}
        case 9:{const ratio=Math.pow(2,(e1-64)/63*2);s.ph=frac(s.ph+(1-ratio)/2048+1);B[s.n]=v;const g=Math.sin(Math.PI*s.ph),t=tap(s.ph*2048+2)*g*g+tap(frac(s.ph+0.5)*2048+2)*(1-g*g);s.n=(s.n+1)&8191;y=v*(1-b)+t*b;break;}
        case 10:{const q=Math.abs(v);s.env+=(q-s.env)*(q>s.env?1/(1+b*800):0.0005);const th=0.5-a*0.45;y=v*(s.env>th?(th+(s.env-th)*0.25)/s.env:1)*(1+a);break;}
        case 11:y=Math.tanh(v*(1+a*30))*(0.15+b*0.6);break;
        case 12:if(--s.cnt<=0){s.cnt=1+(1-a)*24;const q=Math.pow(2,1+b*10);s.hold=Math.round(v*q)/q;}y=s.hold;break;
        case 13:{const lo=s.f(v,250,0).lp,hi=s.f2(v,4000,0).hp;y=v+lo*(Math.pow(2,(e1-64)/32)-1)+hi*(Math.pow(2,(e2-64)/32)-1);break;}
        case 14:y=s.f(v,cutHz(e1),b*0.95).lp;break;
        case 15:y=s.f(v,cutHz(e1),b*0.95).hp;break;}
        x[i]=y;}
    }
  };
}

// ---------- the real-time instrument ----------
/* Feed it pattern bytes (setPattern) and an offset per byte (setDelta, what the modulators add). It plays from the
   bytes, so an edit or a modulator is heard on the next 0.7 ms chunk or the next step. */
const CTRL=32;
function createEngine(){
  let p=initPattern(),lane=[],bpm=120,playing=false,idx=0,abs=0,now=0,nextAt=0;
  const delta=new Int16Array(BLOCK),eff=new Uint8Array(BLOCK),mute=new Uint8Array(14),waves=new Map(),user={};
  const parts=Array.from({length:14},(_,i)=>({i,drum:i<9,o:i<9?DRUM(i):SYNTH(i-9),q:[],v:null,old:null,oldN:0,pan:0.5,lvl:0,amp:0,cut:64,hz:0,osc:null,okey:'',f:svf(),lfo:0,sh:0,shN:-1,r:rng(i+99),mg:1}));
  const fx=[0,1,2].map(()=>({type:-1,run:null,e1:64,e2:64,idle:1e9}));
  const bus=Array.from({length:4},()=>[new Float32Array(CTRL),new Float32Array(CTRL)]);
  const get=off=>eff[off]+delta[off];
  const g127=off=>clamp(get(off),0,127);
  function follow(slot,fired){ // put this step's motion values over the knob bytes
    eff.set(p);
    for(const l of lane){if(l.off<0)continue;const s=p[statusByte(l.part)];if(!s)continue;
      if(s===2&&l.part<14){if(fired[l.part]||l.held===undefined){const v=p[l.at+slot];if(v<128)l.held=v;}if(l.held!==undefined)eff[l.off]=l.set?l.set(eff[l.off],l.held):l.held;}
      else{const v=p[l.at+slot];if(v<128)l.last=v;if(l.last!==undefined)eff[l.off]=l.set?l.set(eff[l.off],l.last):l.last;}}
  }
  function fires(i,slot){return i<9?getStep(p,i,slot):p[noteByte(i-9,slot)]<128;}
  function step(out){
    const ls=lastStep(p),n=bars(p)*ls;if(idx>=n)idx=0;
    const slot=((idx/ls)|0)*16+idx%ls,len=60/bpm*BEAT_LEN[beat(p)]*SR,fired=[];
    for(let i=0;i<14;i++)fired[i]=fires(i,slot);
    follow(slot,fired);
    const swing=idx&1?clamp(get(10),0,25)/50*len:0;
    for(const v of parts){if(!fired[v.i])continue;const sw=eff[v.o+(v.drum?5:14)],rn=sw&8?rollN(p):1,A=ACC[v.drum?0:1];
      const acc=!((word(p,22)>>v.i)&1)||(p[A+2+(slot>>3)]>>(slot&7))&1?1:1-g127(A)/127*0.5;
      const at=nextAt+((word(p,18)>>v.i)&1?swing:0),gate=v.drum?0:gateSteps(p[gateByte(v.i-9,slot)]);
      for(let j=0;j<rn;j++)v.q.push({at:Math.round(at+j*len/rn),acc,note:v.drum?0:p[noteByte(v.i-9,slot)],gate:Math.round(Math.min(gate,rn>1?1/rn:gate)*len)});}
    if(out){const snap={i:idx,n,slot,abs,at:nextAt,bpm,ls,spb:1/BEAT_LEN[beat(p)],fired:fired.map(x=>x?1:0),drums:0,notes:[],gates:[],vals:new Uint8Array(PARAMS.length)};
      for(let k=0;k<9;k++)if(fired[k])snap.drums|=1<<k;for(let k=0;k<5;k++){snap.notes.push(p[noteByte(k,slot)]);snap.gates.push(p[gateByte(k,slot)]);}
      PARAMS.forEach((q,j)=>snap.vals[j]=clamp(get(q.off),q.min,q.max));out(snap);}
    idx=(idx+1)%n;abs++;nextAt+=len;
  }
  const lfoOf=(v,o,rate,n)=>{const type=(eff[o]>>4)&7,t0=v.lfo;v.lfo+=rate/SR*n;const f=frac(t0);if(Math.floor(t0)!==v.shN){v.shN=Math.floor(t0);v.sh=v.r();}
    return type===4?Math.exp(-t0*2):type===1?(f<0.5?1:-1):type===2?1-4*Math.abs(f-0.5):type===3?v.sh:1-2*f;};
  const rateOf=o=>{const s=g127(o+1);return eff[o]&128?bpm/60*Math.pow(2,(s/127*6|0)-3):0.1*Math.pow(2,s/127*8);};
  const sound=w=>{let s=waves.get(w);if(!s){s=drumSound(DRUM_WAVES[w]||'?',w,64);waves.set(w,s);}return s;};
  function begin(v,e){
    v.lfo=0;v.shN=-1;
    if(v.drum){v.old=v.v;v.oldN=64;v.v={s:user[v.i]||sound(p[v.o]),pos:0,env:1,acc:e.acc};}
    else{const first=!v.v;v.v={t:0,env:1,acc:e.acc,gate:e.gate,target:mtof(e.note)};if(first&&!v.hz)v.hz=v.v.target;}
  }
  function drum(v,out,n){ // out gains the part; returns pan shift
    const o=v.o,m=lfoOf(v,o+6,rateOf(o+6),n)*(g127(o+8)-64)/63,dest=eff[o+6]&7;
    const ratio=Math.pow(2,(g127(o+1)-64)/63*2+(dest===0?m:0)),dec=eff[o+5]&16?Math.exp(-3/(egSec(g127(o+4))*SR)):1,want=g127(o+2)/127*(dest===4?clamp(1+m,0,2):1);
    const lvl0=v.lvl;v.lvl+=(want-v.lvl)*0.25;
    for(const w of [v.old,v.v]){if(!w)continue;const s=w.s,L=s.length-1;let fade=w===v.old?v.oldN:0;
      for(let i=0;i<n;i++){if(w.pos>=L){if(w===v.v)v.v=null;break;}let g=w.env*w.acc*(lvl0+(v.lvl-lvl0)*i/n);if(w===v.old){if(fade<=0)break;g*=fade--/64;}
        const j=w.pos|0,f=w.pos-j,r=L-w.pos;out[i]+=(s[j]+(s[j+1]-s[j])*f)*g*(r<64?r/64:1);w.pos+=ratio;w.env*=dec;}
      if(w===v.old){v.oldN=fade;if(fade<=0)v.old=null;}else if(v.v&&w.env<0.0005)v.v=null;}
    return dest===5?m:0;
  }
  function synth(v,out,n){
    const o=v.o,w=v.v,type=p[o+2]&15,key=type+':'+p[o];if(v.okey!==key){v.okey=key;v.osc=oscillator(type,SYNTH_WAVES[p[o]]||'',v.i-9+p[o]);}
    const m=lfoOf(v,o+16,rateOf(o+16),n)*(g127(o+18)-64)/63,dest=eff[o+16]&7,ft=eff[o+6]&3,decay=eff[o+14]&16;
    let e1=g127(o+3),e2=g127(o+4);if(dest===1)e1=clamp(e1+m*64,0,127);if(dest===2)e2=clamp(e2+m*64,0,127);
    v.cut+=(g127(o+7)+(dest===3?m*64:0)-v.cut)*0.35;
    const res=g127(o+8)/127*0.95,egi=(g127(o+9)-64)/63*90,drv=g127(o+10)/127,es=Math.exp(-3/(egSec(g127(o+13))*SR)),gl=g127(o+5),glide=gl?1-Math.exp(-1/(SR*gl/127*0.25)):1;
    const tune=Math.pow(2,(clamp(get(o+1),0,101)-50)/1200),pm=dest===0?Math.pow(2,m):1,am=dest===4?clamp(1+m,0,2):1,lvl0=v.lvl;v.lvl+=(g127(o+11)/127*0.6-v.lvl)*0.25;
    const target=w.target*tune;let hz=cutHz(v.cut+egi*w.env);
    for(let i=0;i<n;i++){
      v.hz+=(target-v.hz)*glide;if((i&7)===0)hz=cutHz(v.cut+egi*w.env);
      const raw=v.osc(v.hz*pm,e1,e2,w.t/SR),F=v.f(raw,hz,res);let x=ft===0?F.lp:ft===1?F.hp:ft===2?F.bp:F.bp+raw*0.7;
      if(drv>0)x=Math.tanh(x*(1+drv*8))/(1+drv*1.2);
      const want=(decay?w.env:w.t>w.gate?Math.max(0,1-(w.t-w.gate)/600):1)*am*w.acc;v.amp+=clamp(want-v.amp,-1/90,1/90);
      out[i]+=x*v.amp*(lvl0+(v.lvl-lvl0)*i/n);w.env*=es;w.t++;
    }
    if((decay?w.env<0.0025:w.t>w.gate+600)&&v.amp<0.003)v.v=null;
    return dest===5?m:0;
  }
  const tmp=new Float32Array(CTRL);
  function chunk(L,R,at,n,onStep){
    if(playing)while(nextAt<now+n)step(onStep);
    for(const b of bus){b[0].fill(0);b[1].fill(0);}
    const used=[0,0,0];
    for(const v of parts){
      let i=0,shift=0;tmp.fill(0);
      while(i<n){ // split the chunk where a note starts
        if(v.q.length&&v.q[0].at<=now+i){begin(v,v.q.shift());continue;}
        const end=v.q.length?Math.min(n,Math.max(i+1,v.q[0].at-now)):n;
        if(v.v||v.old)shift=(v.drum?drum:synth)(v,i||end<n?tmp.subarray(i,end):tmp,end-i);
        i=end;}
      const sw=eff[v.o+(v.drum?5:14)],send=sw&4,b=send?bus[1+Math.min(2,sw&3)]:bus[0];if(send)used[Math.min(2,sw&3)]=1;
      v.mg+=((mute[v.i]?0:1)-v.mg)*0.3;v.pan+=(clamp(g127(v.o+(v.drum?3:12))/127+shift*0.5,0,1)-v.pan)*0.3;
      const gl=Math.cos(v.pan*Math.PI/2)*v.mg,gr=Math.sin(v.pan*Math.PI/2)*v.mg;for(let j=0;j<n;j++){b[0][j]+=tmp[j]*gl;b[1][j]+=tmp[j]*gr;}
    }
    const chain=p[12]&3,link=[chain===1||chain===3,chain===2||chain===3];
    for(let s=0;s<3;s++){const o=FX(s),f=fx[s],type=p[o]&15,b=bus[1+s];f.idle=used[s]?0:f.idle+n;if(f.idle>SR*6)continue;
      if(f.type!==type){f.type=type;f.run=makeFx(type);}
      f.e1+=(g127(o+1)-f.e1)*0.3;f.e2+=(g127(o+2)-f.e2)*0.3;
      f.run(b[0],b[1],n,type===1||type===3?g127(o+1):f.e1,f.e2,bpm);
      const d=s<2&&link[s]?bus[2+s]:bus[0];if(s<2&&link[s])used[s+1]=1;for(let j=0;j<n;j++){d[0][j]+=b[0][j];d[1][j]+=b[1][j];}}
    const D=bus[0];for(let j=0;j<n;j++){L[at+j]=Math.tanh(D[0][j]*0.55);R[at+j]=Math.tanh(D[1][j]*0.55);}
    now+=n;
  }
  return {
    get playing(){return playing;},get now(){return now;},
    setPattern(q,keepBpm){p=q;const old=lane;lane=lanes(p);lane.forEach(l=>{const w=old.find(x=>x.op===l.op);if(w){l.last=w.last;l.held=w.held;}});
      const ls=lastStep(p),n=bars(p)*ls,i=(idx+n-1)%n;if(!keepBpm)bpm=tempo(p);follow(((i/ls)|0)*16+i%ls,[]);},
    setDelta(list){delta.fill(0);for(let i=0;i<list.length;i+=2)delta[list[i]]=list[i+1];},
    setBpm(v){if(v>=10&&v<=400)bpm=v;},setMute(list){mute.fill(0);list.forEach(i=>mute[i]=1);},
    setWave(w,data){waves.set(w,data);},setUser(i,data){if(data)user[i]=data;else delete user[i];},
    start(at){playing=true;idx=at||0;abs=at||0;nextAt=now;parts.forEach(v=>{v.q.length=0;});},
    stop(){playing=false;parts.forEach(v=>{v.q.length=0;if(v.v&&!v.drum)v.v.gate=Math.min(v.v.gate,v.v.t);});},
    /** play one part now, by hand; note is ignored by drums */
    hit(i,note){parts[i].q.unshift({at:now,acc:1,note,gate:Math.round(SR*0.25)});},
    process(L,R,onStep){for(let i=0;i<L.length;i+=CTRL)chunk(L,R,i,Math.min(CTRL,L.length-i),onStep);}
  };
}
/* one seamless loop, offline: the pattern runs twice and the second pass is kept, so tails wrap round */
function renderLoop(p,silent,users){
  const e=createEngine();e.setPattern(p);e.setMute(silent||[]);for(const i in users||{})e.setUser(i,users[i].data||users[i]);
  const len=Math.round(bars(p)*lastStep(p)*60/tempo(p)*BEAT_LEN[beat(p)]*SR),L=new Float32Array(len*2),R=new Float32Array(len*2);
  e.start(0);e.process(L,R);return [L.slice(len),R.slice(len)];
}

// ---------- pattern movement: what modulators do to steps and notes ----------
const SCALES={chromatic:[0,1,2,3,4,5,6,7,8,9,10,11],minor:[0,2,3,5,7,8,10],phrygian:[0,1,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],major:[0,2,4,5,7,9,11],'minor penta':[0,3,5,7,10],hirajoshi:[0,2,3,7,8],'in-sen':[0,1,5,7,10],hijaz:[0,1,4,5,7,8,10]};
function snap(n,root,scale){const s=SCALES[scale]||SCALES.chromatic;for(let d=0;d<12;d++)for(const x of [n-d,n+d])if(x>=0&&x<128&&s.includes(((x-root)%12+12)%12))return x;return clamp(n,0,127);}
const hash=(a,b,c)=>{let h=(a*374761393+b*668265263+c*2147483647)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
const MOVES=[];
for(let k=0;k<5;k++){const n='Synth '+(k+1)+' — ',s='s'+(k+1)+'.';MOVES.push([s+'dens',n+'Note density',-100,100,0,9+k],[s+'rot',n+'Rotate steps',0,15,0,9+k],[s+'trans',n+'Transpose',-24,24,0,9+k],[s+'gate',n+'Gate length %',25,400,100,9+k]);}
for(let k=0;k<9;k++){const n='Drum '+DRUM_PARTS[k]+' — ',s='d'+DRUM_PARTS[k]+'.';MOVES.push([s+'dens',n+'Hit density',-100,100,0,k],[s+'rot',n+'Rotate steps',0,15,0,k]);}
function applyMoves(p,Q,opt){ // changes p in place; Q holds resolved values under the MOVES keys
  const ls=lastStep(p),B=bars(p),seed=opt.seed|0;
  for(let i=0;i<14;i++){const drum=i<9,s=drum?'d'+DRUM_PARTS[i]+'.':'s'+(i-8)+'.',dens=(Q[s+'dens']||0)/100,rot=Math.round(Q[s+'rot']||0)%ls,tr=drum?0:Math.round(Q[s+'trans']||0),gate=drum?1:(Q[s+'gate']||100)/100;
    if(!dens&&!rot&&!tr&&gate===1)continue;
    let prev=-1;if(!drum)for(let j=0;j<128&&prev<0;j++)if(p[noteByte(i-9,j)]<128)prev=p[noteByte(i-9,j)];
    for(let b=0;b<B;b++){
      const src=[];for(let j=0;j<ls;j++){const t=b*16+j;src.push(drum?getStep(p,i,t):[p[noteByte(i-9,t)],p[gateByte(i-9,t)]]);}
      for(let j=0;j<ls;j++){const t=b*16+j,from=((j-rot)%ls+ls)%ls,h=hash(i+1,t,seed);
        if(drum){let on=src[from];if(on&&dens<0&&h<-dens)on=0;if(!on&&dens>0&&h<dens*0.7)on=1;setStep(p,i,t,on);continue;}
        let [n,g]=src[from];if(n<128){prev=n;if(dens<0&&h<-dens)n|=128;}else if(dens>0&&prev>=0&&h<dens*0.7){n=prev;g=1;}
        if(n<128&&tr)n=snap(clamp(n+tr,0,127),opt.root|0,opt.scale);
        if(n<128&&gate!==1)g=g<64?clamp(Math.round((g+1)*gate)-1,0,63):g;
        p[noteByte(i-9,t)]=n;p[gateByte(i-9,t)]=g;}
    }}
  return p;
}
/* points: a list of {x, y, w}, x across the bar, y down the picture, w weight */
function pointsToSynth(p,k,pts,opt){
  const ls=lastStep(p),best=Array(ls).fill(null);for(const q of pts){const s=clamp(Math.floor(q.x*ls),0,ls-1);if(!best[s]||q.w>best[s].w)best[s]=q;}
  const keep=new Set(best.map((q,s)=>[q,s]).filter(x=>x[0]).sort((a,b)=>b[0].w-a[0].w||a[1]-b[1]).slice(0,opt.max||8).map(x=>x[1]));
  for(let b=0;b<bars(p);b++)for(let s=0;s<ls;s++){const o=noteByte(k,b*16+s);if(keep.has(s)){p[o]=snap(Math.round(opt.low+(1-best[s].y)*opt.span),opt.root|0,opt.scale);p[gateByte(k,b*16+s)]=2;}else p[o]|=128;}
}
function pointsToDrums(p,pts,opt){
  const ls=lastStep(p),cell=new Float32Array(9*16);for(const q of pts)cell[clamp(Math.floor(q.y*9),0,8)*16+clamp(Math.floor(q.x*ls),0,ls-1)]+=q.w;
  const top=[...cell].map((w,i)=>[w,i]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).slice(0,opt.max||16),on=new Set(top.map(x=>x[1]));
  for(let k=0;k<9;k++)for(let b=0;b<bars(p);b++)for(let s=0;s<ls;s++)setStep(p,k,b*16+s,on.has(k*16+s));
}

// ---------- print: a heard loop becomes card data ----------
/* touched = keys of the parameters something was moving. Everything else, motion lanes included, stays byte for byte. */
function printLoop(base,snaps,touched){
  const p=base.slice(),n=bars(p)*lastStep(p),seen=new Map(snaps.map(s=>[s.slot,s]));if(seen.size<n)return null;
  const report={lanes:[],averaged:[],dropped:0,used:0};
  for(const s of snaps){for(let k=0;k<9;k++)setStep(p,k,s.slot,(s.drums>>k)&1);for(let k=0;k<5;k++){p[noteByte(k,s.slot)]=s.notes[k];p[gateByte(k,s.slot)]=s.gates[k];}}
  if(touched.has('bpm')){setTempo(p,snaps.reduce((a,s)=>a+s.bpm,0)/snaps.length);}
  const series=j=>{const d=new Uint8Array(128);let last=snaps[0].vals[j];for(let t=0;t<128;t++){const s=seen.get(t);if(s)last=s.vals[j];d[t]=last;}return d;};
  const want=[];
  PARAMS.forEach((q,j)=>{if(!touched.has(q.key))return;
    const vals=snaps.map(s=>s.vals[j]),lo=Math.min(...vals),hi=Math.max(...vals),mean=Math.round(vals.reduce((a,v)=>a+v,0)/vals.length);
    if(lo===hi)p[q.off]=lo;else if(!q.op){p[q.off]=mean;report.averaged.push(q.label);}else want.push({q,j,mean,size:(hi-lo)/(q.max-q.min)});});
  const waking=new Set(want.map(w=>w.q.part)),keep=[];
  for(const l of lanes(base)){const q=byOp.get(l.op),st=l.part<0?1:base[statusByte(l.part)];
    if(q&&touched.has(q.key))continue;                                   // replaced below
    if(l.part>=0&&waking.has(l.part)&&st===0){report.dropped++;continue;}  // was silent; it must not wake up
    keep.push({op:l.op,data:q&&waking.has(l.part)&&st===2?series(PARAMS.indexOf(q)):base.slice(l.at,l.at+128)});}
  if(want.length||keep.length<lanes(base).length){
    want.sort((a,b)=>b.size-a.size);
    for(const w of want){if(keep.length<24){keep.push({op:w.q.op,data:series(w.j)});p[statusByte(w.q.part)]=1;report.lanes.push(w.q.label);}else{p[w.q.off]=w.mean;report.averaged.push(w.q.label);}}
    for(let m=0;m<24;m++){const o=MOTION(m),l=keep[m];if(l){p[o]=l.op>>8;p[o+1]=l.op&255;p.set(l.data,o+2);}else{p[o]=p[o+1]=255;p.fill(128,o+2,o+130);}}
  }
  report.used=keep.length;return {pattern:p,report};
}

return {HEAD,BLOCK,SIZE,NPAT,DRUM,SYNTH,FX,MOTION,DRUM_PARTS,DRUM_WAVES,SYNTH_WAVES,OSC,OSC_EDIT,FILTERS,FXN,FX_EDIT,CHAINS,BEATS,BEAT_LEN,DESTS,MODTYPES,ACC,SR,
  str,isEmx,label,block,tempo,setTempo,word,setWord,gateSteps,bars,beat,rollN,lastStep,getStep,setStep,noteByte,gateByte,initPattern,clamp,
  PARAMS,MOVES,SCALES,snap,lanes,statusByte,drumSound,createEngine,renderLoop,applyMoves,pointsToSynth,pointsToDrums,printLoop};
}
const api=core();
api.version="1.0";
/** the core as text, for a Worker or an AudioWorklet to evaluate */
api.source="("+core.toString()+")()";
if(typeof module!=="undefined"&&module.exports)module.exports=api;
else global.UnlimiterEMX1=api;
})(typeof window!=="undefined"?window:globalThis);
