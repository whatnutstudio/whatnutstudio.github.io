// Déroulement du jeu : visée, élan, vol, pointage, modes et écrans.
import * as T from 'three';
import{Scene}from'./scene.js';import{Course,HOLES,clamp,mix,rng,smooth}from'./course.js';
import{Ball,CLUBS,LIE,speedFor,puttSpeed}from'./physics.js';import{Golfer,makeClub,swingU,IMPACT,DESIGNS}from'./golfer.js';import{PATT,BPATT,ENUM}from'./outfit.js';
import{Net}from'./net.js';import*as S from'./audio.js';import{P,save,SETS,BALLS,PUTTS,POLOS,CAPS,SKINS,HAIRS,COLS,BOTS,SHOES,GLOVES,BELTS,COST,today,look}from'./progress.js';
const $=i=>document.getElementById(i),{sin,cos,PI,hypot,atan2,abs,min,max,round}=Math,VG=1.09361,PI2=3.28084;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),hud=$('hud'),ui=$('ui');
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),nf=(x,d=0)=>x.toFixed(d).replace('.',',');
const COL=['#fbfbf8','#ffb52e','#54c8ff','#ff7ab8'];
const SN={tee:'Départ',fairway:'Allée',green:'Vert',fringe:'Collier',rough:'Herbe longue',deep:'Dans le foin',sand:'Trappe de sable',water:'Eau'};
const G={mode:'menu',st:'idle',c:null,hi:0,strokes:0,scores:[],aim:0,ci:0,spin:[0,0],pull:0,cad:3,others:{},speed:1};window.__g=G;
let sc,me,clubM={},ball,cam={p:V(),t:V(),gp:V(),gt:V(),k:4},pts,ring,cadLine;
// ================================================================ démarrage
async function boot(){
  const mem=navigator.deviceMemory||6,cpu=navigator.hardwareConcurrency||6;sc=new Scene($('c'),P.q?P.q-1:mem>=6&&cpu>=8||mem>=6&&/iPhone|Mac/.test(navigator.userAgent)?2:mem>=4?1:0);G.sc=sc;me=await Golfer.create(P.sex,look());sc.s.add(me.root);markers();S.mute(!!P.mute);
  ball=G.ball=new Ball(null);home();$('load').classList.add('off');setTimeout(()=>$('load').remove(),700);
  addEventListener('resize',()=>sc.fit());requestAnimationFrame(loop)}
function markers(){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(46*3),3));pts=new T.Points(g,new T.PointsMaterial({color:'#fff',size:5,sizeAttenuation:false,transparent:true,opacity:.85,depthTest:true}));pts.frustumCulled=false;sc.s.add(pts);
  ring=new T.Mesh(new T.RingGeometry(.82,1,40),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.95,depthTest:false,side:T.DoubleSide}));ring.rotation.x=-PI/2;ring.renderOrder=5;sc.s.add(ring);
  const l=new T.BufferGeometry();l.setAttribute('position',new T.BufferAttribute(new Float32Array(160*3),3));cadLine=new T.Points(l,new T.PointsMaterial({color:'#ffd23c',size:6,sizeAttenuation:false,depthTest:false,transparent:true}));cadLine.frustumCulled=false;cadLine.visible=false;sc.s.add(cadLine)}
function club(){return CLUBS[G.ci]}
function gear(){if(G.mode=='net')return{d:.03,f:.8,pf:.8,spin:1,roll:1};const b=BALLS[P.ball]||BALLS[0];return{d:SETS[P.set].d,f:SETS[P.set].f,pf:PUTTS[P.putt].f,spin:b.spin||1,roll:b.roll||1}}
const getClub=(t,z=P.dz)=>clubM[t+z]||=makeClub(t,DESIGNS[z]||DESIGNS[0]);
function useClub(){const c=club(),k=getClub(c.type);if(me.club!==k)me.setClub(k);
  me.pose(0);placeMe();$('cn').textContent=c.n;upd()}
// golfeur placé pour que la balle soit au bout du bâton
function placeG(g,x,y,z,dir){const b=g.ball();g.root.rotation.y=PI/2-dir;const s=sin(g.root.rotation.y),c=cos(g.root.rotation.y),wx=b.x*c+b.z*s,wz=-b.x*s+b.z*c;g.root.position.set(x-wx,0,z-wz);const fy=sc.meshH(x-wx,z-wz);g.root.position.y=y+clamp(fy-y,-.3,.3)*.7}
function placeMe(){sc.ball.visible=true;const p=ball.p;sc.gridTo(G.aim,p[0],p[2]);placeG(me,p[0],sc.meshH(p[0],p[2])+(teeing()?.03:0),p[2],G.aim);sc.focusShadow(me.root.position.x+sin(G.aim)*.2,me.root.position.y,me.root.position.z);
  const t=teeing();sc.tee.visible=t;sc.tee.position.set(p[0],sc.meshH(p[0],p[2])+.018,p[2]);sc.tee.rotation.set(0,0,0);sc.tee.scale.setScalar(1);sc.fxs.tv=null}
const teeing=()=>ball.surf=='tee'&&(club().type=='driver'||club().type=='wood');
const pinD=()=>hypot(G.c.px-ball.p[0],G.c.pz-ball.p[2]);
// ================================================================ préparation d'un coup
function loadHole(i,seed=1){G.hi=i;G.c=new Course(i,seed%5);ball=G.ball=new Ball(G.c);sc.build(G.c,sc.q<1?.5:1);
  const r=rng(seed*131+i*17+3);G.wind={a:r()*6.283,s:[0,1.2,2.4,3.6,5,6.5][r()*6|0]};setWind();sc.tee.material.color.set(['#f2ead2','#e8e8e6','#e2483a','#f0c22e','#3f8fd8','#e88ab0'][r()*6|0]);G.strokes=0;G.pen=0;drawMap()}
function setWind(){const w=G.wind;ball.wind=[sin(w.a)*w.s,-cos(w.a)*w.s];sc.U.uWind.value.set(ball.wind[0]||.01,ball.wind[1]);S.wind(w.s);$('wv').textContent=w.s?round(w.s*3.6)+' km/h':'Calme'}
function setup(){ // la balle est arrêtée, on prépare le prochain coup
  const p=ball.p,c=G.c,d=pinD();ball.surf=c.surface(p[0],p[2]);G.st='aim';G.view=false;G.pull=0;G.spin=[0,0];spinDot();cadLine.visible=false;sc.tp=[];
  G.putt=ball.surf=='green'||(ball.surf=='fringe'&&d<14);const eff=d+(c.py-p[1])*(d>30?.9:0);let i;
  if(G.putt)i=12;else{const L=LIE[ball.surf][0],mx=ball.surf=='tee'?0:ball.surf=='fairway'?1:ball.surf=='rough'?2:ball.surf=='deep'?6:5;const g=1+gear().d;i=11;for(let k=11;k>=mx;k--){i=k;if(CLUBS[k].carry*g*L>=eff*(d<60?1:.97)-2)break}}
  G.ci=i;const lie=LIE[ball.surf][0],reach=CLUBS[i].carry*lie*(1+gear().d);
  let ax=c.px,az=c.pz;if(d>reach*1.06){let b=1e9;const own=c.near(p[0],p[2])[2];for(const q of c.P){if(q[3]<own+30)continue;const e=abs(hypot(q[0]-p[0],-q[1]-p[2])-reach);if(e<b){b=e;ax=q[0];az=-q[1]}}}
  G.aim=atan2(ax-p[0],-(az-p[2]));G.range=[2,4,7,11,17,26,40].find(r=>r>=d*1.3+.4)||40;
  sc.tuftsAt(p[0],p[2]);sc.U.uGrid.value=G.putt?1:0;hud.classList.remove('busy');$('spin').style.visibility=G.putt?'hidden':'';$('cadB').hidden=!G.putt;$('cadB').textContent=`Conseil du caddie (${G.cad})`;$('cadB').disabled=!G.cad;$('viewB').hidden=G.putt;$('viewB').classList.remove('on');$('viewB').textContent='Voir la cible';$('dropB').hidden=!(ball.surf=='deep');
  useClub();info();camAim();if(G.mode=='net')net.send({t:'pos',p:[...p],r:1,dir:G.aim,cl:club().type})}
function info(){const c=G.c,d=pinD();$('hn').textContent=G.mode=='day'?'Défi du jour':'Trou '+(G.hi+1)+' · Par '+c.H.par;$('hi').textContent=G.mode=='day'?`Balle ${G.day.k+1} de 3`:c.H.n;
  const tot=G.scores.reduce((a,s,i)=>a+(s?s-HOLES[G.list[i]].par:0),0);$('hs').textContent=G.mode=='day'?'Total : '+nf(G.day.sum*PI2,1)+' pi':`Coup ${G.strokes+1} · ${rel(tot)}`;
  $('pd').textContent=d<30?nf(d*PI2)+' pi':round(d*VG)+' vg';const e=(c.py-ball.p[1]);$('pe').textContent=abs(e)<.04?'à plat':d<30?(e>0?'monte ':'descend ')+round(abs(e)*100)+' cm':(e>0?'monte ':'descend ')+nf(abs(e))+' m';
  $('lie').textContent=SN[ball.surf]||''}
