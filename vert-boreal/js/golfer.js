// Golfeur : corps (MakeHuman, CC0) + squelette + élan complet calculé par poses clés et IK.
// Repère du golfeur : +Z vers la balle, +X vers la cible, +Y en haut.
import * as T from 'three';
import{atlas,DEF}from'./outfit.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),R=Math.PI/180;
const cache={};
export async function loadBody(sex){
  if(cache[sex])return cache[sex];
  const b=await (await fetch(`./data/${sex}.bin?v=3`)).arrayBuffer(),n=new DataView(b).getUint32(0,true);
  const info=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));let o=4+n;const nv=info.nv;
  const al4=()=>{o+=(4-o%4)%4};const q=new Int16Array(b,o,nv*3);o+=nv*6;al4();const nn=new Int8Array(b,o,nv*3);o+=nv*3;al4();
  const si=new Uint8Array(b,o,nv*4);o+=nv*4;const sw=new Uint8Array(b,o,nv*4);o+=nv*4;const ps=new Uint8Array(b,o,nv*2);o+=nv*2;al4();const uv=new Uint16Array(b,o,nv*2);o+=nv*4;const ix=new Uint16Array(b,o,info.ni);
  const pos=new Float32Array(nv*3);for(let i=0;i<pos.length;i++)pos[i]=q[i]/16000;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nn,3,true));geo.setAttribute('uv',new T.BufferAttribute(uv,2,true));
  geo.setAttribute('skinIndex',new T.BufferAttribute(si,4));geo.setAttribute('skinWeight',new T.BufferAttribute(sw,4,true));
  return cache[sex]={info,geo,ps,ix};
}
const PARTS=['skin','polo','pant','shoe','sole','cap','hair','belt','glove','eye','iris','lip','brow','trim','sock','cloth'];
export const LOOK={...DEF,eye:'#e9e6e0',iris:'#4a6a7a',sole:'#3b3f45',sock:'#f2f1ec',cloth:'#ffffff'};
// ---- poses clés : [u, bassin x,y,z, lacet bassin, lacet torse, flexion, inclinaison, mains x,y,z, manche x,y,z, talon droit, tête]
const K=[
 [0,   0,-.045,-.09,   0,   0,38, 4,  .01,.755,.36,   0,-.86,.50, 0,0],
 [.33,-.01,-.045,-.09,-9, -36,38, 4, -.36,.86,.36, -.97,.10,.10, 0,0],
 [.66,-.02,-.045,-.09,-28,-70,37, 2, -.47,1.24,.20, -.20,.90,-.32,0,0],
 [1,  -.02,-.04,-.08, -44,-94,35, 0, -.22,1.56,-.14, .93,-.02,.10,0,0],
 [1.35,.03,-.07,-.09, -16,-72,38, 4, -.44,1.27,.10, -.02,.80,-.58,.04,0],
 [1.7, .07,-.06,-.08,  16,-34,38,11, -.22,.87,.32, -.97,.18,.02,.14,0],
 [2,   .09,-.03,-.06,  38,  14,36,15,  .10,.785,.385, 0,-.86,.50,.32,0],
 [2.22,.11,-.02,-.05,  56,  48,33,18,  .45,.90,.38, .96,-.06,.10,.55,.05],
 [2.5, .13,-.01,-.03,  74,  84,24,14,  .52,1.27,.14, .18,.92,-.34,.8,.5],
 [3,   .16,0,0,        92, 122, 4, 2,  .20,1.55,-.12, -.72,-.30,-.62,1,1]];
