/* Sonido sintetizado con WebAudio (sin archivos): motor, radio, premios, choques. */
export const AudioFX=(()=>{let ctx=null,master=null,muted=false,eng=null,engG=null;
  function init(){if(ctx){if(ctx.state==='suspended')ctx.resume();return}
    try{ctx=new(window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=muted?0:.8;master.connect(ctx.destination);
      eng=ctx.createOscillator();eng.type='triangle';eng.frequency.value=70;engG=ctx.createGain();engG.gain.value=0;eng.connect(engG);engG.connect(master);eng.start()}catch(e){ctx=null}}
  function tone(f,d,type='sine',v=.14,when=0,to=null){if(!ctx)return;const t=ctx.currentTime+when;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.05)}
  function noise(d,v=.25){if(!ctx)return;const n=Math.floor(ctx.sampleRate*d),b=ctx.createBuffer(1,n,ctx.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);const s=ctx.createBufferSource();s.buffer=b;const g=ctx.createGain();g.gain.value=v;s.connect(g);g.connect(master);s.start()}
  return{init,
    premio(){tone(523,.12,'triangle',.16);tone(659,.12,'triangle',.16,.1);tone(784,.2,'triangle',.18,.2)},
    castigo(){tone(220,.22,'sawtooth',.12,0,140)},
    radio(){tone(1200,.08,'square',.07);tone(1500,.08,'square',.07,.12);tone(1200,.1,'square',.07,.3)},
    bocina(){tone(380,.25,'square',.08)},
    choque(){noise(.3,.3);tone(110,.25,'sawtooth',.14,0,50)},
    carga(){tone(600,.1,'sine',.08,0,900)},
    nivel(){[523,659,784,1047].forEach((f,i)=>tone(f,.18,'triangle',.17,i*.11))},
    mute(){muted=!muted;if(master)master.gain.value=muted?0:.8;return muted},
    engine(r,on){if(!ctx||!engG)return;const t=ctx.currentTime;engG.gain.setTargetAtTime(on?.012+.03*r:0,t,.08);eng.frequency.setTargetAtTime(60+r*230,t,.08)}}})();