const rel=x=>x==0?'Égal':x>0?'+'+x:'−'+-x;
function power(p){return max(.04,p)} 
function carryAt(p){const c=club();return power(p)*c.carry*(1+gear().d)*LIE[ball.surf][0]}
function upd(){ // aperçu de trajectoire et distances affichées
  if(!G.c||G.st!='aim')return;const c=club(),L=LIE[ball.surf],p=ball.p;
  if(c.type=='putter'){$('cd').textContent=`jusqu'à ${round(G.range*PI2)} pi`;const a=pts.geometry.attributes.position,D=min(G.range,pinD()*1.15+.3);for(let i=0;i<46;i++){const t=D*(i+1)/46,x=p[0]+sin(G.aim)*t,z=p[2]-cos(G.aim)*t;a.setXYZ(i,x,sc.meshH(x,z)+.012,z)}a.needsUpdate=true;pts.visible=true;pts.material.size=3;ring.visible=false;return}
  const mx=carryAt(1),d=pinD();G.tgP=clamp((d+(G.c.py-p[1])*.9-(d>25?d*.035:d*.12))/mx,.03,1);$('cd').textContent=round(mx*VG)+' vg de vol';
  const q=min(1,max(.05,d>mx?1:G.tgP));const b=new Ball(null);b.p=[p[0],500,p[2]];const k=launch(q,0);b.hit(k.v,k.la,G.aim,k.rpm,k.side);const path=[],off=500-p[1];
  for(let i=0;i<1000;i++){b.step(1/50);const y=b.p[1]-off;path.push([b.p[0],y,b.p[2]]);if(b.v[1]<0&&y<=G.c.height(b.p[0],b.p[2]))break}
  const a=pts.geometry.attributes.position,n=path.length;for(let i=0;i<46;i++){const e=path[min(n-1,(i+1)/46*n|0)];a.setXYZ(i,e[0],e[1],e[2])}a.needsUpdate=true;pts.visible=true;pts.material.size=3.5;const e=path[n-1];G.tgt=e;ring.visible=true;ring.position.set(e[0],sc.meshH(e[0],e[2])+.15,e[2]);ring.scale.setScalar(clamp(hypot(e[0]-p[0],e[2]-p[2])*.022,.35,3.6));mapDot()}
// angle du pouce (degrés, + = vers la droite) → draw ou fade. Jusqu'à 12°, c'est un effet contrôlé : la balle part
// un peu de l'autre côté et revient. Au-delà, l'excédent devient un vrai crochet ou un slice.
const CTRL=12,shape=(a,f=1)=>{const s=Math.sign(a),m=abs(a),c=min(m,CTRL),x=max(0,m-CTRL);return{side:s*(c*1.70+x*.80*f),dir:s*(-c*.33+x*.62*f)}};
const shName=a=>{const m=abs(a),d=a<0;return m<1.5?'Tout droit':m<=5?(d?'Léger draw':'Léger fade'):m<=CTRL?(d?'Draw':'Fade'):(d?'Crochet !':'Slice !')};
function launch(p,err){const c=club(),g=gear(),L=LIE[ball.surf],s=G.spin,over=max(0,p-1);
  let la=c.la-s[1]*-3.2,rpm=c.rpm*L[1]*g.spin*(1-s[1]*.45)*(p<.6?.75+.42*p:1);if(ball.surf=='sand')la+=3;la=max(6,la);
  const f=g.f*(1+over*9)*(1+L[2]*.6);return{v:speedFor(c,max(2,min(1.05,p)*c.carry*(1+g.d)*L[0]),la,rpm),la,rpm,side:s[0]*13+shape(err,f).side,dir:shape(err,f).dir*PI/180}}
// ================================================================ élan au doigt
const inp={},tr={p:[],on:false,done:0,ang:0};
const TC=$('trace'),tx=TC.getContext('2d');function traceFit(){const d=min(2,devicePixelRatio||1);TC.width=innerWidth*d;TC.height=innerHeight*d;tx.setTransform(d,0,0,d,0,0)}traceFit();addEventListener('resize',traceFit);
const lowest=()=>{let k=0;const e=tr.fi??tr.p.length;for(let i=0;i<min(e+1,tr.p.length);i++)if(tr.p[i][1]>=tr.p[k][1])k=i;return k};
function drawTrace(){if(!tr.on&&!tr.shown)return;tx.clearRect(0,0,innerWidth,innerHeight);tr.shown=false;if(!tr.on||tr.p.length<2)return;
  const age=tr.done?(performance.now()-tr.done)/1000:0,A=tr.done?clamp(1.7-age):1;if(A<=0){tr.on=false;return}tr.shown=true;const pt=club().type=='putter'&&G.st!='fly'||G.shot&&tr.done&&G.shot.club.type=='putter',k=lowest(),L=tr.p[k],end=tr.p[tr.p.length-1],H=min(330,L[1]-60),rad=PI/180;
  tx.save();tx.globalAlpha=A;tx.lineCap=tx.lineJoin='round';
  // couloirs : draw à gauche, fade à droite, axe droit au centre
  if(!pt){const fan=(a,b,c)=>{tx.fillStyle=c;tx.beginPath();tx.moveTo(L[0],L[1]);for(let i=0;i<=6;i++){const t=(a+(b-a)*i/6)*rad;tx.lineTo(L[0]+sin(t)*H,L[1]-cos(t)*H)}tx.fill()};fan(-CTRL,-1.5,'#4db4ff30');fan(1.5,CTRL,'#ffb03a30');
    tx.font='800 17px "Barlow Condensed",sans-serif';tx.textAlign='center';for(const[a,n,c]of[[-CTRL*.62,'DRAW','#9ad6ff'],[CTRL*.62,'FADE','#ffd08a']]){tx.fillStyle=c;tx.save();tx.translate(L[0]+sin(a*rad)*(H+12),L[1]-cos(a*rad)*(H+12));tx.rotate(a*rad);tx.fillText(n,a<0?-6:6,0);tx.restore()}}
  tx.setLineDash([7,8]);tx.strokeStyle='#ffffffb0';tx.lineWidth=2;tx.beginPath();tx.moveTo(L[0],L[1]);tx.lineTo(L[0],L[1]-H);tx.stroke();tx.setLineDash([]);
  const path=(a,b)=>{tx.beginPath();for(let i=a;i<=b;i++){const p=tr.p[i],q=tr.p[Math.max(a,i-1)];i==a?tx.moveTo(p[0],p[1]):tx.quadraticCurveTo(q[0],q[1],(p[0]+q[0])/2,(p[1]+q[1])/2)}const e=tr.p[b];tx.lineTo(e[0],e[1])};
  // descente (montée de l'élan), puis poussée
  path(0,k);tx.strokeStyle='#f5f4ec70';tx.lineWidth=5;tx.stroke();
  const dy=L[1]-end[1];if(k<tr.p.length-1&&dy>8){const live=atan2(end[0]-L[0],dy)*180/PI,a=tr.done?tr.ang:live,m=abs(a),col=pt?(m<2.6?'#7dffb0':'#ffd23c'):m<1.5?'#7dffb0':m>CTRL?'#ff5a45':a<0?'#4db4ff':'#ffb03a';
    path(k,tr.p.length-1);tx.strokeStyle=col+'55';tx.lineWidth=22;tx.stroke();path(k,tr.p.length-1);tx.strokeStyle=col;tx.lineWidth=8;tx.stroke();path(k,tr.p.length-1);tx.strokeStyle='#fff';tx.lineWidth=2.5;tx.stroke();
    tx.fillStyle='#fff';tx.beginPath();tx.arc(end[0],end[1],8,0,7);tx.fill()}
  tx.fillStyle='#fff';tx.beginPath();tx.arc(L[0],L[1],5,0,7);tx.fill();tx.restore()}
const trAdd=e=>{for(const q of(e.getCoalescedEvents?.()||[e]).concat(e)){const l=tr.p[tr.p.length-1];if(!l||hypot(q.clientX-l[0],q.clientY-l[1])>1.5)tr.p.push([q.clientX,q.clientY])}if(tr.p.length>420)tr.p.splice(1,1)};
function down(e){S.unlock();if(e.target.closest&&e.target.closest('button,#map,.scr'))return;if(G.st=='fly'){G.speed=3.5;return}if(G.st!='aim'||inp.id!=null)return;
  const H=innerHeight;inp.id=e.pointerId;inp.x=inp.x0=e.clientX;inp.y=inp.y0=e.clientY;inp.m=e.clientY>H*.60&&!G.view?'swing':'aim';inp.h=[[e.clientX,e.clientY,e.timeStamp]];inp.full=min(H*.27,230,H-e.clientY-14);if(inp.full<110&&inp.m=='swing'){inp.y0=min(e.clientY,H-124);inp.full=110}
  if(inp.m=='swing'){G.pull=0;meter(true);Object.assign(tr,{p:[[e.clientX,e.clientY]],on:true,done:0,ang:0,id:e.pointerId,fi:undefined})}}
function move(e){if(tr.on&&e.pointerId===tr.id&&(!tr.done||performance.now()-tr.done<260))trAdd(e);if(e.pointerId!==inp.id)return;const x=e.clientX,y=e.clientY,t=e.timeStamp;
  if(inp.m=='aim'){const k=G.putt?.10:G.view?.35:.42;G.aim+=(x-inp.x)/innerWidth*k*(innerWidth>innerHeight?1.6:1);inp.x=x;G.dirty=true;return}
  inp.h.push([x,y,t]);if(inp.h.length>40)inp.h.shift();const pull=clamp((y-inp.y0)/inp.full,0,1.12);
  // départ du mouvement rapide vers le haut ?
  const h=inp.h;let j=h.length-1;if(j>0)j--;while(j>0&&t-h[j-1][2]<95)j--;const o=h[j],vy=(o[1]-y)/max(1,t-o[2]);
  if(vy>.55&&G.pull>.03&&o[1]-y>16){ // on part du point le plus bas récent
    let k=h.length-1,lo=o;for(;k>0&&t-h[k][2]<160;k--)if(h[k][1]>=lo[1])lo=h[k];
    if(!inp.fire){inp.fire=lo;inp.pow=clamp((lo[1]-inp.y0)/inp.full,.03,1.12)}}
  if(inp.fire){const f=inp.fire,dy=f[1]-y;if(dy>max(46,inp.pow*inp.full*.75)){shoot(inp.pow,atan2(x-f[0],dy)*180/PI);return}if(vy<.05&&t-f[2]>420)inp.fire=null;return}
  G.pull=pull;meter(true)}
