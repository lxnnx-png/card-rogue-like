let context;
let mute = true;
let music;
let beat = 0;
let noiseBuffer;

function tone(freq, length, volume, type='triangle', finish=freq, delay=0) {
  if (!context || mute) return;
  const osc=context.createOscillator();
  const gain=context.createGain();
  const now=context.currentTime+delay;
  osc.type=type;
  osc.frequency.setValueAtTime(freq,now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20,finish),now+length);
  gain.gain.setValueAtTime(volume,now);
  gain.gain.exponentialRampToValueAtTime(.001,now+length);
  osc.connect(gain).connect(context.destination);
  osc.start(now);
  osc.stop(now+length);
}

function noise(length, volume, cutoff) {
  if (!context || mute) return;
  if (!noiseBuffer) {
    noiseBuffer=context.createBuffer(1,context.sampleRate,context.sampleRate);
    const samples=noiseBuffer.getChannelData(0);
    for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
  }
  const src=context.createBufferSource();
  const filter=context.createBiquadFilter();
  const gain=context.createGain();
  const now=context.currentTime;
  src.buffer=noiseBuffer;
  filter.type='lowpass';
  filter.frequency.setValueAtTime(cutoff,now);
  gain.gain.setValueAtTime(volume,now);
  gain.gain.exponentialRampToValueAtTime(.001,now+length);
  src.connect(filter).connect(gain).connect(context.destination);
  src.start(now);
  src.stop(now+length);
}

export function setAudio(enabled) {
  mute=!enabled;
  if (enabled) {
    const Audio=window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    context ||= new Audio();
    context.resume().catch(()=>{});
    if (!music) music=setInterval(()=>{
      const notes=[55,55,55,65.4,55,55,73.4,49];
      const note=notes[beat%notes.length];
      tone(note,.21,.024,'sawtooth',note*.99);
      if (beat%2===0) tone(98,.16,.07,'sine',34);
      if (beat%4===2) noise(.11,.022,3500);
      if (beat%2===1) tone(note*4,.12,.014,'triangle');
      beat++;
    },215);
  } else {
    clearInterval(music);
    music=null;
  }
  return enabled;
}

export function sound(type) {
  switch(type) {
    case 'hit': noise(.13,.21,2100);tone(145,.19,.23,'triangle',42);break;
    case 'heavy': noise(.22,.28,1600);tone(123,.28,.31,'triangle',30);break;
    case 'miss': noise(.15,.07,700);break;
    case 'hurt': noise(.23,.2,900);tone(110,.28,.13,'sawtooth',35);break;
    case 'roll': noise(.18,.07,1500);break;
    case 'block': tone(410,.18,.11,'square',210);noise(.14,.1,5100);break;
    case 'parry': tone(970,.29,.13,'triangle',470);tone(1440,.17,.07,'sine',950);break;
    case 'win': [261,329,392,523].forEach((x,i)=>tone(x,.29,.06,'triangle',x,i*.08));break;
    case 'pick': tone(670,.16,.08,'triangle',950);break;
    case 'lose': [180,146,110].forEach((x,i)=>tone(x,.45,.10,'sawtooth',x*.72,i*.16));break;
  }
}