const NP=K[0].length-1;
function keys(u,out){
  u=Math.max(0,Math.min(3,u));let i=0;while(i<K.length-2&&u>K[i+1][0])i++;
  const a=K[i],b=K[i+1],p=K[Math.max(0,i-1)],n=K[Math.min(K.length-1,i+2)],h=b[0]-a[0],t=(u-a[0])/h,t2=t*t,t3=t2*t;
  for(let j=1;j<=NP;j++){
    // tangentes : arrêt au sommet, au départ et à la finition
    let m0=i==0||a[0]==1?0:(b[j]-p[j])/(b[0]-p[0])*h,m1=i==K.length-2||b[0]==1?0:(n[j]-a[j])/(n[0]-a[0])*h;
    out[j-1]=(2*t3-3*t2+1)*a[j]+(t3-2*t2+t)*m0+(3*t2-2*t3)*b[j]+(t3-t2)*m1;
  }return out;
}
const FR=new T.Matrix4(),X=V(),Y=V(),Z=V();
function frameQ(dir,side,q){ // quaternion d'un repère (dir, side)
  Y.copy(dir).normalize();X.copy(side).addScaledVector(Y,-side.dot(Y)).normalize();Z.crossVectors(X,Y);
  return (q||Q()).setFromRotationMatrix(FR.makeBasis(X,Y,Z));
}
export const CLUBGEO={};
function metal(c,r=.28,m=.9){return new T.MeshStandardMaterial({color:c,roughness:r,metalness:m})}
// Collection de bâtons : m métal, c calotte, s manche, g prise, a accent, f forme (0 classique, 1 élancée, 2 massive)
export const DESIGNS=[
 {n:'Classique',m:'#c8ced4',c:'#14181f',s:'#d5dade',g:'#17191c',a:'#c8ced4',f:0},{n:'Érable',m:'#d8d2c6',c:'#7a3b1c',s:'#c9b08a',g:'#4a2b18',a:'#e8b04a',f:0},{n:'Nuit',m:'#3a3f47',c:'#0c0e12',s:'#1b1e23',g:'#0c0d0f',a:'#7d8894',f:1},{n:'Rouge vif',m:'#c9ced3',c:'#a3161c',s:'#22252a',g:'#a3161c',a:'#f2f2f2',f:1},
 {n:'Glacier',m:'#dfeaf2',c:'#e9f1f6',s:'#8ec7e6',g:'#f2f5f7',a:'#2f8fd0',f:1},{n:'Cuivre',m:'#c47a4a',c:'#2a1a14',s:'#d9b08c',g:'#5a3322',a:'#e59a63',f:0},{n:'Aurore',m:'#a9c9c4',c:'#0f2f3a',s:'#46e0b0',g:'#12343a',a:'#46e0b0',f:2},{n:'Or massif',m:'#e0b040',c:'#1a1408',s:'#e6c465',g:'#17130a',a:'#ffd866',f:2}];