function up(e){if(e.pointerId===tr.id)tr.id=null;if(e.pointerId!==inp.id)return;
  if(inp.m=='swing'&&!inp.fire&&G.st=='aim'){let lo=inp.h[0];for(const q of inp.h)if(q[1]>=lo[1])lo=q;const dy=lo[1]-e.clientY,pw=clamp((lo[1]-inp.y0)/inp.full,0,1.12);if(pw>.03&&dy>max(34,pw*inp.full*.5)&&dy/max(1,e.timeStamp-lo[2])>.28){inp.fire=lo;inp.pow=pw}}if(inp.fire&&inp.fire[1]-e.clientY>26){const f=inp.fire;shoot(inp.pow,atan2(e.clientX-f[0],f[1]-e.clientY)*180/PI);return}inp.id=null;inp.fire=null;if(inp.m=='swing'&&G.st=='aim'){G.pull=0;meter(false);tr.on=false;tr.shown=true}}
addEventListener('pointerdown',down);addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',e=>{if(e.pointerId===inp.id){inp.id=null;inp.fire=null;tr.on=false;tr.shown=true;if(G.st=='aim'){G.pull=0;meter(false)}}});
document.addEventListener('contextmenu',e=>e.preventDefault());
function meter(on){const m=$('meter');m.classList.toggle('on',on);hud.classList.toggle('pull',on);if(!on)return;const p=G.pull,k=100/1.12;m.querySelector('.fill').style.cssText=`height:${p*k}%;background:${p>1.005?'var(--red)':p>.92?'var(--gold)':'var(--leaf)'}`;m.querySelector('.hun').style.top=k+'%';const pt=club().type=='putter';const tg=m.querySelector('.tg');tg.style.top=(pt?clamp((pinD()+.25)/G.range):G.tgP)*k+'%';
  const b=m.querySelector('b');b.style.top=p*k+'%';b.textContent=p<.02?'':pt?nf(p*G.range*PI2)+' pi':round(carryAt(min(p,1.05))*VG)+' vg'}
function shoot(p,ang){inp.id=null;inp.fire=null;meter(false);const c=club(),pu=c.type=='putter',dead=pu?2.6:1.5,e=abs(ang)<dead?0:pu?ang-Math.sign(ang)*dead:ang;G.shot={p,err:clamp(e,-26,26),club:c};G.st='swing';G.sw=0;G.top=clamp(c.type=='putter'?.25+p*.75:.30+p*.70,0,1);G.top0=clamp(p,0,1);G.top=c.type=='putter'?G.top0:G.top0;hud.classList.add('busy');pts.visible=ring.visible=false;cadLine.visible=false;S.whoosh(c.type=='putter'?0:p);
  if(pu){if(!e)flash('Parfait !',null,700)}else flash(e?shName(e):'Parfait !',e?`${round(abs(e))}° vers la ${e<0?'gauche':'droite'}`:'Tout droit',1100);tr.fi=tr.p.length;if(!tr.done)tr.done=performance.now();tr.ang=e;if(net&&G.mode=='net')net.send({t:'sw',p:[...ball.p],dir:G.aim,cl:c.type,top:G.top})}
function strike(){const s=G.shot,c=s.club,g=gear();const onTee=teeing();G.strokes++;G.from=[...ball.p];G.fromS=ball.surf;S.hit(c.type,s.p);ball.ev=[];ball.lip=0;ball.pinned=0;ball.wind=[sin(G.wind.a)*G.wind.s,-cos(G.wind.a)*G.wind.s];
  if(c.type=='putter')ball.putt(puttSpeed(min(1.1,s.p)*G.range),G.aim+s.err*.10*g.pf*PI/180);
  else{const k=launch(s.p,s.err);ball.hit(k.v,k.la,G.aim+k.dir,k.rpm,k.side);const f=[sin(G.aim),-cos(G.aim)];const pw=.45+.55*min(1,s.p);if(ball.surf=='sand')sc.fx('sand',ball.p,f,pw);else if(c.type!='driver')sc.fx(ball.surf=='rough'||ball.surf=='deep'?'rough':'divot',ball.p,f,ball.surf=='tee'?pw*.6:pw);else sc.fx('land',ball.p,f,.35)}
  if(onTee)sc.fxs.tee([sin(G.aim),-cos(G.aim)],.5+.5*min(1,s.p));
  G.st='fly';G.flyT=0;G.acc=0;G.speed=1;sc.tp=[];G.big=c.type!='putter'&&s.p*c.carry>45}
// ================================================================ boucle
let last=0,ft=[],netT=0;
function loop(now){requestAnimationFrame(loop);let dt=min(.05,(now-last)/1000||.016);const raw=now-last;last=now;
  if(document.visibilityState=='visible'&&raw<200){ft.push(raw);if(ft.length>=90){const a=ft.reduce((x,y)=>x+y)/ft.length;ft=[];if(!P.q)sc.adapt(a)}}
  step(dt);sc.frame(dt);drawTrace()}
function step(dt){const br=sin(sc.t*1.7)*.6;
  if(G.st=='menu'){menuAnim(dt);return}
  if(!G.c)return;
  if(G.st=='aim'){if(G.dirty){G.dirty=false;cadLine.visible=false;placeMe();upd()}
    G.ps=mix(G.ps||0,inp.m=='swing'&&inp.id!=null?min(1,G.pull):0,1-Math.exp(-dt*16));const w=G.ps<.01?sin(sc.t*2.3)*.012*(sin(sc.t*.45)>.3?1:0):0;me.pose(max(0,G.ps*(club().type=='putter'?1:.98)+w),1,br);if(club().type=='putter')me.pose(min(1,1),max(.001,G.ps),br);camAim()}
  if(G.st=='swing'){const o=G.sw;G.sw+=dt;const pt=club().type=='putter',im=pt?.34:IMPACT;me.pose(swingU(G.sw,pt),max(.02,G.top),0);if(o<im&&G.sw>=im)strike()}
  if(G.st=='fly'||G.st=='after'){G.sw+=dt;const pt=G.shot&&G.shot.club.type=='putter';me.pose(swingU(G.sw,pt),max(.02,G.top||1),br)}
  if(G.st=='fly')fly(dt);
  const p=ball.p,ty=G.st=='aim'||G.st=='swing'?(teeing()?.042:0):0;sc.setBall([p[0],p[1]+ty,p[2]],0,G.st=='fly'?[ball.v[0]*dt*30,0,ball.v[2]*dt*30]:null);
  others(dt);camStep(dt)}
const vd=()=>{const l=max(1,hypot(ball.v[0],ball.v[2]));return[ball.v[0]/l,ball.v[2]/l]};
function fly(dt){G.flyT+=dt;const roll=ball.mode=='roll',h=1/240;G.acc+=dt*G.speed*(G.big&&!roll?1.22:1)*(roll&&!G.putt?1.15:1);let n=0;const g=gear();
  while(G.acc>h&&n++<300){G.acc-=h;ball.step(h);if(g.roll!=1&&ball.mode=='roll'&&ball.surf=='fairway'){const k=1+(.115*9.8*(1-g.roll))*h/max(.4,hypot(ball.v[0],ball.v[2]));ball.v[0]*=k;ball.v[2]*=k}if(ball.mode!='air'&&ball.mode!='roll')break}
  if(G.shot.club.type!='putter')sc.trailAdd(ball.p);
  for(const e of ball.ev){if(e=='splash'){S.splash();sc.fx('splash',ball.p,vd(),1)}else if(e=='cup')S.cup();else if(e=='pin')S.pin();else if(e=='wood')S.wood();else if(e=='leaf'){S.leaf();sc.fx('leaf',ball.p)}else if(e=='lip')S.pin();else if(e[0]=='land'){S.thud(e[1],e[2]);if(e[2]>3)sc.fx(e[1]=='sand'?'sand':'land',ball.p,vd(),min(1,e[2]/22)*(e[1]=='sand'?.75:1))}}ball.ev=[];
  if(net&&G.mode=='net'&&(netT+=dt)>.09){netT=0;net.send({t:'pos',p:ball.p.map(x=>+x.toFixed(2))})}
  if(G.flyT>45)ball.mode='rest';
  if(ball.mode!='air'&&ball.mode!='roll')done()}
function done(){G.st='after';const m=ball.mode,c=G.c,p=ball.p,dist=hypot(p[0]-G.from[0],p[2]-G.from[2]);sc.U.uGrid.value=0;
  if(G.mode=='day'){dayDone(m);return}
  if(m=='holed'){holeEnd();return}
  if(m=='water'||m=='ob'){G.strokes++;flash(m=='water'?"À l'eau !":'Hors limites','Un coup de pénalité',1700);wait(1700,()=>{drop();limit()});return}
  const vg=round(dist*VG);if(G.big&&G.fromS=='tee'&&c.H.par>3&&ball.surf!='deep'&&vg>P.longest){P.longest=vg;save()}
  const s=c.surface(p[0],p[2]);ball.surf=s;const d=pinD();flash(s=='green'&&!G.putt?(d<1.5?'Collée au drapeau !':'Sur le vert !'):s=='fairway'&&G.big?"Dans l'allée !":G.putt?(d<.6?'Tout près…':''):SN[s],G.putt?`Reste ${nf(d*PI2,1)} pi`:`${vg} vg · reste ${d<30?nf(d*PI2)+' pi':round(d*VG)+' vg'}`,1500);if(s=='green'&&!G.putt&&d<3)S.clap(.6);
  wait(G.putt?900:1500,limit)}
