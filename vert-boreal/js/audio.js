// Sons fabriqués en direct (aucun fichier).
let A=null,out,noiseB,amb;export let muted=false;
export function unlock(){if(A){if(A.state=='suspended')A.resume();return}try{A=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  out=A.createGain();out.gain.value=muted?0:.8;out.connect(A.destination);noiseB=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const n=A.createBufferSource();n.buffer=noiseB;n.loop=true;const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=420;amb=A.createGain();amb.gain.value=.03;n.connect(f).connect(amb).connect(out);n.start();bird()}
export function mute(m){muted=m;if(out)out.gain.value=m?0:.8}
export function wind(s){if(amb)amb.gain.value=.012+s*.007}
function ns(f,q,t,g,type='bandpass',f2){if(!A)return;const n=A.createBufferSource(),b=A.createBiquadFilter(),a=A.createGain(),T=A.currentTime;n.buffer=noiseB;n.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,T);if(f2)b.frequency.exponentialRampToValueAtTime(f2,T+t);a.gain.setValueAtTime(g,T);a.gain.exponentialRampToValueAtTime(.0008,T+t);n.connect(b).connect(a).connect(out);n.start(T,Math.random());n.stop(T+t+.02)}
function tn(f,t,g,f2,type='sine',at=0){if(!A)return;const o=A.createOscillator(),a=A.createGain(),T=A.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,T);if(f2)o.frequency.exponentialRampToValueAtTime(f2,T+t);a.gain.setValueAtTime(.0001,T);a.gain.linearRampToValueAtTime(g,T+.004);a.gain.exponentialRampToValueAtTime(.0008,T+t);o.connect(a).connect(out);o.start(T);o.stop(T+t+.02)}
export const whoosh=p=>ns(300,1.2,.34,.12+.25*p,'bandpass',1500);
export function hit(type,p){const g=.25+.6*p;if(type=='putter'){tn(1150,.05,.30,700);ns(2200,2,.03,.2);return}
  if(type=='driver'||type=='wood'){tn(1900,.16,g*.45,1500,'triangle');tn(3100,.10,g*.22,2600);ns(3000,.8,.05,g);tn(190,.09,g*.8,80)}else{ns(2600,1.1,.045,g);tn(1300,.06,g*.35,600,'triangle');tn(150,.10,g*.7,60);ns(500,.8,.13,g*.35)}}
export const thud=(s,v)=>{const g=Math.min(.6,.06+v*.03);if(s=='sand')ns(900,.6,.16,g*1.4,'lowpass');else{tn(130,.09,g,55);ns(700,.7,.06,g*.5)}};
export const splash=()=>{ns(700,.5,.7,.55,'bandpass',260);ns(3000,.6,.35,.25)};
export const leaf=()=>ns(3800,.7,.24,.34);export const wood=()=>{tn(420,.09,.5,220,'triangle');ns(1300,2,.05,.4)};
export const pin=()=>{tn(1700,.4,.35,1650,'triangle');tn(2900,.25,.15)};
export const cup=()=>{for(let i=0;i<5;i++)tn(620-i*35,.07,.42/(1+i*.6),380,'triangle',i*.055+.02)};
export const tick=()=>tn(900,.03,.08,800);export const coin=()=>{tn(1050,.1,.16,1050,'square');tn(1580,.2,.16,1580,'square',.07)};
export function clap(k=1){if(!A)return;for(let i=0;i<70*k;i++)setTimeout(()=>ns(900+Math.random()*1300,1.4,.05,.05+.08*Math.random()),Math.random()*1500*k+i*9);if(k>1.2)for(let i=0;i<5;i++)setTimeout(()=>ns(700,.9,.9,.10,'bandpass',1100),i*140)}
function bird(){setTimeout(()=>{if(A&&!muted&&!document.hidden){const f=2600+Math.random()*2200,n=2+Math.random()*4|0,g=.012+Math.random()*.02,k=Math.random()<.5?1.35:.75;for(let i=0;i<n;i++)tn(f*(1+.05*Math.random()),.09,g,f*k,'sine',i*.14)}bird()},2500+Math.random()*7000)}