function capuche(o,type){ // tête de bois : calotte bombée, face, semelle
  const s=type=='driver'?1:.78,ge=new T.SphereGeometry(.058,32,20),p=ge.attributes.position,wide=[1,1.10,1.06][o.f],deep=[1,1.02,1.16][o.f];
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(x>.036)x=.036+(x-.036)*.15;else x*=deep;if(o.f==2&&y>0){const t=Math.max(0,Math.min(1,(-x-.004)/.045));y*=1-.30*t*t*(3-2*t)}y*=y>0?[.62,.52,.64][o.f]:.38;p.setXYZ(i,(x-.02)*s,(y+.018)*s,(z*1.02*wide+.05)*s)}ge.computeVertexNormals();return ge}
export function makeClub(type,d=DESIGNS[0]){
  // origine = bout du manche ; -Y vers la tête ; +X face vers la cible ; +Z la pointe
  if(typeof d=='string')d={...DESIGNS[0],a:d};
  const L={driver:1.13,wood:1.06,iron:.94,wedge:.90,putter:.87}[type],g=new T.Group(),lie={driver:.60,wood:.58,iron:.56,wedge:.55,putter:.42}[type],big=type=='driver'||type=='wood';
  const add=(geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;g.add(m);return m},gm=new T.MeshStandardMaterial({color:d.g,roughness:.92});
  // prise rainurée + capuchon + anneau
  add(new T.CylinderGeometry(.0138,.0108,.27,14),gm,0,-.135);add(new T.SphereGeometry(.0140,14,8,0,6.3,0,1.6),metal(d.a,.35,.7),0,-.002);for(let i=0;i<9;i++)add(new T.TorusGeometry(.0132-.0028*i/9,.0008,5,16),metal(d.a,.6,.2),0,-.03-i*.026).rotation.x=Math.PI/2;add(new T.CylinderGeometry(.0112,.0085,.012,12),metal(d.a,.25),0,-.275);
  add(new T.CylinderGeometry(.0072,.0048,L-.28,10),big?metal(d.s,.28,.45):metal(d.s,.16,.95),0,-(L+.28)/2);add(new T.CylinderGeometry(.0069,.0066,.05,10),metal(d.a,.3,.5),0,-.42);
  if(!big&&type!='putter')for(let i=0;i<7;i++)add(new T.CylinderGeometry(.0070-.0003*i,.0070-.0003*i,.003,10),metal('#ffffff',.2),0,-.46-i*.055);
  const h=new T.Group();h.position.y=-L;h.rotation.x=lie;g.add(h);
  const put=(geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;h.add(m);return m};
  if(big){const s=type=='driver'?1:.78;put(capuche(d,type),new T.MeshPhysicalMaterial({color:d.c,roughness:.18,metalness:.35,clearcoat:1,clearcoatRoughness:.08}),0,0,0);
    const so=capuche(d,type);so.scale(1.012,.985,1.012);so.translate(-.0004,-.0010,-.0006*s);const pp=so.attributes.position,ix=so.index.array,k=[];for(let i=0;i<ix.length;i+=3)if((pp.getY(ix[i])+pp.getY(ix[i+1])+pp.getY(ix[i+2]))/3<.017*s)k.push(ix[i],ix[i+1],ix[i+2]);so.setIndex(k);put(so,metal(d.m,.28),0,0,0);
    const fg=new T.CylinderGeometry(.040*s,.040*s,.0035,28);fg.rotateZ(Math.PI/2);fg.scale(1,.56,1.08);put(fg,metal(d.m,.3),.0185*s,.0185*s,.050*s);for(let i=0;i<5;i++)put(new T.BoxGeometry(.0006,.0008,.040*s),metal('#1a1a1a',.6,.2),.0204*s,(.009+i*.0045)*s,.05*s);
    // repère d'alignement et liseré
    put(new T.BoxGeometry(.012,.0012,.0022),new T.MeshBasicMaterial({color:d.a}),.004*s,([.0525,.0475,.0535][d.f])*s,.05*s);
    put(new T.CylinderGeometry(.0075,.0105,.05,12),metal(d.c,.2,.5),0,.03,.004);put(new T.CylinderGeometry(.0080,.0080,.006,12),metal(d.a,.3),0,.056,.004);
  }else if(type=='putter'){const mt=metal(d.m,.24),ac=metal(d.a,.35,.5),wh=new T.MeshBasicMaterial({color:'#fff'});
    if(d.f==0){put(new T.BoxGeometry(.016,.026,.118),mt,-.004,.013,.022);put(new T.BoxGeometry(.020,.009,.112),mt,-.018,.0045,.022);put(new T.BoxGeometry(.018,.0012,.0022),wh,-.018,.0095,.022)}
    else if(d.f==1){const s=new T.CylinderGeometry(.056,.056,.020,30,1,false,Math.PI,Math.PI);put(s,metal(d.c,.35,.6),-.004,.012,.022);put(new T.BoxGeometry(.012,.026,.114),mt,0,.013,.022);for(const z of[-.010,0,.010])put(new T.BoxGeometry(.046,.0010,.0018),z?ac:wh,-.028,.0226,.022+z)}
    else{put(new T.BoxGeometry(.014,.026,.116),mt,0,.013,.022);for(const z of[-1,1]){put(new T.BoxGeometry(.070,.012,.012),metal(d.c,.35,.6),-.038,.009,.022+z*.046);put(new T.CylinderGeometry(.013,.013,.016,18),ac,-.074,.010,.022+z*.046)}put(new T.BoxGeometry(.060,.010,.020),metal(d.c,.35,.6),-.034,.008,.022);put(new T.BoxGeometry(.056,.0010,.0022),wh,-.032,.0136,.022)}
    put(new T.CylinderGeometry(.0058,.0062,.05,10),mt,0,.040,-.006);
  }else{const wd=type=='wedge',s=new T.Shape(),k=[1,.94,1.06][d.f];s.moveTo(-.006,0);s.lineTo(.064*k,-.002);s.quadraticCurveTo(.088*k,.004,.085*k,.032);s.quadraticCurveTo(.081*k,(wd?.070:.063)*k,.066*k,(wd?.064:.058)*k);s.lineTo(.004,.030);s.closePath();
    const ge=new T.ExtrudeGeometry(s,{depth:d.f==1?.006:.009,bevelEnabled:true,bevelSize:.0018,bevelThickness:.0018,bevelSegments:3});ge.rotateY(-Math.PI/2);const q=put(ge,metal(d.m,wd?.34:.20),0,0,0);q.rotation.z=wd?.9:.5;
    const inn=(ge,mt,x)=>{const m=new T.Mesh(ge,mt);m.position.x=x;q.add(m);return m};for(let i=0;i<8;i++)inn(new T.BoxGeometry(.0008,.0007,.050*k),metal('#20242a',.7,.2),.0022).position.set(.0022,.008+i*.0050,.036*k+i*.0012);
    // dos : cavité, médaillon de couleur
    const cv=new T.Shape();cv.moveTo(.012,.008);cv.lineTo(.068*k,.007);cv.lineTo(.072*k,.034);cv.lineTo(.018,.026);cv.closePath();const cg=new T.ExtrudeGeometry(cv,{depth:.001,bevelEnabled:false});cg.rotateY(-Math.PI/2);if(d.f!=1)inn(cg,metal(d.c,.5,.4),-(d.f==1?.0088:.0116));const md=new T.CylinderGeometry(.0062,.0062,.0016,18);md.rotateZ(Math.PI/2);inn(md,metal(d.a,.3,.6),0).position.set(d.f==1?-.0086:-.0126,.017,.034*k);
    put(new T.CylinderGeometry(.0065,.0078,.062,12),metal(d.m,.2),0,.028,0);put(new T.CylinderGeometry(.0082,.0082,.010,12),metal(d.a,.3),0,.062,0);
  }
  g.userData={L,type};return g;
}
export class Golfer{
  static async create(sex='male',look={},half=false){return new Golfer(await loadBody(sex),sex,look,half)}
  constructor(body,sex,look,half){
    this.sex=sex;const{info,geo,ps}=body;this.B={};this.bones=info.bones.map((n,i)=>{const b=new T.Bone();b.name=n;this.B[n]=i;return b});
    this.J=info.joints.map(j=>V(...j));this.par=info.parent;
    this.root=new T.Group();
    info.bones.forEach((n,i)=>{const p=info.parent[i];if(p<0){this.bones[i].position.copy(this.J[i]);this.root.add(this.bones[i])}else{this.bones[i].position.copy(this.J[i]).sub(this.J[p]);this.bones[p].add(this.bones[i])}});
    const g=this.geo=geo.clone();g.setAttribute('color',new T.BufferAttribute(new Uint8Array(ps.length/2*3),3,true));this.ix=body.ix;this.info=info;this.sc=half?.5:1;
    this.ps=ps;this.mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.80,metalness:0,side:T.DoubleSide});
    this.mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vR;float hh(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}float h3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>','#include <color_fragment>\nfloat ckl=step(vMapUv.x,.99);float fo=h3(vR*vec3(11.,6.,11.))*.6+h3(vR*vec3(30.,13.,30.))*.4;float nd=exp(-length(vViewPosition)*.30);vec2 wv=vMapUv*vec2(2048.,1024.);float tw=sin((wv.x+wv.y)*2.1)*.5+.5;diffuseColor.rgb*=mix(1.,.90+.20*fo,ckl)*(1.-ckl*nd*.10*tw);')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 q=vR*vec3(13.,8.,13.);float a=h3(q);vec3 gn=vec3(h3(q+vec3(.35,0.,0.))-a,h3(q+vec3(0.,.35,0.))-a,h3(q+vec3(0.,0.,.35))-a);normal=normalize(normal-gn*.42*ckl);}')
      .replace('#include <opaque_fragment>','{vec3 e=normalize(vViewPosition);outgoingLight+=diffuseColor.rgb*vec3(.55,.68,.85)*pow(1.-max(dot(normalize(normal),e),0.),3.)*.40;}\n#include <opaque_fragment>')};
    this.mesh=new T.SkinnedMesh(g,this.mat);this.mesh.castShadow=true;this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;
    this.root.add(this.mesh);this.root.updateMatrixWorld(true);this.mesh.bind(new T.Skeleton(this.bones));
    this.wq=info.bones.map(()=>Q());this.wp=this.J.map(j=>j.clone());
    this.k=this.J[this.B.hips].y/.93; // échelle des poses selon la taille
    this.setLook(look);this.P=new Float32Array(NP);this.P2=new Float32Array(NP);
    this.hand={L:this.grip('L'),R:this.grip('R')};
    this.club=null;this.putt=false;this.setClub(makeClub('iron'));this.pose(0);
  }
  setLook(l){
    const k=this.look={...LOOK,...this.look,...l},c=new T.Color(),cols=PARTS.map(p=>{c.set(k[p]||'#ffffff');return[c.r,c.g,c.b]}),a=this.geo.attributes.color;c.set(k.hatC2);cols[13]=[c.r,c.g,c.b];c.set(k.hatC);cols[5]=[c.r,c.g,c.b];
    for(let i=0;i<a.count;i++){const q=cols[this.ps[i*2]],s=this.ps[i*2+1]/200;a.setXYZ(i,q[0]*s,q[1]*s,q[2]*s)}a.needsUpdate=true;
    // morceaux portés
    const G=this.info.grp,use=['base',k.top,k.top=='long'?'montant':'col',k.hat,k.bot];if(k.top!='long')use.push('bras');if(k.bot!='pantalon')use.push('jambes');if(k.bot=='jupe')use.push('cuisses');
    const n=use.reduce((s,g)=>s+G[g][1],0),ix=new Uint16Array(n);let o=0;for(const g of use){ix.set(this.ix.subarray(G[g][0],G[g][0]+G[g][1]),o);o+=G[g][1]}this.geo.setIndex(new T.BufferAttribute(ix,1));
    const t=new T.CanvasTexture(atlas(k,this.info.lm,this.sc));t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(this.mat.map)this.mat.map.dispose();this.mat.map=t;this.mat.needsUpdate=true}
  // Prise : on place le manche en diagonale dans la paume, puis chaque phalange se referme jusqu'à le toucher
  grip(s){
    const J=this.J,B=this.B,at=n=>J[B[n+s]],tip=k=>V(...this.info.kn[s].tip[k]),W=at('hand'),z=this.sex=='male'?1:.92,R0=.0126,rf=.0082*z;
    const I=at('f2a'),P=at('f5a'),a=at('f3a').clone().add(at('f4a')).multiplyScalar(.5).sub(W);const len=a.length();a.normalize();
    const k=I.clone().sub(P);k.addScaledVector(a,-k.dot(a)).normalize();const n=V().crossVectors(a,k);if(tip(3).sub(at('f3a')).dot(n)<0)n.negate();
    const p1=I.clone().addScaledVector(a,(s=='L'?.015:.021)*z).addScaledVector(n,R0+rf+.004),p2=P.clone().addScaledVector(a,(s=='L'?-.022:-.013)*z).addScaledVector(n,R0+rf+.0065),Dh=p1.clone().sub(p2).normalize();
    const mid=I.clone().add(P).multiplyScalar(.5),Gh=p1.clone().addScaledVector(Dh,mid.sub(p1).dot(Dh)),nh=n.clone().addScaledVector(Dh,-n.dot(Dh)).normalize();
    // distance d'un segment à l'axe du manche
    const dist=(u,v)=>{let m=9;for(let i=0;i<=8;i++){const q=u.clone().lerp(v,i/8).sub(p1);m=Math.min(m,q.addScaledVector(Dh,-q.dot(Dh)).length())}return m},fing={},q=Q();
    for(const f of[2,3,4,5]){const X=[at(`f${f}a`),at(`f${f}b`),at(`f${f}c`),tip(f)],ax=V().crossVectors(X[1].clone().sub(X[0]).normalize(),n).normalize(),r=rf*(f==5?.86:1);let base=X[0].clone(),cum=0;
      for(let j=0;j<3;j++){const seg=X[j+1].clone().sub(X[j]);let best=0,bd=9,hit=null;const mn=[6,34,24][j],mx=[92,106,74][j];for(let g=mn;g<=mx;g+=1.5){const e=base.clone().add(seg.clone().applyAxisAngle(ax,(cum+g)*R)),d=dist(base.clone().lerp(e,.45),e);if(d<=R0+r-.0008){hit=g;break}if(d<bd){bd=d;best=g}}
        const g=hit??best;cum+=g;fing[`f${f}${'abc'[j]}`]=Q().setFromAxisAngle(ax,g*R);base.add(seg.applyAxisAngle(ax,cum*R))}}
    // pouce : couché sur le manche, par petites rotations successives
    const X=[at('t1'),at('t2'),at('t3'),tip(1)],on=p1.clone().addScaledVector(Dh,(s=='L'?.016:.010)*z),sd=at('t2').clone().sub(on);sd.addScaledVector(Dh,-sd.dot(Dh)).normalize().addScaledVector(nh,-.55).normalize();const tgt=on.clone().addScaledVector(sd,R0+rf+.001),loc=[Q(),Q(),Q()];
    const fk=()=>{const w=[Q().copy(loc[0])];w.push(w[0].clone().multiply(loc[1]));w.push(w[1].clone().multiply(loc[2]));const p=[X[0].clone()];for(let i=0;i<3;i++)p.push(X[i+1].clone().sub(X[i]).applyQuaternion(w[i]).add(p[i]));return{w,p}};
    for(let it=0;it<26;it++)for(let j=2;j>=0;j--){const{w,p}=fk(),e=p[3].clone().sub(p[j]).normalize(),g=tgt.clone().sub(p[j]).normalize();q.setFromUnitVectors(e,g);const par=j?w[j-1]:Q(),d=par.clone().invert().multiply(q).multiply(par);const nl=d.multiply(loc[j]);loc[j].slerp(nl,.35);const lim=[.95,.70,.75][j],an=2*Math.acos(Math.min(1,Math.abs(loc[j].w)));if(an>lim)loc[j].slerp(Q(),1-lim/an)}
    loc.forEach((l,i)=>fing['t'+(i+1)]=l);
    const pa=a.clone().addScaledVector(Dh,-a.dot(Dh)).normalize(),sg=Math.sign(V().crossVectors(pa,Dh).dot(nh));
    return{a,Dh,nh,sg,off:Gh.sub(W),rest:frameQ(Dh,nh).invert(),fing}
  }
  setClub(c){if(this.club)this.root.remove(this.club);this.club=c;this.root.add(c);this.type=c.userData.type;this.putt=this.type=='putter';this.L=c.userData.L;
    this.ballX={driver:.17,wood:.12,iron:.04,wedge:0,putter:.05}[this.type]*this.k;
    this.stance={driver:.255,wood:.235,iron:.20,wedge:.165,putter:.14}[this.type]*this.k;
    this.handY={driver:.83,wood:.80,iron:.765,wedge:.745,putter:.71}[this.type]*this.k;
    this.handZ={driver:.44,wood:.41,iron:.36,wedge:.34,putter:.27}[this.type]*this.k;
    const l=this.L-.10;this.ballZ=this.handZ+Math.sqrt(l*l-(this.handY-.02)**2);
    return this}
  ball(){return V(this.ballX,0,this.ballZ+.03)}
  setW(i,q){this.wq[i].copy(q);const p=this.par[i];if(p>=0)this.bones[i].quaternion.copy(this.wq[p]).invert().multiply(q);else this.bones[i].quaternion.copy(q);
    if(p>=0)this.wp[i].copy(this.J[i]).sub(this.J[p]).applyQuaternion(this.wq[p]).add(this.wp[p])}
  // u : 0 adresse → 1 sommet → 2 impact → 3 finition ; top : ampleur de la montée (0..1)
  pose(u,top=1,breath=0){
    const P=keys(u,this.P),k=this.k,B=this.B;
    if(this.putt)return this.posePutt(u,top,breath);
    if(top<1&&u>1){ // élan partiel : on part de la hauteur atteinte et on finit moins haut
      const A=keys(top,this.P2),t=Math.min(1,(u-1)/.8),s=t*t*(3-2*t);
      if(u>2){keys(2+(u-2)*(.35+.65*top),this.P)}
      for(let j=0;j<NP;j++)P[j]=A[j]*(1-s)+P[j]*s;
    }
    const H=V(P[7],P[8],P[9]).multiplyScalar(k),D=V(P[10],P[11],P[12]);
    // bas de l'élan : ajuste les mains et le manche au bâton choisi
    const low=Math.max(0,1-Math.abs(u<1?u:u-2)/.45),dl=low*low*(3-2*low);
    H.y+=(this.handY-.765*k)*dl;H.z+=(this.handZ-.36*k)*dl;
    if(dl>0){const tx=this.ballX-.03+(u>1?(u-2)*1.6:-u*1.2),b=V(tx,.02,this.ballZ).sub(H).normalize();D.normalize().lerp(b,u>1?Math.max(0,1-Math.abs(u-2)/.13):Math.max(0,1-u/.2))}
    D.normalize();this.aim=u<.02||Math.abs(u-2)<.02;
    this.solve(P,H,D,u,breath);
  }
  posePutt(u,top,breath){
    const a=u<=1?-u*top:u<=2?-top*(1-(u-1)*(u-1)):top*.95*Math.sin(Math.min(1,u-2)*Math.PI/2),th=a*.42,k=this.k,P=this.P.fill(0);this.aim=false;
    P[1]=-.03;P[2]=-.10;P[5]=44;P[4]=a*4;P[14]=u>2.6?(u-2.6)*1.2:0;
    const pv=V(0,1.28*k,this.handZ),c=Math.cos(th),s=Math.sin(th);
    const rot=v=>V(v.x*c-v.y*s,v.x*s+v.y*c,v.z),H0=V(.01,this.handY,this.handZ),D0=V(this.ballX,.02,this.ballZ).sub(H0).normalize();
    this.solve(P,rot(H0.sub(pv)).add(pv),rot(D0),u,breath);
  }
  solve(P,H,D,u,breath){
    const B=this.B,k=this.k,q=Q(),e=new T.Euler(),J=this.J,wp=this.wp,wq=this.wq;
    const bend=P[5]*R,side=P[6]*R,tilt=new T.Quaternion().setFromEuler(e.set(bend*.5,0,side*.35,'XYZ')),Yax=V(0,1,0);
    const yaw=a=>new T.Quaternion().setFromAxisAngle(Yax,a*R);
    // bassin
    const h=B.hips;wp[h].set(P[0]*k,J[h].y+P[1]*k,P[2]*k+J[h].z);this.bones[h].position.copy(wp[h]);
    this.setW(h,q.copy(tilt).multiply(yaw(P[3])));
    const full=new T.Quaternion().setFromEuler(e.set(bend+breath*.01,0,side,'XYZ')),half=new T.Quaternion();
    for(const[n,f]of[['spineA',.3],['spineB',.65],['chest',1]]){half.copy(tilt).slerp(full,f);this.setW(B[n],q.copy(half).multiply(yaw(P[3]+(P[4]-P[3])*f)))}
    // tête : regarde la balle, puis suit la balle vers la cible
    const lk=P[14],hd=B.head;
    const hx=wp[B.chest].clone();const toBall=V(this.ballX,.0,this.ballZ).sub(V(hx.x,1.5*k,hx.z)).normalize(),toT=V(1,.10,.12).normalize();
    const look=toBall.lerp(toT,lk).normalize(),up=V(0,1,0).applyQuaternion(full).lerp(V(0,1,0),lk*.7).normalize();
    const m=new T.Matrix4(),zz=look.clone().applyAxisAngle(V(1,0,0),-.42*(1-lk)),xx=V().crossVectors(up,zz).normalize(),yy=V().crossVectors(zz,xx);
    const hq=Q().setFromRotationMatrix(m.makeBasis(xx,yy,zz));
    this.setW(B.neck,q.copy(wq[B.chest]).slerp(hq,.5));this.setW(hd,hq);
    // mains sur le manche
    const lead=u<2.3;let G=H.clone();
    const sh={};
    const clav=()=>{for(const s of'LR'){const i=B['clav'+s];this.setW(i,wq[B.chest]);const a=B['arm'+s];wp[a].copy(J[a]).sub(J[i]).applyQuaternion(wq[i]).add(wp[i]);
      const d0=wp[a].clone().sub(wp[i]).normalize(),d1=G.clone().sub(wp[i]).normalize(),r=Q().setFromUnitVectors(d0,d1);q.identity().slerp(r,.20).multiply(wq[i]);this.setW(i,q);
      wp[a].copy(J[a]).sub(J[i]).applyQuaternion(wq[i]).add(wp[i]);sh[s]=wp[a]}};
    clav();
    const la=J[B.armL].distanceTo(J[B.foreL]),lb=J[B.foreL].distanceTo(J[B.handL]);
    const elbow=(s,w)=>{const sg=s=='L'?1:-1,back=V(0,0,-1).applyQuaternion(wq[B.chest]),out=V(sg,0,0).applyQuaternion(wq[B.chest]),pole=V(0,-1,0).addScaledVector(out,this.putt?.75:.32).addScaledVector(back,.35),d=w.clone().sub(sh[s]),l=Math.min(d.length(),(la+lb)*.9995);d.normalize();const p=pole.addScaledVector(d,-pole.dot(d)).normalize(),c=(la*la+l*l-lb*lb)/(2*la*l);return sh[s].clone().addScaledVector(d,la*c).addScaledVector(p,la*Math.sqrt(Math.max(0,1-c*c)))};
    const solveHand=(s,g)=>{ // la main est soudée au manche ; elle tourne juste assez autour pour que le poignet reste naturel
      const hh=this.hand[s];let N=V(),hq,w=g.clone(),fore=g.clone().sub(sh[s]).normalize();
      for(let it=0;it<3;it++){
        if(it)fore=w.clone().sub(elbow(s,w)).normalize();
        if(s=='R')N.copy(this.nL).negate();
        else{const pr=fore.clone().addScaledVector(D,-fore.dot(D));if(pr.lengthSq()>1e-6)pr.normalize();else pr.set(0,-.5,-.85);N.crossVectors(pr,D).multiplyScalar(hh.sg);
          const k=this.putt?1:Math.max(0,1-Math.abs(u<1?u:u-2)/.5),sq=V(-1,0,0);sq.addScaledVector(D,-sq.dot(D));if(k>0&&sq.lengthSq()>.05)N.lerp(sq.normalize(),k*k*(3-2*k));N.normalize()}
        hq=frameQ(D,N).multiply(hh.rest);const a=hh.a.clone().applyQuaternion(hq),ap=a.clone().addScaledVector(D,-a.dot(D)),y=fore.dot(V().crossVectors(D,ap)),x=fore.dot(ap),m=Math.hypot(x,y);
        const r=Math.atan2(y,x)*Math.min(1,m*3.2),lim=s=='L'?.62:.95,ro=lim*Math.tanh(r*(s=='L'?.55:.85)/lim);
        q.setFromAxisAngle(D,ro);hq=q.clone().multiply(hq);N.applyQuaternion(q);w=g.clone().sub(hh.off.clone().applyQuaternion(hq))}
      if(s=='L')this.nL=N.clone();return{hq,w,n:N}};
    const gl=()=>G.clone().addScaledVector(D,-.044),gr=()=>G.clone().addScaledVector(D,.036);
    // bras avant presque droit de l'adresse jusqu'après l'impact
    for(let it=0;it<4;it++){
      const L=solveHand('L',gl()),v=L.w.clone().sub(sh.L),d=v.length(),mx=(la+lb)*.992,mn=this.putt?0:(la+lb)*(u<1.02?.965-.02*Math.max(0,u-.6):u<2.25?.975:0);
      const w=T.MathUtils.clamp(d,mn,mx);G.addScaledVector(v.normalize(),w-d);
      const Rr=solveHand('R',gr()),v2=Rr.w.clone().sub(sh.R),d2=v2.length();if(d2>mx)G.addScaledVector(v2.normalize(),(mx-d2)*.7);
      if(this.aim)D.copy(V(this.ballX-.03,.02,this.ballZ).sub(G)).normalize();
    }
    for(const s of'LR'){
      const S=solveHand(s,s=='L'?gl():gr()),A=B['arm'+s],F=B['fore'+s],W=B['twist'+s],Hn=B['hand'+s],sg=s=='L'?1:-1;
      const back=V(0,0,-1).applyQuaternion(wq[B.chest]),out=V(sg,0,0).applyQuaternion(wq[B.chest]);
      const pole=V(0,-1,0).addScaledVector(out,this.putt?.75:.32).addScaledVector(back,.35).normalize();
      this.limb(A,F,Hn,S.w,pole,V(0,0,-1),V(0,-.35,-1));
      // torsion de l'avant-bras répartie
      const ax=J[Hn].clone().sub(J[F]).normalize(),rel=wq[F].clone().invert().multiply(S.hq),pj=ax.x*rel.x+ax.y*rel.y+ax.z*rel.z;let an=2*Math.atan2(pj,rel.w);if(an>Math.PI)an-=2*Math.PI;if(an<-Math.PI)an+=2*Math.PI;
      this.setW(F,q.copy(wq[F]).multiply(new T.Quaternion().setFromAxisAngle(ax,an*.25)));
      this.setW(W,q.copy(wq[F]).multiply(new T.Quaternion().setFromAxisAngle(ax,an*.45)));this.setW(Hn,S.hq);
      const F_=this.hand[s].fing;for(const n in F_)this.bones[B[n+s]].quaternion.copy(F_[n]);
    }
    // bâton : la face suit la main avant
    const nl=this.nL.clone().negate();nl.addScaledVector(D,-nl.dot(D)).normalize();
    if(u<.35||Math.abs(u-2)<.3){const sq=V(1,0,0);sq.addScaledVector(D,-sq.dot(D)).normalize();nl.lerp(sq,u<.35?1-u/.35:1-Math.abs(u-2)/.3).normalize()}
    const yd=D.clone().negate(),zd=V().crossVectors(nl,yd);this.club.quaternion.setFromRotationMatrix(m.makeBasis(nl,yd,zd));
    this.club.position.copy(G).addScaledVector(D,-.10);this.G=G;this.D=D;
    // jambes
    const lift=P[13];
    for(const s of'LR'){
      const sg=s=='L'?1:-1,Th=B['thigh'+s],Sh=B['shin'+s],Ft=B['foot'+s],To=B['toe'+s],ya=s=='L'?20+Math.max(0,P[3]-60)*.35:-8+lift*52,yq=yaw(ya);
      const an=J[Ft].clone(),toe=J[To].clone(),off=toe.clone().sub(an).applyQuaternion(yaw(ya-(s=='L'?0:0)));
      const base=V(sg*this.stance,an.y,0),tp=base.clone().add(toe.clone().sub(an).applyQuaternion(yaw(s=='L'?20:-8)));
      const pitch=s=='R'?lift*58*R:0,fq=yq.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),pitch));
      const ank=s=='R'?tp.clone().sub(toe.clone().sub(an).applyQuaternion(fq)):base;
      this.setW(Th,wq[h]);
      const fwd=V(0,0,1).applyQuaternion(yq).lerp(V(0,0,1).applyQuaternion(wq[h]),.35).normalize();
      this.limb(Th,Sh,Ft,ank,fwd,V(0,0,1),V(0,0,1));this.setW(Ft,fq);this.setW(To,yq);
    }
  }
  // IK à deux os : A (racine) → M → E vers la cible
  limb(A,M,E,target,pole,ra,rb){
    const J=this.J,wp=this.wp,a=J[A].distanceTo(J[M]),b=J[M].distanceTo(J[E]),p=this.par[A];
    wp[A].copy(J[A]).sub(J[p]).applyQuaternion(this.wq[p]).add(wp[p]);
    const d=target.clone().sub(wp[A]);let L=Math.min(d.length(),(a+b)*.9995);d.normalize();
    const pp=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),c=(a*a+L*L-b*b)/(2*a*L),s=Math.sqrt(Math.max(0,1-c*c));
    const mid=d.clone().multiplyScalar(c).addScaledVector(pp,s),mp=wp[A].clone().addScaledVector(mid,a),e2=wp[A].clone().addScaledVector(d,L).sub(mp);
    const d1=J[M].clone().sub(J[A]),d2=J[E].clone().sub(J[M]);
    this.setW(A,frameQ(mid,pp).multiply(frameQ(d1,ra).invert()));this.setW(M,frameQ(e2,pp).multiply(frameQ(d2,ra).invert()));
  }
}
// Déroulement de l'élan dans le temps à partir du sommet (t en secondes) → u
export const IMPACT=.30;
export function swingU(t,putt,tempo=1){
  if(putt){const i=.34;return t<i?1+t/i:2+Math.min(1,(t-i)/.55)}
  if(t<IMPACT){const x=t/IMPACT;return 1+Math.pow(x,1.45)}
  const x=Math.min(1,(t-IMPACT)/.75);return 2+1-Math.pow(1-x,2.3);
}