function limit(){if(G.strokes>=G.c.H.par+5){flash('On ramasse la balle','Maximum atteint',1500);wait(1500,()=>holeEnd(true));return}setup()}
function drop(){const c=G.c,a=ball.land||[G.from[0],G.from[2]],f=G.from;let x=a[0],z=a[1];const dx=f[0]-x,dz=f[2]-z,l=hypot(dx,dz)||1;for(let k=0;k<l;k+=1){const s=c.surface(x,z);if(s!='water'&&s!='ob'&&s!='sand'&&c.waterS(x,z)[0]>2.2&&!nearTree(x,z,2))break;x+=dx/l;z+=dz/l}ball.place(x,z)}
function nearTree(x,z,r){for(const t of G.c.trees)if(t.near&&hypot(t.x-x,t.z-z)<r)return t;return null}
function unplayable(){ // sort du bois, au bord de l'allée, pas plus près du trou
  const c=G.c,p=ball.p,d=pinD();let b=1e9,q=null;for(let a=0;a<6.28;a+=.13)for(let r=2;r<80;r+=2){const x=p[0]+cos(a)*r,z=p[2]+sin(a)*r;if(r>=b)break;const s=c.surface(x,z);if((s=='fairway'||s=='rough')&&hypot(c.px-x,c.pz-z)>=d-1&&!nearTree(x,z,5)){b=r;q=[x,z]}}
  if(!q)q=[G.c.P[0][0],0];G.strokes++;ball.place(q[0],q[1]);flash('Balle dégagée','Un coup de pénalité',1200);if(G.strokes>=c.H.par+5)limit();else setup()}
let waits=[];function wait(ms,f){const g=G.run;const t=setTimeout(()=>{if(G.run===g)f()},ms);waits.push(t)}
let fT;function flash(a,b,ms=1300){const m=$('msg');m.textContent=a||'';if(b){const s=document.createElement('small');s.textContent=b;m.append(s)}m.classList.add('on');clearTimeout(fT);fT=setTimeout(()=>m.classList.remove('on'),ms)}
// ================================================================ caméras
function camAim(){const p=ball.p,s=sin(G.aim),c=cos(G.aim),wide=sc.cam.aspect>1,h=sc.meshH(p[0],p[2]);
  if(G.view&&G.tgt){const t=G.tgt,D=clamp(pinD()*.16,14,34);cam.gp.set(t[0]-s*D,max(sc.meshH(t[0]-s*D,t[2]+c*D)+D*.5,t[1]+D*.62),t[2]+c*D);cam.gt.set(t[0]+s*4,t[1],t[2]-c*4);cam.k=3.2;return}
  const B=G.putt?3.9:wide?4.6:5.3,L=G.putt?.22:-.42,Hh=G.putt?1.55:1.72+clamp((h-G.c.py)*.13,0,2.4);const x=p[0]-s*B+c*L,z=p[2]+c*B+s*L;cam.gp.set(x,max(h+Hh,sc.meshH(x,z)+.9),z);
  const far=G.putt?min(9,pinD()+1):30,tx=p[0]+s*far+c*L,tz=p[2]-c*far+s*L;const up=G.putt?-.05:wide?.4:-1.2;cam.gt.set(tx,mix(h,G.putt?sc.meshH(tx,tz):h+clamp((G.c.height(p[0]+s*90,p[2]-c*90)-h)*.33,-7,7),G.putt?.6:1)+up,tz);cam.k=G.swi?4:5.5}
// respiration de la caméra, inclinaison dans les courbes, champ qui s'ouvre avec la vitesse
const lf={f:0,r:0};function life(dt){const t=sc.t,fl=G.st=='fly'&&ball.mode=='air',v=ball.v,sp=fl?hypot(...v):0,a=(fl?.05:.013)*(G.putt?.45:1),k=1-Math.exp(-dt*2.2);sc.cam.position.x+=(sin(t*.63)+.5*sin(t*1.37+1))*a;sc.cam.position.y+=(sin(t*.81+2)+.4*sin(t*1.9))*a*.7;sc.cam.position.z+=(sin(t*.55+4)+.5*sin(t*1.21))*a;
  const cd=G.cd??G.aim,cv=fl&&G.flyT>.8?clamp((v[0]*cos(cd)+v[2]*sin(cd))*.012,-.05,.05):0;lf.r+=(cv-lf.r)*k;lf.f+=((fl&&G.big?min(9,sp*.13):0)-(G.st=='swing'&&!G.putt?1.6:0)-lf.f)*k;const f=sc.fov+lf.f;if(abs(f-sc.cam.fov)>.01){sc.cam.fov=f;sc.cam.updateProjectionMatrix()}sc.cam.lookAt(cam.t);sc.cam.rotateZ(-lf.r)
  sc.tf=G.st=='fly'?1:max(0,(sc.tf??1)-dt*.8)}
function camStep(dt){const p=ball.p;
  if(G.st=='fly'||G.st=='after'&&!G.end){const v=ball.v,sp=hypot(v[0],v[2]);if(sp>.6){const hd=atan2(v[0],-v[2]);let dq=hd-G.aim;while(dq>PI)dq-=2*PI;while(dq<-PI)dq+=2*PI;const a=G.big&&ball.mode=='air'?G.aim+dq*.30:hd;let d=a-(G.cd??G.aim);while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;G.cd=(G.cd??G.aim)+d*(1-Math.exp(-dt*2.5))}
    const a=G.cd??G.aim;if(G.putt){const m=clamp(G.flyT*.6);cam.gp.set(mix(cam.gp.x,p[0]-sin(G.aim)*2.4,m*.06),sc.meshH(cam.p.x,cam.p.z)+1.35,mix(cam.gp.z,p[2]+cos(G.aim)*2.4,m*.06));cam.gt.lerp(V(mix(p[0],G.c.px,.35),p[1]+.1,mix(p[2],G.c.pz,.35)),.12);cam.k=4}
    else if(G.flyT<(G.big?.75:.35)){cam.gt.lerp(V(...p),.25);cam.k=9}
    else{const al=max(0,p[1]-G.c.height(p[0],p[2])),near=G.big?1:.62,B=(8+al*.42)*near,x=p[0]-sin(a)*B,z=p[2]+cos(a)*B;cam.gp.set(x,max(sc.meshH(x,z)+1.7,p[1]+2.2*near+al*.10),z);cam.gt.set(p[0]+sin(a)*5,p[1]+(al>3?-1:.1),p[2]-cos(a)*5);cam.k=ball.mode=='air'?3.4:2.4}}
  else G.cd=null;
  const k=1-Math.exp(-dt*cam.k);cam.p.lerp(cam.gp,k);cam.t.lerp(cam.gt,1-Math.exp(-dt*(cam.k+2.5)));const y=sc.meshH(cam.p.x,cam.p.z)+.45;if(cam.p.y<y)cam.p.y=y;sc.cam.position.copy(cam.p);life(dt);
  const h=atan2(cam.t.x-cam.p.x,-(cam.t.z-cam.p.z));$('wa').style.transform=`rotate(${(G.wind.a-h)*180/PI}deg)`}
const snap=()=>{cam.p.copy(cam.gp);cam.t.copy(cam.gt)};
// ================================================================ carte et caddie
let mapImg,mapT;function drawMap(){const c=G.c,m=$('map'),x=m.getContext('2d'),W=90,H=170,zt=min(12,6),zb=c.gz-30,xs=c.P.map(p=>p[0]),mx=(min(...xs)+max(...xs))/2,s=min(H/(zt-zb),W/(max(...xs)-min(...xs)+56));mapT=[mx,(zt+zb)/2,s];const im=x.createImageData(W,H),CO={tee:[120,190,90],fairway:[92,160,66],green:[165,222,120],fringe:[80,140,58],rough:[52,100,46],deep:[34,72,40],sand:[232,212,160],water:[58,120,160],ob:[26,54,32]};
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const q=CO[c.surface(mx+(i-W/2)/s,mapT[1]+(j-H/2)/s)],k=(j*W+i)*4;im.data[k]=q[0];im.data[k+1]=q[1];im.data[k+2]=q[2];im.data[k+3]=255}mapImg=im}
function mapDot(){const x=$('map').getContext('2d'),f=(a,b)=>[45+(a-mapT[0])*mapT[2],85+(b-mapT[1])*mapT[2]];x.putImageData(mapImg,0,0);const a=f(ball.p[0],ball.p[2]),c=f(G.c.px,G.c.pz);if(G.tgt&&!G.putt){const b=f(G.tgt[0],G.tgt[2]);x.strokeStyle='#fff';x.lineWidth=1.5;x.setLineDash([4,3]);x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke();x.setLineDash([]);x.beginPath();x.arc(...b,4,0,7);x.stroke()}
  x.fillStyle='#d93a2b';x.beginPath();x.moveTo(c[0],c[1]);x.lineTo(c[0],c[1]-11);x.lineTo(c[0]+8,c[1]-8);x.lineTo(c[0],c[1]-5);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(...a,3.2,0,7);x.fill()}
