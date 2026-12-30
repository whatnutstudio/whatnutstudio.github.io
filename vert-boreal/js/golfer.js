// Golfeur : corps (MakeHuman, CC0) + squelette + élan complet calculé par poses clés et IK.
// Repère du golfeur : +Z vers la balle, +X vers la cible, +Y en haut.
import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),R=Math.PI/180;
const cache={};
export async function loadBody(sex){
  if(cache[sex])return cache[sex];
  const b=await (await fetch(`./data/${sex}.bin`)).arrayBuffer(),n=new DataView(b).getUint32(0,true);
  const info=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));let o=4+n;const nv=info.nv;
  const q=new Int16Array(b,o,nv*3);o+=nv*6;o+=(4-o%4)%4;
  const si=new Uint8Array(b,o,nv*4);o+=nv*4;const sw=new Uint8Array(b,o,nv*4);o+=nv*4;
  const ps=new Uint8Array(b,o,nv*2);o+=nv*2;o+=(4-o%4)%4;const ix=new Uint16Array(b,o,info.ni);
  const pos=new Float32Array(nv*3);for(let i=0;i<pos.length;i++)pos[i]=q[i]/16000;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
  g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4,true));
  g.setIndex(new T.BufferAttribute(ix,1));g.computeVertexNormals();
  return cache[sex]={info,geo:g,ps};
}
const PARTS=['skin','polo','pant','shoe','sole','cap','hair','belt','glove','eye','iris','lip','brow','trim'];
export const LOOK={skin:'#d29a78',polo:'#1f6f5c',pant:'#d8cdb8',shoe:'#f3f3f1',sole:'#3b3f45',cap:'#f4f4f2',hair:'#4a3020',belt:'#5a3a22',glove:'#f7f7f5',eye:'#e9e6e0',iris:'#4a6a7a',lip:'#b5705c',brow:'#4a3020',trim:'#f0ede4'};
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
export function makeClub(type,color='#c8ced4'){
  // origine = bout du manche ; -Y vers la tête ; +X face vers la cible ; +Z la pointe
  const L={driver:1.13,wood:1.06,iron:.94,wedge:.90,putter:.87}[type],g=new T.Group(),lie={driver:.60,wood:.58,iron:.56,wedge:.55,putter:.42}[type];
  const add=(geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;g.add(m);return m};
  add(new T.CylinderGeometry(.0135,.0105,.27,10),new T.MeshStandardMaterial({color:'#17191c',roughness:.95}),0,-.135);
  add(new T.CylinderGeometry(.0072,.0048,L-.27,8),type=='driver'||type=='wood'?metal('#20242b',.3,.4):metal('#d5dade',.18),0,-(L+.27)/2);
  const h=new T.Group();h.position.y=-L;h.rotation.x=lie;g.add(h);
  const put=(geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;h.add(m);return m};
  if(type=='driver'||type=='wood'){
    const s=type=='driver'?1:.78,ge=new T.SphereGeometry(.058,24,16),p=ge.attributes.position;
    for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(x>.036)x=.036+(x-.036)*.15;y*=y>0?.62:.38;p.setXYZ(i,(x-.02)*s,(y+.018)*s,(z*1.02+.05)*s)}
    ge.computeVertexNormals();put(ge,metal('#14181f',.16,.5),0,0,0);
    put(new T.BoxGeometry(.003,.040*s,.075*s),metal(color,.3),.0185*s,.017*s,.05*s);
    put(new T.CylinderGeometry(.008,.010,.05,10),metal('#14181f'),0,.03,.004);
  }else if(type=='putter'){
    put(new T.BoxGeometry(.030,.026,.115),metal(color,.25),-.008,.013,.022);put(new T.BoxGeometry(.05,.012,.05),metal('#23272d',.4),-.038,.007,.022);
    put(new T.BoxGeometry(.055,.002,.003),new T.MeshBasicMaterial({color:'#fff'}),-.03,.0145,.022);
  }else{
    const s=new T.Shape();s.moveTo(-.006,.0);s.lineTo(.066,.0);s.quadraticCurveTo(.086,.006,.083,.03);s.quadraticCurveTo(.080,.062,.066,.058);s.lineTo(.004,.030);s.closePath();
    const ge=new T.ExtrudeGeometry(s,{depth:.010,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:2});ge.rotateY(-Math.PI/2);
    const m=put(ge,metal(color,.22),0,0,0);m.rotation.z=type=='wedge'?.9:.5;
    put(new T.CylinderGeometry(.0065,.0075,.06,10),metal(color,.22),0,.028,0);
  }
  g.userData={L,type};return g;
}
export class Golfer{
  static async create(sex='male',look={}){return new Golfer(await loadBody(sex),sex,look)}
  constructor(body,sex,look){
    this.sex=sex;const{info,geo,ps}=body;this.B={};this.bones=info.bones.map((n,i)=>{const b=new T.Bone();b.name=n;this.B[n]=i;return b});
    this.J=info.joints.map(j=>V(...j));this.par=info.parent;
    this.root=new T.Group();
    info.bones.forEach((n,i)=>{const p=info.parent[i];if(p<0){this.bones[i].position.copy(this.J[i]);this.root.add(this.bones[i])}else{this.bones[i].position.copy(this.J[i]).sub(this.J[p]);this.bones[p].add(this.bones[i])}});
    const g=this.geo=geo.clone();g.setAttribute('color',new T.BufferAttribute(new Uint8Array(ps.length/2*3),3,true));
    this.ps=ps;this.mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0,side:T.DoubleSide});
    this.mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vR;float h3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=vec4(0.,1.,57.,113.);vec4 n=i.x+i.y*57.+i.z*113.+a.xxzz*0.+vec4(0.,1.,57.,58.);vec4 q=fract(sin(n)*43758.5),r=fract(sin(n+113.)*43758.5);vec4 m=mix(q,r,f.z);return mix(mix(m.x,m.y,f.x),mix(m.z,m.w,f.x),f.y);}`)
      .replace('#include <color_fragment>','#include <color_fragment>\nfloat fo=h3(vR*vec3(9.,5.,9.))*.6+h3(vR*vec3(26.,11.,26.))*.4;float wv=sin(vR.y*1500.)*sin((vR.x+vR.z)*1500.);float nd=exp(-length(vViewPosition)*.35);diffuseColor.rgb*=.84+.30*fo+wv*.05*nd;')
      .replace('#include <opaque_fragment>','{vec3 e=normalize(vViewPosition);outgoingLight+=diffuseColor.rgb*vec3(.55,.68,.85)*pow(1.-max(dot(normalize(normal),e),0.),3.)*.55;}\n#include <opaque_fragment>')};
    this.mesh=new T.SkinnedMesh(g,this.mat);this.mesh.castShadow=true;this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;
    this.root.add(this.mesh);this.root.updateMatrixWorld(true);this.mesh.bind(new T.Skeleton(this.bones));
    this.wq=info.bones.map(()=>Q());this.wp=this.J.map(j=>j.clone());
    this.k=this.J[this.B.hips].y/.93; // échelle des poses selon la taille
    this.setLook(look);this.P=new Float32Array(NP);this.P2=new Float32Array(NP);
    this.hand={};for(const s of'LR'){
      const w=this.J[this.B['hand'+s]],f=this.J[this.B['fingA'+s]],th=this.J[this.B['thumbA'+s]],fc=this.J[this.B['fingC'+s]];
      const a=f.clone().sub(w),len=a.length();a.normalize();const kn=info.kn[s].map(v=>V(...v)),k=kn[0].clone().sub(kn[1]);k.addScaledVector(a,-k.dot(a)).normalize();
      const n=V().crossVectors(a,k);if(fc.clone().sub(f).dot(n)<0)n.negate();
      this.hand[s]={a,k,n,len,sg:Math.sign(V().crossVectors(a,k).dot(n)),rest:frameQ(a,k).invert(),curl:V().crossVectors(a,n).normalize(),thumb:kn[2].clone().sub(th).normalize()};
    }
    this.club=null;this.putt=false;this.setClub(makeClub('iron'));this.pose(0);
  }
  setLook(l){
    this.look={...LOOK,...this.look,...l};const c=new T.Color(),cols=PARTS.map(p=>{c.set(this.look[p]);return[c.r,c.g,c.b]}),a=this.geo.attributes.color;
    for(let i=0;i<a.count;i++){const q=cols[this.ps[i*2]],s=this.ps[i*2+1]/200;a.setXYZ(i,q[0]*s,q[1]*s,q[2]*s)}a.needsUpdate=true;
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
    const solveHand=(s,g)=>{ // place le poignet pour que la paume tienne le manche
      const hh=this.hand[s],fore=g.clone().sub(sh[s]).normalize();
      let al=Math.acos(T.MathUtils.clamp(fore.dot(D),-1,1)),be=T.MathUtils.clamp(al,48*R,88*R);
      const fromN=N=>V().crossVectors(D,N).multiplyScalar(hh.sg).normalize(); // doigts perpendiculaires au manche, paume selon N
      let pr;
      if(s=='R')pr=fromN(this.nL.clone().negate());
      else{pr=fore.clone().addScaledVector(D,-fore.dot(D));if(pr.lengthSq()>1e-6)pr.normalize();
        const w=this.putt?1:Math.max(0,1-Math.abs(u<1?u:u-2)/.5),sq=V(-1,0,0);sq.addScaledVector(D,-sq.dot(D));if(w>0&&sq.lengthSq()>.05)pr.lerp(fromN(sq.normalize()),w*w*(3-2*w)).normalize()}
      const a=pr.multiplyScalar(Math.sin(be)).addScaledVector(D,Math.cos(be)).normalize(),hq=frameQ(a,D).multiply(hh.rest);
      const n=hh.n.clone().applyQuaternion(hq);if(s=='L')this.nL=n.clone().addScaledVector(D,-n.dot(D)).normalize();const w=g.clone().addScaledVector(a,-hh.len*.93).addScaledVector(n,-.026);return{hq,w,a,n}};
    const gl=()=>G.clone().addScaledVector(D,-.04),gr=()=>G.clone().addScaledVector(D,.045);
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
      const c=this.hand[s].curl,cu=(n,a)=>{const i=B[n+s];this.bones[i].quaternion.setFromAxisAngle(c,a);};
      cu('fingA',1.12);cu('fingB',1.35);cu('fingC',.8);
const hh=this.hand[s],td=hh.k.clone().multiplyScalar(.72).addScaledVector(hh.a,.5).addScaledVector(hh.n,.42).normalize();
      this.bones[B['thumbA'+s]].quaternion.setFromUnitVectors(hh.thumb,td);this.bones[B['thumbB'+s]].quaternion.setFromAxisAngle(hh.curl,.2);
    }
    // bâton : la face suit la main avant
    const nl=this.hand.L.n.clone().applyQuaternion(wq[B.handL]).negate();nl.addScaledVector(D,-nl.dot(D)).normalize();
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