function readPutt(){ // cherche la ligne et la force qui rentrent la balle
  const c=G.c,p=ball.p,d=pinD(),base=atan2(c.px-p[0],-(c.pz-p[2]));let a=base,s=d+.35,best=null;
  const sim=(a,s,rec)=>{const b=new Ball(c);b.p=[...p];b.surf='green';b.putt(puttSpeed(s),a);let m=9,sg=0,mt=0,n=0;const path=[];while(b.mode=='roll'&&n++<2400){b.step(1/120);const dx=b.p[0]-c.px,dz=b.p[2]-c.pz,q=hypot(dx,dz);if(q<m){m=q;sg=dx*cos(base)+dz*sin(base);mt=hypot(b.v[0],b.v[2])}if(rec&&n%4==0)path.push([...b.p])}return{ok:b.mode=='holed',m,sg,mt,path,end:hypot(b.p[0]-p[0],b.p[2]-p[2])}};
  for(let i=0;i<34;i++){const r=sim(a,s);if(r.ok&&(!best||r.mt<best.mt)){best={a,s,mt:r.mt};if(r.mt<1)break}a-=r.sg/d*.8;if(r.end<d+.2)s+=(d+.35-r.end)*.6;else if(r.mt>1.1)s-=.12*d*.5}
  if(!best)best={a,s};return{...best,path:sim(best.a,best.s,1).path}}
function caddie(){if(G.st!='aim'||!G.putt||!G.cad)return;G.cad--;const r=readPutt();G.aim=r.a;placeMe();upd();const a=cadLine.geometry.attributes.position;for(let i=0;i<160;i++){const q=r.path[min(r.path.length-1,i*r.path.length/160|0)]||ball.p;a.setXYZ(i,q[0],sc.meshH(q[0],q[2])+.02,q[2])}a.needsUpdate=true;cadLine.visible=true;flash('Vise ici',`Frappe comme pour ${nf(r.s*PI2)} pieds`,3200);$('cadB').textContent=`Conseil du caddie (${G.cad})`;$('cadB').disabled=!G.cad;S.tick()}
// ================================================================ pointage
const NAME=(s,p)=>s==1?"Trou d'un coup !":({'-3':'Albatros !','-2':'Eagle !','-1':'Birdie !',0:'Par','1':'Bogey','2':'Double bogey'}[s-p]||'+'+(s-p));
function holeEnd(pick){const c=G.c,par=c.H.par,s=G.strokes,d=s-par;G.scores[G.k]=s;G.end=true;let win=0;
  if(!pick){win=s==1?300:d<=-2?90:d==-1?35:d==0?12:4;if(d<0)S.clap(s==1?2.2:1.3);else if(!d)S.clap(.6);flash(NAME(s,par),`${s} coup${s>1?'s':''}`,2400);if(s==1)P.aces++;if(d==-1)P.birdies++;if(d<=-2)P.eagles++;const b=P.holes[G.hi];if(!b||s<b)P.holes[G.hi]=s}
  if(G.mode=='net')win=round(win*1.5);P.coins+=win;G.win=(G.win||0)+win;save();
  cam.gp.set(c.px+3.4,c.py+1.9,c.pz+4.6);cam.gt.set(c.px,c.py+.7,c.pz);cam.k=2;
  if(G.mode=='net'){net.send({t:'score',h:G.k,s});G.tab[net.id][G.k]=s;wait(2300,netWait);checkNext();return}
  wait(2300,()=>card(win))}
function table(rows){const L=G.list;return`<table><thead><tr><th>Trou</th>${L.map(i=>`<th>${i+1}</th>`).join('')}<th>Tot.</th></tr></thead><tbody><tr><td>Par</td>${L.map(i=>`<td>${HOLES[i].par}</td>`).join('')}<td>${L.reduce((a,i)=>a+HOLES[i].par,0)}</td></tr>${rows.map(r=>`<tr><td>${esc(r.n)}</td>${L.map((i,k)=>{const s=r.s[k];if(!s)return'<td></td>';const d=s-HOLES[i].par;return`<td><i class="${d<-1?'ea':d<0?'bi':d>0?'bo':''}">${s}</i></td>`}).join('')}<td>${r.s.reduce((a,b)=>a+(b||0),0)||''}</td></tr>`).join('')}</tbody></table>`}
function card(win){const last=G.k>=G.list.length-1,tot=G.scores.reduce((a,s,i)=>a+s-HOLES[G.list[i]].par,0);let ex='';
  if(last&&G.list.length>1){const b=G.list.length==9?60:20;P.coins+=b;G.win+=b;P.rounds++;const s=G.scores.reduce((a,b)=>a+b,0);if(G.list.length==9&&(!P.best9||s<P.best9)){ex=P.best9?'Nouveau record du parcours !':'Premier parcours complété !';P.best9=s}save()}
  if(win)S.coin();show(`<div class="scr panel"><div class="sheet"><h2>${last?'Partie terminée':esc(NAME(G.strokes,G.c.H.par).replace(' !',''))}</h2>${last?`<div class="big">${rel(tot)}</div>`:''}${ex?`<p class="ct"><b class="coins">${ex}</b></p>`:''}${table([{n:P.name||'Toi',s:G.scores}])}<p class="ct"><span class="coins">+${last?G.win:win} pièces</span></p>${last?`<button class="bt go" data-a="again">Rejouer</button><button class="bt dk" data-a="home">Menu</button>`:`<button class="bt go" data-a="next">Trou ${G.list[G.k+1]+1} : ${esc(HOLES[G.list[G.k+1]].n)}</button><button class="bt dk" data-a="home">Quitter la partie</button>`}</div></div>`)}
// ================================================================ parties
function reset(){G.run=(G.run||0)+1;waits.forEach(clearTimeout);waits=[];G.end=false;show('');hud.hidden=false;me.root.visible=true;$('others').innerHTML=''}
function play(list,mode='solo',seed=(Math.random()*1e5)|0){G.mode=mode;G.list=list;G.k=0;G.scores=[];G.seed=seed;G.cad=3;G.win=0;startHole()}
function startHole(){reset();loadHole(G.list[G.k],G.seed);ball.place(0,0);setup();snap();const c=G.c;
  // survol d'ouverture
  const q=c.P[c.P.length*.62|0];cam.p.set(q[0]*.6+c.gx*.4+12,q[2]+30,c.gz+72);cam.t.set(c.gx,c.gy,c.gz);G.st='intro';hud.classList.add('busy');flash(`Trou ${G.hi+1}`,`${c.H.n} · Par ${c.H.par} · ${round(c.len*VG)} verges`,2300);const gp=cam.gp.clone(),gt=cam.gt.clone();cam.gp.set(c.gx+6,c.gy+16,c.gz+44);cam.gt.set(c.gx,c.gy,c.gz);cam.k=1.1;wait(2100,()=>{cam.gp.copy(gp);cam.gt.copy(gt);cam.k=2.6;G.st='aim';hud.classList.remove('busy');if(!P.tut){P.tut=1;save();help()}})}
function daily(){const t=today(),r=rng(t);reset();G.mode='day';const h=[0,2,3,5,6,7,8][r()*7|0];G.list=[h];loadHole(h,t%97);G.day={k:0,sum:0,all:[]};const c=G.c,D=80+r()*70;let b=1e9,q;for(const p of c.P){const e=abs(hypot(p[0]-c.px,-p[1]-c.pz)-D);if(e<b&&c.surface(p[0],-p[1])!='water'){b=e;q=p}}G.day.at=[q[0],-q[1]];ball.place(...G.day.at);setup();snap();flash('Défi du jour','Au plus près du drapeau, 3 balles',2400)}
function dayDone(m){const D=G.day,bad=m=='water'||m=='ob',d=m=='holed'?0:bad?30:min(30,pinD());D.sum+=d;D.all.push(d);D.k++;flash(m=='holed'?'Dans la coupe !':bad?'Perdue !':nf(d*PI2,1)+' pieds',m=='holed'?'0 pied':'',1700);if(d<2)S.clap(1.2);
  wait(1900,()=>{if(D.k<3){ball=G.ball=new Ball(G.c);setWind();ball.place(...D.at);setup();return}const t=today(),o=P.daily.d==t?P.daily.b:null,f=D.sum*PI2,first=o==null,md=f<30?['Or',150]:f<70?['Argent',90]:f<130?['Bronze',50]:['Participation',20],w=first?md[1]:0;if(first||f<o){P.daily={d:t,b:f}}P.coins+=w;save();if(w)S.coin();
    show(`<div class="scr panel"><div class="sheet"><h2>Défi du jour</h2><div class="big">${nf(f,1)} pi</div><p class="ct">${D.all.map(x=>nf(x*PI2,1)+' pi').join(' + ')}<br>Médaille : <b>${md[0]}</b>${first?'':` · meilleur du jour : ${nf(min(o,f),1)} pi`}</p>${w?`<p class="ct"><span class="coins">+${w} pièces</span></p>`:'<p class="ct">Les pièces se gagnent au premier essai de la journée.</p>'}<button class="bt go" data-a="daily">Réessayer</button><button class="bt dk" data-a="home">Menu</button></div></div>`)})}
// ================================================================ en ligne
let net=null;
function netMsg(k,m){if(k!='msg')return;const L=G.lob;if(!L)return;
  if(m.t=='hi'&&net.host){const p={id:m.id,name:String(m.name||'Joueur').slice(0,12),sex:m.sex=='female'?'female':'male',look:clean(m.look),dz:dzOf(m.dz),col:COL[1+[1,2,3].findIndex(i=>!L.some(q=>q.col==COL[i]))]||COL[3]};L.push(p);net.send({t:'lobby',L});lobby()}
  else if(m.t=='lobby'){if(!Array.isArray(m.L))return;G.lob=m.L.slice(0,4).map(p=>({id:String(p.id),name:String(p.name).slice(0,12),sex:p.sex=='female'?'female':'male',look:clean(p.look),dz:dzOf(p.dz),col:COL.includes(p.col)?p.col:COL[1]}));lobby()}
  else if(m.t=='start')netStart(m.list,m.seed);
  else if(m.t=='full'){leave();netMenu('Cette partie est pleine ou déjà commencée.')}
  else if(m.t=='hostgone'){if(G.fin)return;const on=G.mode=='net';leave();if(on)home();netMenu("L'hôte a quitté la partie.")}
  else if(m.t=='bye'){if(G.fin)return;const p=L.find(q=>q.id==m.id);G.lob=L.filter(q=>q.id!=m.id);const o=G.others[m.id];if(o){if(o.g)sc.s.remove(o.g.root);sc.s.remove(o.b,o.tag);delete G.others[m.id]}if(G.mode=='net'){if(p)flash(p.name+' est parti',null,1600);checkNext();if(G.end&&ui.querySelector('.wait'))netWait()}else lobby()}
  else if(m.t=='next'&&!net.host)nextNet();
  else if(m.t=='score'){if(G.tab&&G.tab[m.id]&&m.h>=0&&m.h<9){G.tab[m.id][m.h]=clamp(m.s|0,1,15);const p=L.find(q=>q.id==m.id);if(m.h==G.k&&p&&!G.end)flash(p.name,NAME(m.s|0,G.c.H.par),1500);checkNext();if(G.end&&ui.querySelector('.wait'))netWait();oth()}}
  else if(m.t=='pos'||m.t=='sw'){const o=G.others[m.id];if(!o||!Array.isArray(m.p)||!m.p.every(Number.isFinite))return;o.to=m.p;if(m.r||m.t=='sw'){o.dir=+m.dir||0;o.cl=['driver','wood','iron','wedge','putter'].includes(m.cl)?m.cl:'iron';o.pl=m.r?1:0;if(m.r)o.rest=true}if(m.t=='sw'){o.sw=0;o.top=clamp(+m.top||1,.05,1);o.p=[...m.p]}}}
const clean=l=>{const o={};if(!l||typeof l!='object')return o;for(const k of['skin','hair','brow','lip','topC','topC2','botC','botC2','hatC','hatC2','shoeC','shoeC2','glove','belt'])if(/^#[0-9a-f]{6}$/i.test(l[k]))o[k]=l[k];for(const k in ENUM)if(ENUM[k].includes(l[k]))o[k]=l[k];return o},dzOf=z=>DESIGNS[z|0]?z|0:0;
function leave(){if(net)net.close();net=null;G.lob=null;for(const k in G.others){const o=G.others[k];if(o.g)sc.s.remove(o.g.root);sc.s.remove(o.b,o.tag)}G.others={}}
function netMenu(err=''){show(`<div class="scr panel"><div class="sheet"><div class="hd"><button data-a="home2">◀</button><h2 style="flex:1">En ligne</h2></div><p>De 2 à 4 joueurs. Tout le monde joue en même temps sur le même trou. Bâtons égaux pour tous, 1,5 fois plus de pièces.</p><h3>Ton nom</h3><input id="nm" maxlength="12" value="${esc(P.name)}" placeholder="Ton nom" autocomplete="off"><button class="bt go" data-a="create">Créer une partie</button><h3>Rejoindre un ami</h3><input id="cd4" maxlength="4" placeholder="Code à 4 caractères" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase"><button class="bt" data-a="join">Rejoindre</button><p class="err">${esc(err)}</p></div></div>`)}
const nm=()=>{P.name=($('nm').value.trim()||'Joueur').slice(0,12);save()};
async function create(){nm();busy('On ouvre la partie…');try{net=new Net(netMsg);await net.create();G.lob=[{id:'h',name:P.name,sex:P.sex,look:look(),dz:P.dz,col:COL[0]}];lobby()}catch(e){leave();netMenu(e.message)}}
async function join(){nm();const c=$('cd4').value.trim().toUpperCase();if(c.length!=4)return netMenu('Le code a 4 caractères.');busy('On cherche la partie…');try{net=new Net(netMsg);G.lob=[];await net.join(c);net.send({t:'hi',name:P.name,sex:P.sex,look:look(),dz:P.dz})}catch(e){leave();netMenu(e.message)}}
const busy=t=>show(`<div class="scr panel"><div class="sheet"><h2 class="ct">${t}</h2><button class="bt dk" data-a="net">Annuler</button></div></div>`);
function lobby(){if(G.mode=='net'||!net)return;show(`<div class="scr panel"><div class="sheet"><div class="hd"><button data-a="net">◀</button><h2 style="flex:1">Partie en ligne</h2></div><p class="ct">Donne ce code à tes amis</p><div class="code">${esc(net.code)}</div><ul class="pl">${G.lob.map(p=>`<li><i style="background:${p.col}"></i>${esc(p.name)}${p.id==net.id?' (toi)':''}</li>`).join('')}</ul>${net.host?(G.lob.length>1?`<button class="bt go" data-a="s3">Jouer 3 trous</button><button class="bt" data-a="s9">Jouer 9 trous</button>`:'<p class="ct">En attente d’un autre joueur…</p>'):'<p class="ct">L’hôte va lancer la partie.</p>'}</div></div>`)}
function hostStart(n){const s=(Math.random()*1e5)|0,b=n==3?(Math.random()*3|0)*3:0,list=Array.from({length:n},(_,i)=>b+i);net.closed=true;net.send({t:'start',list,seed:s});netStart(list,s)}
async function netStart(list,seed){if(!Array.isArray(list)||!list.length||!list.every(i=>i>=0&&i<9))return;G.tab={};G.mode='net';for(const p of G.lob){G.tab[p.id]=[];if(p.id==net.id)continue;const o=G.others[p.id]={col:p.col,name:p.name,p:[0,0,0],to:[0,0,0],sw:9,top:1,dir:0,cl:'driver',dz:p.dz};o.b=new T.Mesh(sc.ball.geometry,new T.MeshStandardMaterial({color:p.col,roughness:.35}));sc.s.add(o.b);o.tag=tag(p.name,p.col);sc.s.add(o.tag);Golfer.create(p.sex,p.look,true).then(g=>{if(G.others[p.id]!==o)return;o.g=g;g.root.visible=false;sc.s.add(g.root)})}
  play(list.map(i=>i|0),'net',seed|0);const i=G.lob.findIndex(p=>p.id==net.id);sc.ballMat.color.set(G.lob[i]?.col||COL[0]);resetOthers();oth()}
function resetOthers(){for(const k in G.others){const o=G.others[k];o.p=[0,G.c.height(0,0),0];o.to=[...o.p];o.rest=false;o.sw=9;if(o.g)o.g.root.visible=false}}
function tag(n,col){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.font='800 38px "Barlow Condensed",sans-serif';x.textAlign='center';x.fillStyle='#0e2a21cc';const w=x.measureText(n).width+30;x.fillRect(128-w/2,8,w,48);x.fillStyle=col;x.fillText(n,128,46);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true,sizeAttenuation:false}));s.scale.set(.15,.0375,1);return s}
function others(dt){for(const k in G.others){const o=G.others[k],q=1-Math.exp(-dt*9);for(let i=0;i<3;i++)o.p[i]+=(o.to[i]-o.p[i])*q;const p=o.p,d=sc.cam.position.distanceTo(o.b.position),s=clamp(d*.06,1,14),dm=hypot(p[0]-ball.p[0],p[2]-ball.p[2]);o.b.position.set(p[0],p[1]+.02135*s,p[2]);o.b.scale.setScalar(s);
      const gone=G.tab[k]&&G.tab[k][G.k];o.b.visible=!gone&&dm>.3;o.tag.position.set(p[0],p[1]+.6+d*.02,p[2]);o.tag.visible=!gone&&dm>1.2;
      if(o.g){const g=o.g;if(o.sw<4){o.sw+=dt;{const q=clubM['r'+k+o.cl+o.dz]||=makeClub(o.cl,DESIGNS[o.dz]);if(g.club!==q)g.setClub(q)}if(o.sw<=dt*1.5||!o.pd){placeG(g,o.to[0],sc.meshH(o.to[0],o.to[2]),o.to[2],o.dir);o.pd=1}g.pose(swingU(o.sw,o.cl=='putter'),o.top)}
        else if(o.pl){o.pl=0;{const q=clubM['r'+k+o.cl+o.dz]||=makeClub(o.cl,DESIGNS[o.dz]);if(g.club!==q)g.setClub(q)}placeG(g,o.to[0],sc.meshH(o.to[0],o.to[2]),o.to[2],o.dir);g.pose(0)}
        g.root.visible=!gone&&(o.rest||o.sw<4)&&hypot(g.root.position.x-me.root.position.x,g.root.position.z-me.root.position.z)>1.6}}}
function oth(){$('others').innerHTML=G.lob.filter(p=>p.id!=net.id).map(p=>{const t=G.tab[p.id]||[],s=t.reduce((a,v,i)=>a+(v?v-HOLES[G.list[i]].par:0),0);return`<div><i style="background:${p.col}"></i>${esc(p.name)} ${rel(s)}${t[G.k]?' ✓':''}</div>`}).join('')}
function netWait(){const last=G.k>=G.list.length-1,all=G.lob.every(p=>G.tab[p.id]&&G.tab[p.id][G.k]);const rows=G.lob.map(p=>({id:p.id,n:p.name,s:G.tab[p.id]||[]})).sort((a,b)=>a.s.reduce((x,y)=>x+(y||0),0)-b.s.reduce((x,y)=>x+(y||0),0));
  const sm=r=>r.s.reduce((x,y)=>x+(y||0),0),win1=rows.filter(r=>sm(r)==sm(rows[0]));
  if(last&&all&&!G.fin){G.fin=1;const w=win1.some(r=>r.id==net.id);P.rounds++;P.coins+=w?80:30;G.win+=w?80:30;save();S.coin()}
  show(`<div class="scr panel wait"><div class="sheet"><h2>${last&&all?(win1.length>1?'Égalité !':esc(rows[0].n)+' gagne !'):'Trou '+(G.hi+1)+' terminé'}</h2>${table(rows)}${last&&all?`<p class="ct"><span class="coins">+${G.win} pièces</span></p><button class="bt go" data-a="quit">Menu</button>`:`<p class="ct">${all?'Prochain trou dans un instant…':'En attente des autres joueurs…'}</p>`}</div></div>`)}
function checkNext(){if(!net||!net.host||G.mode!='net'||!G.end)return;if(!G.lob.every(p=>G.tab[p.id]&&G.tab[p.id][G.k]))return;if(G.k>=G.list.length-1||G.nx===G.k)return;G.nx=G.k;setTimeout(()=>{if(!net)return;net.send({t:'next'});nextNet()},6500)}
function nextNet(){if(G.k>=G.list.length-1)return;G.k++;G.fin=0;startHole();resetOthers();oth()}
// ================================================================ écrans
function show(h){ui.innerHTML=h}
function home(){leave();G.run=(G.run||0)+1;waits.forEach(clearTimeout);G.nx=null;G.fin=0;G.mode='menu';G.st='menu';hud.hidden=true;pts.visible=ring.visible=cadLine.visible=false;sc.ballMat.color.set(BALLS[P.ball].col);
  if(!G.c||G.hi!=8||!G.menuBuilt){G.hi=8;G.c=new Course(8,1);ball=G.ball=new Ball(G.c);sc.build(G.c);G.menuBuilt=1}else sc.build(G.c);G.wind={a:1,s:2.4};sc.U.uWind.value.set(2,-1.2);sc.U.uGrid.value=0;sc.tp=[];
  const q=G.c.P.find(p=>p[3]>232);ball.place(q[0],-q[1]);G.ci=5;ball.surf='fairway';G.aim=atan2(G.c.px-ball.p[0],-(G.c.pz-ball.p[2]));me.setClub(getClub('iron'));me.pose(0);placeMe();sc.tee.visible=false;sc.tuftsAt(ball.p[0],ball.p[2]);G.mt=0;menuAnim(0);homeUI()}
function homeUI(){show(`<div class="scr home"><div><h1><span>Vert</span><span>Boréal</span></h1><p>Golf 3D · WhatNut Studio</p></div><div class="menu"><button class="bt go" data-a="playM">Jouer</button><button class="bt" data-a="daily">Défi du jour</button><button class="bt" data-a="net">En ligne</button><button class="bt dk" data-a="shop">Mon golfeur</button><button class="bt dk" data-a="help">Comment jouer</button></div></div>`)}
function menuAnim(dt){G.mt=(G.mt||0)+dt;const t=G.mt%8.5;let u;if(t<1.4)u=0;else if(t<2.5){const x=(t-1.4)/1.1;u=x*x*(3-2*x)}else u=swingU(t-2.5,false);if(t>7.3){const x=(t-7.3)/1.2,k=x*x*(3-2*x);u=3*(1-k);if(u<1.001&&0)u=0}
  // retour doux : on refait la montée à l'envers seulement en fin de cycle
  me.pose(G.shopV?0:t>7.3?0:u,1,sin(sc.t*1.6)*.6);if(t>7.3&&!G.mb){G.mb=1}if(t<1)G.mb=0;
  const p=ball.p,r=me.root.position,sv=G.shopV,ck=sv&&G.shopT=='sac',a=sv?G.aim-1.35+(G.shopA||0):G.aim-.42+sin(G.mt*.12)*.25,R=ck?1.25:sv?4.7:5.6;let cx=r.x+cos(G.aim)*.3,cz=r.z+sin(G.aim)*.3,cy=r.y;
  if(ck){cx=p[0];cz=p[2];cy=p[1]}const x=cx-sin(a)*R,z=cz+cos(a)*R;cam.gp.set(x,max(sc.meshH(x,z)+.4,cy+(ck?.62:sv?1.35:1.25)),z);cam.gt.set(cx,cy+(ck?-.30:sv?-.02:.55),cz);cam.k=dt?3:1e3;if(!dt){snap()}sc.setBall(p,0,null);if(ck)sc.ball.visible=sc.blob.visible=false;else sc.ball.visible=true;cam.p.lerp(cam.gp,1-Math.exp(-dt*3));cam.t.lerp(cam.gt,1-Math.exp(-dt*3));if(sc.cam.fov!=sc.fov){sc.cam.fov=sc.fov;sc.cam.updateProjectionMatrix()}sc.cam.position.copy(cam.p);sc.cam.lookAt(cam.t)}
function playM(){show(`<div class="scr panel"><div class="sheet"><div class="hd"><button data-a="home2">◀</button><h2 style="flex:1">Jouer</h2></div><button class="bt go" data-a="p9">Parcours complet, 9 trous</button>${P.best9?`<p class="ct">Ton record : ${P.best9} coups (${rel(P.best9-HOLES.reduce((a,h)=>a+h.par,0))})</p>`:''}<button class="bt" data-a="p3">Partie rapide, 3 trous</button><h3>Pratiquer un trou</h3><div class="hg">${HOLES.map((h,i)=>`<button data-a="h${i}"><b>${i+1}</b>Par ${h.par}${P.holes[i]?` · record ${P.holes[i]}`:''}<br>${esc(h.n)}</button>`).join('')}</div></div></div>`)}
function help(){show(`<div class="scr panel"><div class="sheet"><h2>Comment jouer</h2><div class="it"><b>1</b><div><b>Vise</b>Glisse ton doigt de gauche à droite en haut de l'écran. Le cercle blanc montre où la balle tombe s'il n'y a pas de vent.</div><span></span></div><div class="it"><b>2</b><div><b>Monte ton élan</b>Pose ton doigt dans le bas de l'écran et tire vers le bas. Arrête à la ligne rouge « Cible ».</div><span></span></div><div class="it"><b>3</b><div><b>Frappe</b>Pousse vers le haut d'un coup sec. Tout droit : balle droite. Un peu vers la gauche : draw. Un peu vers la droite : fade. Trop de travers : crochet ou slice.</div><span></span></div><div class="it"><b>4</b><div><b>Donne de l'effet</b>Touche la balle blanche pour choisir où la frapper : dessous pour freiner, sur le côté pour la courber.</div><span></span></div><div class="it"><b>5</b><div><b>Lis le vert</b>Les points glissent dans le sens de la pente. Bleu : presque plat. Rouge : ça casse fort.</div><span></span></div><button class="bt go" data-a="${G.mode=='menu'?'home2':'close'}">C'est beau</button></div></div>`)}
const TABS={corps:'Corps',haut:'Haut',bas:'Bas',tete:'Tête',pieds:'Pieds et gant',sac:'Bâtons',balles:'Balles'};
const own=k=>!COST[k]||P.owned[k];
function shop(tab){tab=TABS[tab]?tab:G.shopT||'haut';const ch=G.shopT!=tab;G.shopT=tab;if(!G.shopV)G.shopA=0;G.shopV=1;const cl=getClub(tab=='sac'?'driver':'iron');if(me.club!==cl){me.setClub(cl);me.pose(0);placeMe();sc.tee.visible=false}
  const row=(k,L,cur)=>L.map((b,i)=>{const o=P.owned[k+i];return`<div class="it ${cur==i?'on':''}"><span class="dot" style="background:${b.col}"></span><div><b>${b.n}</b>${b.t}</div>${cur==i?'<b>Choisi</b>':`<button data-a="buy:${k}:${i}:${tab}" ${!o&&P.coins<b.c?'disabled':''}>${o?'Prendre':b.c+' p.'}</button>`}</div>`}).join('');
  const sw=(f,L,auto)=>`<div class="sw">${auto?`<button class="au ${P[f]==0?'on':''}" data-a="pick:${f}:0">Auto</button>`:''}${L.map((c,i)=>`<button style="background:${c}" class="${P[f]==i+(auto?1:0)?'on':''}" data-a="pick:${f}:${i+(auto?1:0)}" aria-label="Couleur ${i+1}"></button>`).join('')}</div>`;
  const ch_=(f,L,pre=f)=>`<div class="chips">${Object.entries(L).map(([k,n])=>`<button class="${P[f]==k?'on':''}" data-a="opt:${f}:${k}">${n}${own(pre+':'+k)?'':` <i>${COST[pre+':'+k]} p.</i>`}</button>`).join('')}</div>`;
  let h='';
  if(tab=='corps')h=`<div class="seg">${[['male','Homme'],['female','Femme']].map(([k,n])=>`<button class="${P.sex==k?'on':''}" data-a="sex:${k}">${n}</button>`).join('')}</div><h3>Peau</h3>${sw('skin',SKINS)}<h3>Cheveux</h3>${sw('hairC',HAIRS)}`;
  if(tab=='haut')h=`<h3>Coupe</h3>${ch_('top',{polo:'Polo',long:'Manches longues'})}<h3>Motif</h3>${ch_('topP',PATT)}<h3>Couleur</h3><div class="sw">${POLOS.map((p,i)=>{const ok=!p.ok||p.ok(P);return`<button style="background:${p.c}" class="${P.polo==i?'on':''} ${ok?'':'lk'}" data-a="polo:${i}" aria-label="${esc(p.n)}">${ok?'':'?'}</button>`}).join('')}</div><p id="lkm">${POLOS.filter(p=>p.ok&&!p.ok(P)).slice(0,2).map(p=>`${p.n} : ${p.q.toLowerCase()}`).join('. ')||'Toutes les couleurs sont débloquées.'}</p><h3>Deuxième couleur</h3>${sw('topC2',COLS,1)}`;
  if(tab=='bas')h=`<h3>Coupe</h3>${ch_('bot',{pantalon:'Pantalon',bermuda:'Bermuda',jupe:'Jupe'})}<h3>Motif</h3>${ch_('botP',BPATT)}<h3>Couleur</h3>${sw('botC',BOTS)}<h3>Deuxième couleur</h3>${sw('botC2',COLS,1)}<h3>Ceinture</h3>${sw('belt',BELTS)}`;
  if(tab=='tete')h=`<h3>Chapeau</h3>${ch_('hat',{casquette:'Casquette',bob:'Bob',tuque:'Tuque'})}<h3>Couleur</h3>${sw('cap',CAPS.map(c=>c.c||POLOS[P.polo].c))}<h3>Deuxième couleur</h3>${sw('hatC2',COLS,1)}`;
  if(tab=='pieds')h=`<h3>Souliers</h3>${sw('shoe',SHOES)}<h3>Bandes des souliers</h3>${sw('shoe2',COLS,1)}<h3>Gant</h3>${sw('glove',GLOVES)}`;
  if(tab=='sac')h=`<h3>Style des bâtons</h3><div class="dz">${DESIGNS.map((d,i)=>`<button class="${P.dz==i?'on':''}" data-a="dz:${i}"><span style="background:linear-gradient(100deg,${d.c} 0 46%,${d.m} 46% 72%,${d.a} 72% 82%,${d.g} 82%)"></span>${d.n}${own('dz'+i)?'':` <i>${COST['dz'+i]} p.</i>`}</button>`).join('')}</div><h3>Performance</h3>${row('set',SETS,P.set)}<h3>Fer droit</h3>${row('putt',PUTTS,P.putt)}`;
  if(tab=='balles')h=row('ball',BALLS,P.ball);
  const o=ui.querySelector('.shp'),y=o&&!ch?o.scrollTop:0,tx=o?ui.querySelector('.tabs').scrollLeft:0;show(`<div class="scr shp"><div class="hd"><button data-a="home2">◀</button><span class="coins">${P.coins} pièces</span></div><div class="sheet"><div class="tabs">${Object.keys(TABS).map(k=>`<button class="${k==tab?'on':''}" data-a="shop:${k}">${TABS[k]}</button>`).join('')}</div>${h}</div></div>`);ui.querySelector('.shp').scrollTop=y;ui.querySelector('.tabs').scrollLeft=tx}
// tourner autour du golfeur avec le doigt
let sp=null;ui.addEventListener('pointerdown',e=>{sp=ui.querySelector('.shp')&&!e.target.closest('button,.tabs,.sheet')?[e.clientX,G.shopA||0]:null});ui.addEventListener('pointermove',e=>{if(sp)G.shopA=sp[1]-(e.clientX-sp[0])*.012});for(const n of['pointerup','pointercancel'])ui.addEventListener(n,()=>sp=null);
function buyOnce(k){if(own(k))return true;const c=COST[k];if(P.coins<c){const m=document.createElement('p');m.className='err';m.textContent=`Il te manque ${c-P.coins} pièces pour ça.`;const s=ui.querySelector('.sheet');s.querySelector('.err')?.remove();s.insertBefore(m,s.children[1]);return false}P.coins-=c;P.owned[k]=1;S.coin();return true}
function pause(){show(`<div class="scr panel"><div class="sheet"><h2>Pause</h2>${G.mode=='net'?table(G.lob.map(p=>({n:p.name,s:G.tab[p.id]||[]}))):G.mode=='solo'&&G.list.length>1?table([{n:P.name||'Toi',s:G.scores}]):''}<button class="bt go" data-a="close">Reprendre</button><button class="bt" data-a="help">Comment jouer</button><button class="bt" data-a="gfx">Graphismes : ${['auto','économiques','équilibrés','maximum'][P.q||0]}</button><button class="bt" data-a="mute">Son : ${P.mute?'fermé':'ouvert'}</button><button class="bt dk" data-a="quit">Quitter la partie</button></div></div>`)}
function spinUI(){show(`<div class="scr panel"><div class="sheet"><h2 class="ct">Où frapper la balle ?</h2><div class="spinbig" id="sb"><i></i></div><p class="ct" id="sbt"></p><button class="bt go" data-a="close">Correct</button></div></div>`);const b=$('sb'),f=()=>{const s=G.spin;b.firstChild.style.left=50+s[0]*-38+'%';b.firstChild.style.top=50-s[1]*38+'%';const t=[];if(s[1]<-.2)t.push('freine en tombant');if(s[1]>.2)t.push('vole plus bas et roule');if(s[0]>.2)t.push('courbe vers la droite');if(s[0]<-.2)t.push('courbe vers la gauche');$('sbt').textContent=t.length?'La balle '+t.join(' et '):'Coup droit, normal'};f();
  const m=e=>{const r=b.getBoundingClientRect();let x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;const l=max(1,hypot(x,y)/.76);G.spin=[clamp(-x/l/.76,-1,1),clamp(-y/l/.76,-1,1)].map(v=>abs(v)<.12?0:v);f();spinDot();G.dirty=true};b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);m(e)};b.onpointermove=e=>{if(e.buttons)m(e)}}
function spinDot(){const i=$('spin').firstChild,s=G.spin;i.style.left=50-s[0]*30+'%';i.style.top=50-s[1]*30+'%'}
async function swapSex(k){if(P.sex==k)return;P.sex=k;save();const g=await Golfer.create(k,look());sc.s.remove(me.root);me=g;sc.s.add(me.root);me.setClub(getClub(G.shopT=='sac'?'driver':'iron'));me.pose(0);placeMe();sc.tee.visible=false}
const ACT={gfx(){P.q=((P.q||0)+1)%4;save();sc.setQ(P.q?P.q-1:2);pause()},home,home2(){G.shopV=0;me.setClub(getClub('iron'));me.pose(0);if(G.st=='menu'){placeMe();sc.tee.visible=false}homeUI()},playM,daily,help,close(){show('')},net(){leave();netMenu()},create,join,s3(){hostStart(3)},s9(){hostStart(9)},p9(){play([0,1,2,3,4,5,6,7,8])},p3(){const b=(Math.random()*3|0)*3;play([b,b+1,b+2])},next(){G.k++;startHole()},again(){play(G.list)},quit(){home()},shop(t){shop(t)},
  mute(){P.mute=P.mute?0:1;save();S.mute(!!P.mute);pause()},sex(k){swapSex(k).then(()=>shop())},polo(i){const p=POLOS[i];if(p.ok&&!p.ok(P)){$('lkm').textContent=`${p.n} : ${p.q.toLowerCase()} pour la débloquer.`;return}P.polo=+i;save();me.setLook(look());shop()},pick(f,i){P[f]=+i;save();me.setLook(look());shop()},opt(f,k){if(!buyOnce(f+':'+k))return;P[f]=k;save();me.setLook(look());shop()},dz(i){if(!buyOnce('dz'+i))return;P.dz=+i;save();shop()},
  buy(k,i,t){i=+i;const L={set:SETS,ball:BALLS,putt:PUTTS}[k];if(!P.owned[k+i]){if(P.coins<L[i].c)return;P.coins-=L[i].c;P.owned[k+i]=1;S.coin()}P[k]=i;save();if(k=='ball')sc.ballMat.color.set(BALLS[i].col);shop(t)}};
ui.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;S.unlock();S.tick();const[a,...r]=b.dataset.a.split(':');if(/^h\d$/.test(a))return play([+a[1]]);ACT[a]&&ACT[a](...r)});
$('menuB').onclick=()=>pause();$('spin').onclick=()=>{if(G.st=='aim')spinUI()};$('viewB').onclick=()=>{if(G.st!='aim')return;G.view=!G.view;$('viewB').classList.toggle('on',G.view);$('viewB').textContent=G.view?'Revenir':'Voir la cible'};$('map').onclick=()=>$('viewB').click();$('cadB').onclick=caddie;$('dropB').onclick=()=>{if(G.st=='aim')unplayable()};
const chg=d=>{if(G.st!='aim')return;const mx=G.c.surface(ball.p[0],ball.p[2])=='deep'?3:0,n=clamp(G.ci+d,mx,12);if(n==G.ci)return;if(n==12&&pinD()>42)return;G.ci=n;const pt=n==12;G.putt=pt;sc.U.uGrid.value=pt?1:0;$('cadB').hidden=!pt;$('viewB').hidden=pt;$('spin').style.visibility=pt?'hidden':'';G.view=false;S.tick();useClub()};$('cl-').onclick=()=>chg(-1);$('cl+').onclick=()=>chg(1);
addEventListener('keydown',e=>{if(G.st!='aim'||ui.firstChild)return;if(e.key=='ArrowLeft'){G.aim-=G.putt?.003:.01;G.dirty=true}if(e.key=='ArrowRight'){G.aim+=G.putt?.003:.01;G.dirty=true}if(e.key=='ArrowUp')chg(-1);if(e.key=='ArrowDown')chg(1)});
Object.assign(G,{step,snap,shoot,play,setup,readPutt,home,ACT,P,getMe:()=>me});
boot().catch(e=>{console.error(e);const l=$('load');if(l)l.querySelector('p').textContent="Le jeu n'a pas pu démarrer sur cet appareil : "+e.message});
