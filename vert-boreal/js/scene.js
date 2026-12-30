// Tout l'affichage 3D d'un trou : terrain, gazon, sable, eau, arbres, ciel, montagnes, drapeau, balle.
import * as T from 'three';
import{rng,noise,smooth,clamp,mix}from'./course.js';
import{groundTextures,GROUND,patchLight}from'./ground.js';import{FX}from'./fx.js';import{Post}from'./post.js';
const{sin,cos,PI,min,max,floor,ceil,hypot,sqrt,abs}=Math;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tex=(c,rep,srgb=true)=>{const t=new T.CanvasTexture(c);if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
// ambiances : position du soleil, couleurs
export const MOODS=[
 {az:-62,el:30,sun:'#ffe2b8',si:4.1,sky:'#bcd6f2',gr:'#5d6b3c',hi:1.05,top:'#1f5da8',hor:'#cfe0ea',fog:.00105,cl:.62},
 {az:48,el:42,sun:'#fff0d8',si:4.2,sky:'#c2dcf7',gr:'#5d6b3c',hi:1.10,top:'#1c59a8',hor:'#cfe3ee',fog:.0009,cl:.72},
 {az:-118,el:22,sun:'#ffd09a',si:4.2,sky:'#b9cdea',gr:'#6a6a3f',hi:1.0,top:'#3568a6',hor:'#eed8bb',fog:.0013,cl:.62},
 {az:72,el:36,sun:'#ffecd0',si:4.1,sky:'#bfd8f3',gr:'#5d6b3c',hi:1.05,top:'#2362ab',hor:'#d3e3e9',fog:.0010,cl:.85},
 {az:130,el:15,sun:'#ffcb9c',si:4.2,sky:'#c0cbe8',gr:'#6b663f',hi:1.12,top:'#3c5fa2',hor:'#f4cfa6',fog:.0011,cl:.72}];
let TX=null;
function textures(){if(TX)return TX;const r=rng(5);
  // herbe : brins vus d'en haut, tuile sans couture
  const[g,x]=cv(512,512);x.fillStyle='#7d7d7d';x.fillRect(0,0,512,512);
  for(let i=0;i<15000;i++){const a=r()*512,b=r()*512,l=5+r()*9,t=-PI/2+(r()-.5)*1.7,v=(r()<.5?20+r()*70:150+r()*105)|0;x.strokeStyle=`rgba(${v},${v},${v},.8)`;x.lineWidth=.8+r()*1.1;for(const ox of[-512,0,512])for(const oy of[-512,0,512]){if(a+ox<-15||a+ox>527||b+oy<-15||b+oy>527)continue;x.beginPath();x.moveTo(a+ox,b+oy);x.lineTo(a+ox+cos(t)*l,b+oy+sin(t)*l);x.stroke()}}
  // branche d'épinette
  const[s,sx]=cv(256,256);sx.lineCap='round';sx.fillStyle='#22381f';sx.beginPath();sx.moveTo(128,252);for(const[X,Y]of[[60,190],[44,130],[70,84],[96,44],[128,8],[160,44],[186,84],[212,130],[196,190]])sx.lineTo(X,Y);sx.fill();sx.globalCompositeOperation='destination-out';for(let i=0;i<240;i++){sx.beginPath();const a=r()*256,b=r()*256;sx.ellipse(a,b,2.5,9*r()+3,(a-128)*.02,0,7);sx.fill()}sx.globalCompositeOperation='source-over';const nd=(x0,y0,a,L,d)=>{const X=x0+cos(a)*L,Y=y0+sin(a)*L;for(let i=0;i<L;i+=1.6){const q=i/L,px=x0+cos(a)*i,py=y0+sin(a)*i;for(const sg of[-1,1]){const A=a+sg*(.75+r()*.35),l=(11-q*5)*(.8+r()*.5),v=r();sx.strokeStyle=`rgb(${44+v*50|0},${70+v*56|0},${42+v*30|0})`;sx.lineWidth=1.5;sx.beginPath();sx.moveTo(px,py);sx.lineTo(px+cos(A)*l,py+sin(A)*l);sx.stroke()}}
    if(d)for(let i=1;i<9;i++){const q=i/9,l=L*.52*(1.05-q);for(const sg of[-1,1])nd(x0+cos(a)*L*q,y0+sin(a)*L*q,a+sg*.78,l,0)}};nd(128,250,-PI/2,232,1);
  // bouquet de feuilles
  const leaf=(c1,c2,round)=>{const[c,q]=cv(512,512),A=new T.Color(c1),B=new T.Color(c2);for(let b=0;b<26;b++){const a=r()*6.3,d=sqrt(r())*165,BX=256+cos(a)*d,BY=256+sin(a)*d,dp=.45+.55*(b/26);q.strokeStyle='rgba(58,44,30,.9)';q.lineWidth=3;q.beginPath();q.moveTo(256,256);q.quadraticCurveTo(256+(BX-256)*.4+(r()-.5)*40,256+(BY-256)*.6,BX,BY);q.stroke();
      for(let i=0;i<46;i++){const t=r()*6.3,e=sqrt(r())*62,X=BX+cos(t)*e,Y=BY+sin(t)*e,l=(round?9:11)+r()*7,v=r();const k=(.55+.45*dp)*(1.0+.55*r());const w=new T.Color().copy(A).lerp(B,v).convertLinearToSRGB();q.save();q.translate(X,Y);q.rotate(r()*6.3);q.fillStyle=`rgb(${min(255,w.r*255*k)|0},${min(255,w.g*255*k)|0},${min(255,w.b*255*k)|0})`;q.beginPath();if(round){q.ellipse(0,0,l,l*.62,0,0,7)}else{q.moveTo(l,0);for(let m=1;m<10;m++){const g=m/10*6.283,h=m%2?.52:1;q.lineTo(cos(g)*l*h,sin(g)*l*h*.85)}}q.fill();q.strokeStyle='rgba(255,255,220,.13)';q.lineWidth=1;q.beginPath();q.moveTo(-l*.8,0);q.lineTo(l*.9,0);q.stroke();q.restore()}}return tex(c)};
  const[bk,bx]=cv(64,256);bx.fillStyle='#d9d6cc';bx.fillRect(0,0,64,256);for(let i=0;i<60;i++){bx.fillStyle=`rgba(40,36,32,${.4+r()*.5})`;bx.fillRect(r()*64,r()*256,4+r()*22,1+r()*4)}
  const[n,nx]=cv(256,256),im=nx.createImageData(256,256);const P=(x,y,f,s)=>{const F=256/f,i=((x/f)%F+F)%F,j=((y/f)%F+F)%F,a=floor(i),b=floor(j),u=i-a,v=j-b,h=(p,q)=>{const z=sin(((p%F)*127.1+(q%F)*311.7+s*74.7))*43758.5;return z-floor(z)},U=u*u*(3-2*u),W=v*v*(3-2*v);return mix(mix(h(a,b),h(a+1,b),U),mix(h(a,b+1),h(a+1,b+1),U),W)};
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4,f=(s)=>P(x,y,64,s)*.5+P(x,y,32,s+1)*.27+P(x,y,16,s+2)*.15+P(x,y,8,s+3)*.08;im.data[k]=f(1)*255;im.data[k+1]=f(9)*255;im.data[k+2]=P(x,y,4,5)*255;im.data[k+3]=255}nx.putImageData(im,0,0);
  return TX={grass:tex(g,1,false),spruce:tex(s),birch:leaf('#3f6032','#74864a',1),maple:leaf('#355c2e','#65853f',0),bark:tex(bk,1),noise:tex(n,1,false)}}
const SKYF=`vec3 skyCol(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uTop,1.-pow(1.-h,2.6)*1.);c=mix(c,uTop,smoothstep(.0,.9,h)*.35);
 float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,1400.)*14.+pow(s,90.)*.45+pow(s,8.)*.16);return c;}`;
// ---------- arbres ----------
let TG=null;
function treeGeos(){if(TG)return TG;const r=rng(11);
  const mk=()=>({p:[],n:[],u:[],c:[],i:[]}),fin=q=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.u,2));g.setAttribute('color',new T.Float32BufferAttribute(q.c,3));g.setIndex(q.i);return g};
  const quad=(q,a,b,c,d,n,s1,s2)=>{const o=q.p.length/3;for(const[v,u,w,s]of[[a,0,0,s1],[b,1,0,s1],[c,1,1,s2],[d,0,1,s2]]){q.p.push(...v);q.n.push(...n);q.u.push(u,w);q.c.push(s,s,s)}q.i.push(o,o+1,o+2,o,o+2,o+3)};
  const trunk=(r0,r1,h,seg=7)=>{const g=new T.CylinderGeometry(r1,r0,h,seg,3,true);g.translate(0,h/2,0);return g};
  // toutes les géométries ont une hauteur de 1
  const sp=mk(),N=19;for(let k=0;k<N;k++){const y=.07+.90*Math.pow(k/N,.92),R=.215*Math.pow(1-y,.85)+.022,m=k>N-5?6:9;for(let j=0;j<m;j++){const a=(j+(k%2)*.5+r()*.35)/m*2*PI,dr=.30-.55*y+r()*.1,L=R*(.85+r()*.35),W=R*.66+.006,c=cos(a),s=sin(a),yy=y+r()*.02;
      quad(sp,[-s*W,yy-W*.12,c*W],[s*W,yy-W*.12,-c*W],[c*L+s*W,yy-dr*L-W*.18,s*L-c*W],[c*L-s*W,yy-dr*L-W*.18,s*L+c*W],[c*.72,.70,s*.72],.42,1.12)}}
  for(let j=0;j<4;j++){const a=j/4*PI,c=cos(a)*.035,s=sin(a)*.035;quad(sp,[-c,.88,-s],[c,.88,s],[c*.6,1.02,s*.6],[-c*.6,1.02,-s*.6],[0,.9,.3],.9,1.1)}
  const dec=(lobes,n,sz)=>{const q=mk(),Cy=lobes.reduce((a,l)=>a+l[1],0)/lobes.length;for(const[cx,cy,cz,rx,ry]of lobes){const m=floor(n*rx*ry/lobes.reduce((a,l)=>a+l[3]*l[4],0));for(let k=0;k<m;k++){const z=1-2*(k+.5)/m,a=k*2.39996+r()*.7,t=sqrt(1-z*z),f=.55+.47*Math.cbrt(r()),lx=cos(a)*t,ly=z,lz=sin(a)*t,px=cx+lx*rx*f,py=cy+ly*ry*f,pz=cz+lz*rx*f,S=sz*(.75+r()*.6);
      const nn=new T.Vector3(lx+cx*2.5,ly*.8+.35+(py-Cy)*1.2,lz+cz*2.5).normalize(),v=new T.Vector3(r()-.5,r()-.5,r()-.5).normalize(),e1=new T.Vector3().crossVectors(nn,v).normalize(),e2=new T.Vector3().crossVectors(nn,e1);e2.addScaledVector(nn,(r()-.5)*1.4).normalize();
      const P=(i,j)=>[px+(e1.x*i+e2.x*j)*S,py+(e1.y*i+e2.y*j)*S,pz+(e1.z*i+e2.z*j)*S],sh=(.60+.55*clamp((py-.25)/.7))*(.62+.45*f);quad(q,P(-1,-1),P(1,-1),P(1,1),P(-1,1),[nn.x,nn.y,nn.z],sh,sh)}}return fin(q)};
  return TG=[{leaf:fin(sp),trunk:trunk(.016,.003,.95),map:'spruce',bark:'#57453a'},{leaf:dec([[0,.78,0,.12,.20],[.06,.58,.05,.15,.19],[-.07,.50,-.04,.15,.18],[.03,.38,-.08,.12,.12]],128,.072),trunk:trunk(.013,.004,.85),map:'birch',bark:null},{leaf:dec([[0,.74,0,.22,.24],[.17,.58,.06,.20,.20],[-.16,.55,.10,.21,.21],[.02,.52,-.19,.20,.20],[-.05,.40,.16,.17,.14],[.12,.40,-.12,.16,.13]],176,.096),trunk:trunk(.022,.008,.7),map:'maple',bark:'#5b4a3c'}]}
const _z=new T.Vector3(0,0,1),_n=new T.Vector3();
export class Scene{
  constructor(canvas,q=1){
    const r=this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.92;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
    this.s=new T.Scene();this.cam=new T.PerspectiveCamera(46,1,.08,2600);this.t=0;this.U={uT:{value:0},uSun:{value:new T.Vector3()},uSunC:{value:new T.Color()},uTop:{value:new T.Color()},uHor:{value:new T.Color()},uCl:{value:.5},uNoise:{value:textures().noise},uGrid:{value:0},uGd:{value:new T.Vector4(1,0,0,0)},uPin:{value:new T.Vector2()},uWind:{value:new T.Vector2(1,0)}};
    this.sun=new T.DirectionalLight('#fff',3);this.sun.castShadow=true;const sh=this.sun.shadow;sh.mapSize.set(1536,1536);sh.camera.left=sh.camera.bottom=-3.4;sh.camera.right=sh.camera.top=3.4;sh.camera.near=1;sh.camera.far=30;sh.bias=-.0006;sh.normalBias=.012;sh.radius=2.5;
    this.hemi=new T.HemisphereLight('#fff','#fff',1);this.s.add(this.sun,this.sun.target,this.hemi);this.s.fog=new T.FogExp2('#fff',.001);
    this.mkSky();this.mkBall();this.fxs=new FX(this);this.post=new Post(r);this.sunS=new T.Vector3();this.rt=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,samples:0});this.vc=new T.PerspectiveCamera();this.U.uRef={value:this.rt.texture};this.U.uRM={value:new T.Matrix4()};this.U.uRy={value:-9999};this.U.uBall={value:new T.Vector3(0,-99,0)};this.q=q;this.pr=0;this.fit()}
  // qualité : 0 économique, 1 équilibrée, 2 maximale
  setQ(q){this.q=q;this.pr=0;this.fit();if(this.c)this.applyQ()}
  applyQ(){if(this.shell){this.shell.visible=this.q>0;this.shell.geometry.instanceCount=this.q>1?10:6}this.U.uRy.value=-9999}
  // l'appareil peine : on enlève un effet à la fois
  adapt(ms){if(ms<24)return;if(this.q>0){this.q--;this.applyQ();this.fit()}else if(this.pr>.72){this.pr=max(.72,this.pr*.85);this.fit()}}
  fit(){const w=innerWidth,h=innerHeight;if(!this.pr)this.pr=min(devicePixelRatio||1,[1.35,1.6,2][this.q??1]);this.r.setPixelRatio(this.pr);this.r.setSize(w,h,false);const d=this.r.domElement;if(this.post){this.post.size(d.width,d.height);this.rt.setSize(d.width>>1,d.height>>1)}this.cam.aspect=w/h;this.fov=this.cam.fov=w<h?54:40;this.cam.updateProjectionMatrix()}
  mkSky(){const U=this.U;this.sky=new T.Mesh(new T.SphereGeometry(2200,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform vec3 uSun,uSunC,uTop,uHor;uniform float uT,uCl;uniform sampler2D uNoise;varying vec3 d;${SKYF}
      float den(vec2 p){float t=uT*.0016;float a=texture2D(uNoise,p*.55+vec2(t,t*.35)).r*.48+texture2D(uNoise,p*1.25+vec2(t*1.4,-t*.3)).g*.26+texture2D(uNoise,p*2.9+vec2(t*2.,t)).r*.15+texture2D(uNoise,p*7.1-t*2.).g*.08+texture2D(uNoise,p*17.+t).r*.03;return a;}
      void main(){vec3 v=normalize(d);vec3 c=skyCol(v);if(v.y>.01){vec2 p=v.xz/(v.y+.13)*.16;float lo=.645-uCl*.22,hi=lo+.105;float a=den(p);vec2 L=uSun.xz/(uSun.y+.35)*.022;
        float o=0.;for(int i=1;i<4;i++)o+=max(0.,den(p+L*float(i))-lo);float k=smoothstep(lo,hi,a);float ed=k*(1.-k)*4.;float lit=exp(-o*6.5);float s=max(dot(v,uSun),0.);
        vec3 dark=mix(uTop,uHor,.62)*.78,li=mix(vec3(1.05,1.03,1.),uSunC*1.25,.5);vec3 cc=mix(dark,li,lit*.92+.08);cc+=uSunC*(pow(s,10.)*ed*1.3+pow(s,40.)*(1.-k)*.4);cc=mix(uHor,cc,smoothstep(.0,.22,v.y));
        c=mix(c,cc,k*.95*smoothstep(.01,.13,v.y));float ci=texture2D(uNoise,p*vec2(.35,1.5)+uT*.0006).b*texture2D(uNoise,p*.9).r;c=mix(c,vec3(1.),smoothstep(.30,.62,ci)*.20*(1.-k)*smoothstep(.1,.4,v.y));}
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));this.sky.renderOrder=-10;this.sky.frustumCulled=false;this.s.add(this.sky)}
  mkBall(){const[c,x]=cv(256,128);x.fillStyle='#808080';x.fillRect(0,0,256,128);for(let j=0;j<11;j++){const la=(j+.5)/11*PI,n=max(3,(22*sin(la))|0);for(let i=0;i<n;i++){const X=(i+(j%2)*.5)/n*256,Y=(j+.5)/11*128;x.fillStyle='#4a4a4a';for(const o of[-256,0,256]){x.beginPath();x.ellipse(X+o,Y,4.6/max(.25,sin(la)),4.6,0,0,7);x.fill()}}}
    this.ballMat=new T.MeshStandardMaterial({color:'#fbfbf8',roughness:.32,bumpMap:tex(c,0,false),bumpScale:.6});this.ball=new T.Mesh(new T.SphereGeometry(.02135,28,20),this.ballMat);this.ball.castShadow=true;this.s.add(this.ball);
    const[bc,bx]=cv(64,64),bg=bx.createRadialGradient(32,32,2,32,32,32);bg.addColorStop(0,'rgba(0,0,0,1)');bg.addColorStop(.45,'rgba(0,0,0,.8)');bg.addColorStop(1,'rgba(0,0,0,0)');bx.fillStyle=bg;bx.fillRect(0,0,64,64);
    this.blob=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:tex(bc),color:'#000',transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));this.s.add(this.blob);
    this.tee=new T.Mesh((()=>{const g=new T.LatheGeometry([[.0004,-.036],[.0022,-.024],[.0026,.010],[.0060,.020],[.0066,.0225],[.0050,.0215],[.0008,.019]].map(p=>new T.Vector2(...p)),12);return g})(),new T.MeshStandardMaterial({color:'#e8dfc8',side:T.DoubleSide,roughness:.6}));this.s.add(this.tee);
    const N=this.TN=90,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*6),3));g.setAttribute('a',new T.BufferAttribute(new Float32Array(N*2),1));const sd=new Float32Array(N*2);for(let i=0;i<N;i++){sd[i*2]=-1;sd[i*2+1]=1}g.setAttribute('sd',new T.BufferAttribute(sd,1));const ix=[];for(let i=0;i<N-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);
    this.trail=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{c:{value:new T.Color('#ffd9a0')}},vertexShader:'attribute float a,sd;varying float v,s;void main(){v=a;s=sd;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying float v,s;void main(){float r=abs(s);float core=smoothstep(.30,.05,r),gl=exp(-r*r*5.)*(1.-r);gl_FragColor=vec4((vec3(1.,.97,.90)*core*.95+c*gl*.42)*v,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));this.trail.frustumCulled=false;this.trail.visible=false;this.trail.renderOrder=3;this.s.add(this.trail);this.tp=[]}
  fx(k,p,d,f){this.fxs.fx(k,p,d,f)}
  // ---------------------------------------------------------------- construction d'un trou
  build(c,tufts=1){
    if(this.g){this.s.remove(this.g);this.g.traverse(o=>{if(o.geometry&&!o.userData.keep)o.geometry.dispose();if(o.material&&!o.userData.keep){for(const m of[].concat(o.material)){m.dispose()}}});for(const t of this.own||[])t.dispose()}
    this.own=[];this.c=c;const g=this.g=new T.Group();this.s.add(g);const M=this.m=MOODS[[0,1,1,3,2,0,3,2,4][c.i]],U=this.U,tx=textures();
    const az=M.az*PI/180,el=M.el*PI/180;U.uSun.value.set(sin(az)*cos(el),sin(el),-cos(az)*cos(el));U.uSunC.value.set(M.sun);U.uTop.value.set(M.top);U.uHor.value.set(M.hor);U.uCl.value=M.cl;
    this.sun.color.set(M.sun);this.sun.intensity=M.si;this.hemi.color.set(M.sky);this.hemi.groundColor.set(M.gr);this.hemi.intensity=M.hi;this.s.fog.color.set(M.hor);this.s.fog.density=M.fog;U.uPin.value.set(c.px,c.pz);
    this.fxs.clear();this.terrain(c,g,tx);this.water(c,g);this.trees(c,g,tx);this.mountains(c,g);this.pin(c,g);this.props(c,g);this.tuftN=tufts;this.mkTufts(g);this.life(c,g);this.tuftsAt(0,0,1);this.applyQ()}
  terrain(c,g,tx){
    const E=46,X0=floor(c.x0/2)*2-E,X1=ceil(c.x1/2)*2+E,Z0=floor(c.z0/2)*2-E,Z1=ceil(c.z1/2)*2+E,W=X1-X0,D=Z1-Z0;this.box=[X0,Z0,W,D];
    // carte des surfaces (distances signées)
    const dt=new Uint8Array(W*D*4),e=s=>clamp(.5-s/16)*255;let k=0;for(let j=0;j<D;j++)for(let i=0;i<W;i++){const x=X0+i+.5,z=Z0+j+.5;dt[k++]=e(c.fairS(x,z));dt[k++]=e(c.greenS(x,z));dt[k++]=e(c.bunkS(x,z));dt[k++]=e(c.teeS(x,z))}
    const map=new T.DataTexture(dt,W,D);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;this.own.push(map);
    // ombres des arbres cuites
    const sc=min(2,2048/D),[sh,sx]=cv(ceil(W*sc),ceil(D*sc));sx.fillStyle='#fff';sx.fillRect(0,0,sh.width,sh.height);const S=this.U.uSun.value,k2=min(2.6,1/max(.05,S.y)*hypot(S.x,S.z)),an=Math.atan2(-S.z,-S.x);
    const[sp,q]=cv(64,64),gr=q.createRadialGradient(32,32,8,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.8)');gr.addColorStop(.55,'rgba(0,0,0,.6)');gr.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=gr;q.fillRect(0,0,64,64);
    for(const t of c.trees){const px=(t.x-X0)*sc,pz=(t.z-Z0)*sc,L=t.h*k2*sc,w=t.h*(t.type==0?.24:t.type==1?.23:.34)*sc;sx.save();sx.translate(px,pz);sx.rotate(an);
      if(t.type==0){for(const[f,ww]of[[.16,1],[.38,.78],[.6,.54],[.8,.32]])sx.drawImage(sp,L*f-w*ww-L*.13,-w*ww,2*w*ww+L*.26,2*w*ww)}else{sx.drawImage(sp,L*.34-w*.2,-w,L*.62+w*.4,w*2);sx.fillStyle='rgba(0,0,0,.4)';sx.fillRect(0,-.12*sc,L*.4,.24*sc)}
      sx.globalAlpha=.7;sx.drawImage(sp,-w*.8,-w*.8,w*1.6,w*1.6);sx.restore()}
    const shT=tex(sh,0,false);shT.flipY=false;this.own.push(shT);
    // maillage principal (2 m) + pièce fine autour du vert (0,5 m)
    const nx=W/2+1,nz=D/2+1,H=new Float32Array(nx*nz),P=new Float32Array(nx*nz*3),N=new Float32Array(nx*nz*3),ix=[];
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)H[j*nx+i]=c.height(X0+i*2,Z0+j*2);
    const R=32,A0=floor((c.gx-R)/2)*2,A1=A0+64,B0=floor((c.gz-R)/2)*2,B1=B0+64;this.patch=[A0,B0,A1,B1];
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*nx+i;P[a*3]=X0+i*2;P[a*3+1]=H[a];P[a*3+2]=Z0+j*2;const l=H[j*nx+max(0,i-1)],r=H[j*nx+min(nx-1,i+1)],u=H[max(0,j-1)*nx+i],d=H[min(nz-1,j+1)*nx+i],n=1/hypot((l-r)/4,1,(u-d)/4);N[a*3]=(l-r)/4*n;N[a*3+1]=n;N[a*3+2]=(u-d)/4*n;
      if(i<nx-1&&j<nz-1){const x=X0+i*2,z=Z0+j*2;if(x>=A0&&x<A1&&z>=B0&&z<B1)continue;ix.push(a,a+nx,a+1,a+1,a+nx,a+nx+1)}}
    // relief : ce que le soleil voit, et creux assombris ; plus la distance à l'eau
    const vis=new Uint8Array(nx*nz*4),Hq=(x,z)=>{const u=clamp((x-X0)/2,0,nx-1.01),v=clamp((z-Z0)/2,0,nz-1.01),i=floor(u),j=floor(v),a=u-i,b=v-j,k=j*nx+i;return(H[k]*(1-a)+H[k+1]*a)*(1-b)+(H[k+nx]*(1-a)+H[k+nx+1]*a)*b},hl=hypot(S.x,S.z),ux=S.x/hl,uz=S.z/hl,sl=S.y/hl;
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,h=H[k],x=X0+i*2,z=Z0+j*2;let m=1;for(let d=2.5;d<95;d*=1.28){const e=(Hq(x+ux*d,z+uz*d)-h)/d;m=min(m,(sl-e)/.09+.35)}let ao=0;for(const[d,w]of[[4,.55],[10,.8],[22,.7]]){let q=0;for(let a=0;a<6;a++)q+=Hq(x+cos(a*1.047)*d,z+sin(a*1.047)*d);ao+=(q/6-h)/d*w}
      vis[k*4]=clamp(m)*255;vis[k*4+1]=clamp(1-ao*2.4,.45,1.12)/1.12*255;vis[k*4+2]=clamp(.5-c.waterS(x,z)[0]/12)*255;vis[k*4+3]=255}
    const aux=new T.DataTexture(vis,nx,nz);aux.minFilter=aux.magFilter=T.LinearFilter;aux.needsUpdate=true;this.own.push(aux);
    const mk=(P,N,ix)=>{const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(P,3));q.setAttribute('normal',new T.BufferAttribute(N,3));q.setIndex(ix.length>65535||P.length/3>65535?new T.Uint32BufferAttribute(ix,1):ix);return q};
    this.H=H;this.nx=nx;
    const m=129,P2=new Float32Array(m*m*3),N2=new Float32Array(m*m*3),i2=[],h2=new Float32Array(m*m);
    for(let j=0;j<m;j++)for(let i=0;i<m;i++){const x=A0+i*.5,z=B0+j*.5,a=j*m+i,edge=i==0||j==0||i==m-1||j==m-1;h2[a]=edge?this.gridH(x,z):c.height(x,z);const n=c.normal(x,z,.25);P2.set([x,h2[a],z],a*3);N2.set(n,a*3);if(i<m-1&&j<m-1)i2.push(a,a+m,a+1,a+1,a+m,a+m+1)}
    this.h2=h2;
    const mat=new T.MeshLambertMaterial({color:'#fff'}),U=this.U,GT=groundTextures(),UN={uMap:{value:map},uSh:{value:shT},uAux:{value:aux},uG:{value:GT.gcol},uGn:{value:GT.gnor},uSand:{value:GT.sand},uNoise:U.uNoise,uBox:{value:new T.Vector4(X0,Z0,W,D)},uGrid:U.uGrid,uGd:U.uGd,uT:U.uT,uPin:U.uPin,uSun:U.uSun,uSunC:U.uSunC,uWind:U.uWind,uBall:U.uBall};this.UN=UN;
    mat.onBeforeCompile=s=>{Object.assign(s.uniforms,UN);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vNw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vNw=normal;');
      s.fragmentShader=patchLight(s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vNw;uniform float uGrid;uniform vec4 uGd;uniform vec2 uPin;'+GROUND)
      .replace('#include <color_fragment>','float dst=length(vW-cameraPosition);diffuseColor.rgb*=ground(vW,vNw,dst);'))
      .replace('#include <opaque_fragment>',`#include <opaque_fragment>
if(uGrid>.01&&gGm>.01){float a=1.;mat2 gr=mat2(uGd.x,-uGd.y,uGd.y,uGd.x);vec2 q=gr*(vW.xz-uGd.zw)/a,f=abs(fract(q-.5)-.5)*a;float w=clamp(dst*.0011,.006,.05);vec2 L=smoothstep(w*1.7,w*.5,f);vec2 sl=gr*(vNw.xz/vNw.y);
 float ss=length(sl);vec3 hc=mix(vec3(.25,.65,1.),vec3(1.,.95,.3),smoothstep(.006,.022,ss));hc=mix(hc,vec3(1.,.22,.12),smoothstep(.022,.045,ss));
 float ph=fract(uT*.55+dot(floor(q),vec2(.37,.61)));float bd=w*2.6;vec2 mv=clamp(sl*32.,-1.,1.)*(ph-.5)*1.1;
 vec2 e=(fract(q)-.5)*a;float b1=smoothstep(bd,bd*.4,length(vec2(e.x-mv.x,min(f.y,9.))));float b2=smoothstep(bd,bd*.4,length(vec2(min(f.x,9.),e.y-mv.y)));
 float fade=sin(ph*3.1416);float A=max(L.x,L.y)*.30;gl_FragColor.rgb=mix(gl_FragColor.rgb,hc,A*uGrid*gGm);gl_FragColor.rgb=mix(gl_FragColor.rgb,hc*1.4,max(b1,b2)*fade*uGrid*gGm);}`)};
    // couches de brins autour de la balle : l'herbe a une vraie épaisseur
    const RS=34,SG=72,rad=[],sp2=[],si=[];for(let i=0;i<=RS;i++){const q=11*Math.pow(i/RS,1.7);for(let j=0;j<=SG;j++){const a=j/SG*2*PI;sp2.push(cos(a)*q,0,sin(a)*q);if(i<RS&&j<SG){const k=i*(SG+1)+j;si.push(k,k+1,k+SG+1,k+1,k+SG+2,k+SG+1)}}}
    const sge=new T.InstancedBufferGeometry();sge.setAttribute('position',new T.Float32BufferAttribute(sp2,3));sge.setAttribute('normal',new T.BufferAttribute(new Float32Array(sp2.length),3));sge.setIndex(si);const ly=new Float32Array(10);for(let i=0;i<10;i++)ly[i]=(i+1)/10;sge.setAttribute('ly',new T.InstancedBufferAttribute(ly,1));sge.instanceCount=10;this.sbase=sp2.slice();
    const sm=new T.MeshLambertMaterial({color:'#fff'});sm.onBeforeCompile=s=>{Object.assign(s.uniforms,UN);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float ly;varying vec3 vW,vNw;varying float vL;').replace('#include <begin_vertex>','vec3 transformed=position;vL=ly;vNw=normal;transformed.y+=pow(ly,1.25)*.046;vW=transformed;');
      s.fragmentShader=patchLight(s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vNw;varying float vL;uniform vec3 uBall;uniform float uGrid;'+GROUND)
      .replace('#include <color_fragment>',`float dst=length(vW-cameraPosition);float y=pow(vL,1.25)*.046;vec3 gc=ground(vW,vNw,dst);float rr=length(vW.xz-uBall.xz);gH*=smoothstep(11.,6.5,rr)*mix(.28,1.,smoothstep(.025,.11,rr));if(gH<=y*.35||gSm>.5||(uGrid>.01&&gGm>.5))discard;
      vec2 ln=(texture2D(uNoise,vW.xz*.5).rg-.5)*.05*vL+uWind*.0016*vL*vL*(1.+sin(uT*2.4+vW.x*1.3+vW.z*.9));float bl=texture2D(uGn,(vW.xz+ln)*1.9).b*.75+texture2D(uGn,(vW.zx+ln)*3.1).b*.25;
      if(bl*gH*1.55<y)discard;diffuseColor.rgb*=gc*mix(.66,1.42,clamp(y/gH,0.,1.));`))};
    const shl=this.shell=new T.Mesh(sge,sm);shl.frustumCulled=false;shl.receiveShadow=true;shl.renderOrder=1;g.add(shl);
    for(const q of[mk(P,N,ix),mk(P2,N2,i2)]){const me=new T.Mesh(q,mat);me.receiveShadow=true;g.add(me)}
  }
  gridH(x,z){const[X,Z]=this.box,nx=this.nx,u=(x-X)/2,v=(z-Z)/2,i=clamp(floor(u),0,nx-2),j=clamp(floor(v),0,this.H.length/nx-2),a=u-i,b=v-j,h=this.H,k=j*nx+i;return a+b<1?h[k]+(h[k+1]-h[k])*a+(h[k+nx]-h[k])*b:h[k+nx+1]+(h[k+nx]-h[k+nx+1])*(1-a)+(h[k+1]-h[k+nx+1])*(1-b)}
  // hauteur réellement affichée (pour poser les objets sans qu'ils flottent)
  meshH(x,z){const[a,b,c,d]=this.patch;if(x>a+.5&&x<c-.5&&z>b+.5&&z<d-.5){const u=(x-a)*2,v=(z-b)*2,i=floor(u),j=floor(v),s=u-i,t=v-j,h=this.h2,k=j*129+i;return s+t<1?h[k]+(h[k+1]-h[k])*s+(h[k+129]-h[k])*t:h[k+130]+(h[k+129]-h[k+130])*(1-s)+(h[k+1]-h[k+130])*(1-t)}return this.gridH(x,z)}
  water(c,g){const U=this.U;this.lakes=c.wt;for(const w of c.wt){let x0,x1,z0,z1;if(w.l){x0=c.x0-40;x1=c.x1+40;z0=min(...w.l.map(p=>p[1]))-14;z1=max(...w.l.map(p=>p[1]))+14}else{x0=w.x-w.rx*1.35;x1=w.x+w.rx*1.35;z0=w.z-w.rz*1.35;z1=w.z+w.rz*1.35}
      const st=w.l?1.6:2.5,P=[],A=[],I=[],id={};const v=(i,j)=>{const k=i+'_'+j;if(id[k]!==undefined)return id[k];const x=x0+i*st,z=z0+j*st;P.push(x,w.y,z);A.push(c.waterS(x,z)[0]);return id[k]=A.length-1};
      for(let i=0;i<(x1-x0)/st;i++)for(let j=0;j<(z1-z0)/st;j++){const s=c.waterS(x0+(i+.5)*st,z0+(j+.5)*st);if(s[0]<2.2&&abs(s[1]-w.y)<.01){const a=v(i,j),b=v(i+1,j),d=v(i,j+1),e=v(i+1,j+1);I.push(a,d,b,b,d,e)}}
      const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('s',new T.Float32BufferAttribute(A,1));q.setIndex(I);
      const m=new T.Mesh(q,new T.ShaderMaterial({transparent:true,uniforms:{...U,fogC:{value:this.s.fog.color},fogD:{value:this.s.fog.density},fl:{value:w.l?1:0}},vertexShader:'attribute float s;varying float vS;varying vec3 vW;void main(){vS=s;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
        fragmentShader:`uniform vec3 uSun,uSunC,uTop,uHor,fogC;uniform vec2 uWind;uniform float uT,fogD,uRy,fl;uniform mat4 uRM;uniform sampler2D uNoise,uRef;varying float vS;varying vec3 vW;${SKYF}
        vec2 wv(vec2 p,float f,vec2 v,float e){vec2 q=p*f+v*uT;float a=texture2D(uNoise,q).r;return vec2(a-texture2D(uNoise,q+vec2(e,0.)).r,a-texture2D(uNoise,q+vec2(0.,e)).r)/e;}
        void main(){vec3 V=normalize(vW-cameraPosition);float d=length(vW-cameraPosition);vec2 p=vW.xz,w=normalize(uWind+1e-3);float ws=.55+min(1.,length(uWind)*.16);if(fl>.5)w=vec2(1.,.15);
          vec2 n=wv(p,.030,-w*.012,.012)*.012+wv(p*mat2(.8,.6,-.6,.8),.085,-w*.024,.012)*.017*exp(-d*.006)+wv(p*mat2(.5,-.86,.86,.5),.27,w.yx*.045,.012)*.016*exp(-d*.022)+wv(p,.9,-w*.12,.012)*.012*exp(-d*.07);n*=ws*(1.+fl*.7);
          float cat=smoothstep(.40,.70,texture2D(uNoise,p*.008+uT*.003).g);n*=mix(.45,1.25,cat);
          vec3 N=normalize(vec3(n.x,1.,n.y));float nv=max(dot(-V,N),0.);vec3 R=reflect(V,N);R.y=abs(R.y);vec3 sk=skyCol(normalize(R));
          float tr=texture2D(uNoise,vec2(atan(R.x,R.z)*1.9,.3)).r*.10+texture2D(uNoise,vec2(atan(R.x,R.z)*9.,.7)).r*.05;sk=mix(vec3(.030,.062,.030)+uHor*.03,sk,smoothstep(tr+.05,tr+.11,R.y));
          if(abs(vW.y-uRy)<.02){vec4 q=uRM*vec4(vW,1.);vec2 u=q.xy/q.w+N.xz*vec2(.55,.9)*(1./(1.+d*.02)+.12);sk=texture2D(uRef,clamp(u,.002,.998)).rgb;}
          float F=.022+.978*pow(1.-nv,5.);F=clamp(F*1.12,0.,1.);float dep=smoothstep(.1,-6.5,vS);vec3 bed=mix(vec3(.105,.098,.052),vec3(.030,.070,.052),smoothstep(.2,-2.2,vS));bed*=.75+.5*texture2D(uNoise,p*.6+N.xz*.25).r;vec3 deep=mix(bed,vec3(.008,.030,.034),dep);
          float ca=texture2D(uNoise,p*.42+n*.5+uT*.02).r*texture2D(uNoise,p*.37-uT*.017).g;deep+=uSunC*smoothstep(.26,.42,ca)*.10*(1.-dep);
          vec3 c=mix(deep,sk,F);vec3 Hh=normalize(uSun-V);float sp=pow(max(dot(N,Hh),0.),900.)*9.+pow(max(dot(N,Hh),0.),120.)*.35;c+=uSunC*sp;
          float fo=texture2D(uNoise,p*.9+n+uT*.03).r;float e1=smoothstep(-.75,-.05,vS+(fo-.5)*.9);float lap=sin(vS*7.+uT*1.6+fo*5.)*.5+.5;c=mix(c,vec3(.62,.66,.62)*(.35+uHor*.6),e1*lap*smoothstep(.45,.65,fo)*.55);
          float f=1.-exp(-fogD*fogD*d*d);c=mix(c,fogC,f);gl_FragColor=vec4(c,mix(.30,.985,max(smoothstep(.25,-1.9,vS),F*.8)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`}));m.renderOrder=2;m.userData.water=1;g.add(m)}}
  // reflet réel du décor dans l'eau
  reflect(){const c=this.cam,L=this.lakes;if(!L||!L.length||this.q<2){this.U.uRy.value=-9999;return}let y=L[0].y,b=1e9;for(const w of L){const x=w.l?c.position.x:w.x,z=w.l?w.l[1][1]:w.z,d=hypot(x-c.position.x,z-c.position.z);if(d<b){b=d;y=w.y}}
    if(b>260||c.position.y<y+.1){this.U.uRy.value=-9999;return}if(this.U.uRy.value==y&&(this.fr=(this.fr||0)+1)%2)return;
    const v=this.vc,d=new T.Vector3();c.updateMatrixWorld();c.getWorldDirection(d);const up=new T.Vector3(0,1,0).applyQuaternion(c.quaternion);v.position.set(c.position.x,2*y-c.position.y,c.position.z);v.up.set(up.x,-up.y,up.z);v.lookAt(v.position.x+d.x,v.position.y-d.y,v.position.z+d.z);v.projectionMatrix.copy(c.projectionMatrix);v.far=c.far;v.near=c.near;v.updateMatrixWorld();v.matrixWorldInverse.copy(v.matrixWorld).invert();
    this.U.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // plan de coupe oblique : rien de ce qui est sous l'eau
    const pl=new T.Plane().setFromNormalAndCoplanarPoint(new T.Vector3(0,1,0),new T.Vector3(0,y-.05,0)).applyMatrix4(v.matrixWorldInverse),cp=new T.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),P=v.projectionMatrix.elements,q=new T.Vector4((Math.sign(cp.x)+P[8])/P[0],(Math.sign(cp.y)+P[9])/P[5],-1,(1+P[10])/P[14]);cp.multiplyScalar(2/cp.dot(q));P[2]=cp.x;P[6]=cp.y;P[10]=cp.z+1;P[14]=cp.w;v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    const hide=[this.shell,this.tu,this.trail,this.fxs.pts,this.blob,this.reeds],was=hide.map(o=>o&&o.visible);hide.forEach(o=>{if(o)o.visible=false});const ws=[];this.g.traverse(o=>{if(o.userData.water&&o.visible){o.visible=false;ws.push(o)}});const r=this.r,sa=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;r.setRenderTarget(this.rt);r.clear();r.render(this.s,v);r.setRenderTarget(null);r.shadowMap.autoUpdate=sa;hide.forEach((o,i)=>{if(o)o.visible=was[i]});ws.forEach(o=>o.visible=true);this.U.uRy.value=y}
  trees(c,g,tx){const G=treeGeos(),U=this.U,sway=(mat,k)=>{mat.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.uniforms.uSun=U.uSun;s.uniforms.uSunC=U.uSunC;s.uniforms.uWind=U.uWind;s.uniforms.uNoise=U.uNoise;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;uniform vec2 uWind;uniform sampler2D uNoise;varying float vC;').replace('#include <begin_vertex>',`vec3 transformed=position;{vec2 o=instanceMatrix[3].xz;float wl=.35+length(uWind)*.30;float gu=texture2D(uNoise,o*.004-uWind*uT*.006).r;float k=position.y*position.y*${k.toFixed(4)}*wl*(.5+gu*1.5);float ph=o.x*.7+o.y*.4;
        vec2 wd=normalize(uWind+1e-3);float sw=sin(uT*1.25+ph)+.45*sin(uT*2.7+ph*1.7)+.9*gu;transformed.x+=wd.x*sw*k;transformed.z+=wd.y*sw*k;float fl=sin(uT*(4.+wl)+ph+position.x*34.+position.y*29.)*.0030*wl;transformed+=vec3(fl,fl*.8,-fl);
        float cs=texture2D(uNoise,o*.0011+uT*.0011).r*.65+texture2D(uNoise,o*.0033+uT*.0016).g*.35;vC=mix(.50,1.,smoothstep(.36,.56,cs));}`)
        // les cartes de feuillage gardent leur normale des deux côtés
        ;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uSun,uSunC;varying float vC;').replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\nreflectedLight.directDiffuse*=vC;{vec3 sv=normalize((viewMatrix*vec4(uSun,0.)).xyz);float b=pow(max(dot(-normalize(vViewPosition),sv),0.),3.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.0,.62)*uSunC*b*.45*vC;}').replace('#include <map_fragment>','#include <map_fragment>\n{vec2 e=max(abs(dFdx(vMapUv)),abs(dFdy(vMapUv)))*(vMapUv.y>-1.?384.:256.);diffuseColor.a*=1.+max(0.,log2(max(e.x,e.y)))*.38;}').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')}};
    const mats=G.map(q=>{const m=new T.MeshLambertMaterial({map:tx[q.map],alphaTest:.4,side:T.DoubleSide,vertexColors:true,alphaToCoverage:true});sway(m,.011);return m});
    const lists=[[],[],[]],far=[[],[],[]];for(const t of c.trees)(t.near?lists:far)[t.type].push(t);
    const M=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0),p=new T.Vector3(),s=new T.Vector3(),co=new T.Color();
    G.forEach((t,k)=>{const L=lists[k];if(!L.length)return;const a=new T.InstancedMesh(t.leaf,mats[k],L.length),b=new T.InstancedMesh(t.trunk,new T.MeshLambertMaterial(t.bark?{color:t.bark}:{map:tx.bark}),L.length);
      L.forEach((e,i)=>{M.compose(p.set(e.x,e.y,e.z),q.setFromAxisAngle(Y,e.rot),s.set(e.h,e.h,e.h));a.setMatrixAt(i,M);b.setMatrixAt(i,M);const v=.82+.34*e.tint;a.setColorAt(i,co.setRGB(v*(1+.1*e.tint),v,v*.95))});a.geometry.computeBoundingSphere();a.frustumCulled=b.frustumCulled=false;a.userData.keep=b.userData.keep=true;g.add(a,b)});
    // arbres lointains : images rendues à partir des vrais arbres
    const im=this.impostors(G,mats,tx);G.forEach((t,k)=>{const L=far[k];if(!L.length)return;const ge=new T.InstancedBufferGeometry(),W=[.27,.27,.46][k];ge.setAttribute('position',new T.Float32BufferAttribute([-W,0,0,W,0,0,W,1.04,0,-W,1.04,0],3));ge.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));ge.setIndex([0,1,2,0,2,3]);
      const o=new Float32Array(L.length*4),d=new Float32Array(L.length);L.forEach((e,i)=>{o.set([e.x,e.y,e.z,e.h*(1+.1*e.tint)],i*4);d[i]=e.tint});ge.setAttribute('o',new T.InstancedBufferAttribute(o,4));ge.setAttribute('tn',new T.InstancedBufferAttribute(d,1));ge.instanceCount=L.length;
      const m=new T.Mesh(ge,new T.ShaderMaterial({uniforms:{uT:U.uT,uNoise:U.uNoise,uWind:U.uWind,m:{value:im[k]},fogC:{value:this.s.fog.color},fogD:{value:this.s.fog.density}},alphaToCoverage:true,vertexShader:'attribute vec4 o;attribute float tn;uniform float uT;uniform vec2 uWind;uniform sampler2D uNoise;varying vec2 u;varying float v,d,vC;void main(){float cs=texture2D(uNoise,o.xz*.0011+uT*.0011).r*.65+texture2D(uNoise,o.xz*.0033+uT*.0016).g*.35;vC=mix(.50,1.,smoothstep(.36,.56,cs));vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-o.xyz));float f=tn>.5?1.:-1.;vec3 p=o.xyz+r*position.x*o.w+vec3(0.,position.y*o.w,0.);p.xz+=normalize(uWind+1e-3)*sin(uT*1.2+o.x*.7+o.z*.4)*position.y*position.y*o.w*.010*(.35+length(uWind)*.3);u=vec2(uv.x*f+(f<0.?1.:0.),uv.y);v=.80+.36*tn;vec4 q=viewMatrix*vec4(p,1.);d=length(q.xyz);gl_Position=projectionMatrix*q;}',
        fragmentShader:'uniform sampler2D m;uniform vec3 fogC;uniform float fogD;varying vec2 u;varying float v,d,vC;void main(){vec4 c=texture2D(m,u);c.rgb=min(c.rgb/max(c.a,.3),vec3(.75))*vC;c.a*=1.+min(d*.004,1.4);if(c.a<.4)discard;c.rgb*=v*(.72+.4*u.y);float f=1.-exp(-fogD*fogD*d*d);gl_FragColor=vec4(mix(c.rgb,fogC,f),smoothstep(.35,.6,c.a));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));m.frustumCulled=false;g.add(m)});this.mats=mats}
  impostors(G,mats,tx){const s=new T.Scene(),l=new T.DirectionalLight(this.sun.color,this.sun.intensity);const S=this.U.uSun.value;l.position.set(S.x*.6+.25,S.y,.75);s.add(l,new T.HemisphereLight(this.hemi.color,this.hemi.groundColor,this.hemi.intensity));const r=this.r,out=[],tm=r.toneMapping,ca=new T.Color();r.getClearColor(ca);const al=r.getClearAlpha();r.toneMapping=T.NoToneMapping;r.setClearColor(0,0);
    G.forEach((t,k)=>{const W=[.27,.27,.46][k],cam=new T.OrthographicCamera(-W,W,1.04,0,.1,10);cam.position.set(0,0,4);const rt=new T.WebGLRenderTarget(k==2?512:256,512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
      const a=new T.InstancedMesh(t.leaf,mats[k],1),b=new T.InstancedMesh(t.trunk,new T.MeshLambertMaterial(t.bark?{color:t.bark}:{map:tx.bark}),1),M=new T.Matrix4();a.setMatrixAt(0,M);b.setMatrixAt(0,M);a.setColorAt(0,new T.Color(1,1,1));s.add(a,b);r.setRenderTarget(rt);r.clear();r.render(s,cam);s.remove(a,b);out.push(rt.texture);this.own.push(rt)});
    r.setRenderTarget(null);r.toneMapping=tm;r.setClearColor(ca,al);return out}
  mountains(c,g){const s=c.seed,cx=(c.x0+c.x1)/2,cz=(c.z0+c.z1)/2,K=240,RR=30,P=[],I=[];const R0=max(c.x1-c.x0,c.z1-c.z0)*.5+70;
    for(let j=0;j<=RR;j++){const f=j/RR,q=R0+(2050-R0)*Math.pow(f,1.75);for(let i=0;i<=K;i++){const a=i/K*2*PI,x=cx+cos(a)*q,z=cz+sin(a)*q;let h=0,am=1,fr=.0021;for(let o=0;o<4;o++){h+=(1-abs(noise(x*fr+7,z*fr+3,s+o))*1.7)*am;am*=.46;fr*=2.15}const rise=smooth(0,.95,f);P.push(x,-13+rise*(26+165*f*f)+h*(4+78*rise*f),z);if(i<K&&j<RR){const k=j*(K+1)+i;I.push(k,k+1,k+K+1,k+1,k+K+2,k+K+1)}}}
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setIndex(I);q.computeVertexNormals();
    const m=new T.Mesh(q,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...this.U,hC:{value:this.hemi.color},fogC:{value:this.s.fog.color},fogD:{value:this.s.fog.density}},vertexShader:'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform vec3 uSun,uSunC,hC,fogC,uTop,uHor;uniform float fogD,uT;uniform sampler2D uNoise;varying vec3 w,n;void main(){vec3 N=normalize(n);if(N.y<0.)N=-N;float d=length(w-cameraPosition);vec2 p=w.xz;float a=texture2D(uNoise,p*.021).r,b=texture2D(uNoise,p*.078).g,e=texture2D(uNoise,p*.0045).r,f=texture2D(uNoise,vec2(atan(p.x,p.y)*40.,w.y*.05)).r;
        N=normalize(N+vec3(b-.5,0.,a-.5)*1.3*exp(-d*.0022));b=mix(.5,b,exp(-d*.0020));a=mix(.5,a,exp(-d*.0009));vec3 c=mix(vec3(.018,.050,.026),vec3(.060,.105,.034),smoothstep(.35,.7,e*.6+b*.4));c*=.55+.9*a*b*2.;c=mix(c,vec3(.11,.105,.095),smoothstep(.60,.78,1.-N.y+e*.25)*.5);
        float cs=texture2D(uNoise,p*.0011+uT*.0011).r*.65+texture2D(uNoise,p*.0033+uT*.0016).g*.35;cs=mix(.40,1.,smoothstep(.36,.56,cs));float l=max(dot(N,uSun),0.);c=c*(uSunC*l*3.3*cs+hC*.62);
        vec3 V=normalize(w-cameraPosition);float s=pow(max(dot(V,uSun),0.),5.);vec3 hz=mix(uTop,uHor,.58+.24*smoothstep(500.,2300.,d))*.84+uSunC*s*.22;float k=1.-exp(-d*.00115-max(0.,18.-w.y)*.006*smoothstep(150.,700.,d));gl_FragColor=vec4(mix(c,hz,clamp(k,0.,.90)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));m.frustumCulled=false;g.add(m)}
  pin(c,g){const y=this.meshH(c.px,c.pz),G=this.flag=new T.Group();G.position.set(c.px,y,c.pz);const pole=new T.Mesh(new T.CylinderGeometry(.009,.009,2.2,8),new T.MeshStandardMaterial({color:'#f2efe2',roughness:.4}));pole.position.y=1.1;pole.castShadow=true;
    const fg=new T.PlaneGeometry(.56,.37,24,8);fg.translate(.29,0,0);this.fb=fg.attributes.position.array.slice();this.cloth=new T.Mesh(fg,new T.MeshStandardMaterial({color:'#e0382c',emissive:'#7a120a',emissiveIntensity:.7,side:T.DoubleSide,roughness:.8}));this.cloth.position.y=2.0;this.cloth.castShadow=true;this.pole=new T.Group();this.pole.add(pole,this.cloth);G.add(this.pole);
    const n=c.normal(c.px,c.pz),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...n)),hole=new T.Group();hole.quaternion.copy(q);const po={polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3};
    const a=new T.Mesh(new T.CircleGeometry(.054,28),new T.MeshBasicMaterial({color:'#0b0d0a',...po})),b=new T.Mesh(new T.RingGeometry(.050,.060,28),new T.MeshBasicMaterial({color:'#e9ecdf',...po}));a.position.z=.003;b.position.z=.004;hole.add(a,b);G.add(hole);g.add(G);
    const bl=new T.Mesh(new T.CircleGeometry(.07,16),new T.MeshBasicMaterial({color:'#000',transparent:true,opacity:.25,depthWrite:false,...po}));bl.quaternion.copy(q);bl.position.y=.002;G.add(bl)}
  props(c,g){const col=new T.MeshStandardMaterial({color:'#1f6f5c',roughness:.5});for(const s of[-1,1]){const m=new T.Mesh(new T.SphereGeometry(.07,14,10),col);const x=s*2.6,z=-1.2;m.position.set(x,this.gridH(x,z)+.05,z);m.castShadow=true;g.add(m)}
    if(c.H.lodge){const L=new T.Group(),lg=new T.MeshLambertMaterial({color:'#6d4428'}),rf=new T.MeshLambertMaterial({color:'#39443f'}),st=new T.MeshLambertMaterial({color:'#827c73'}),gl=new T.MeshBasicMaterial({color:'#ffd58a'}),box=(w,h,d,x,y,z,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);L.add(o);return o};
      box(26,1.6,13,0,.2,0,st);box(24,5,11,0,3.2,0,lg);for(let i=0;i<9;i++)box(24.3,.12,11.3,0,1.2+i*.55,0,new T.MeshLambertMaterial({color:'#4e2f1b'}));
      const sh=new T.Shape([[-7.6,0],[0,6.2],[7.6,0],[7,0],[0,5.6],[-7,0]].map(p=>new T.Vector2(...p))),rg=new T.ExtrudeGeometry(sh,{depth:28,bevelEnabled:false});rg.rotateY(PI/2);rg.translate(-14,5.4,0);L.add(new T.Mesh(rg,rf));const tr=new T.Shape([[-6,0],[0,5.2],[6,0]].map(p=>new T.Vector2(...p))),tg=new T.ExtrudeGeometry(tr,{depth:23.8,bevelEnabled:false});tg.rotateY(PI/2);tg.translate(-11.9,5.5,0);L.add(new T.Mesh(tg,lg));
      for(let i=0;i<6;i++)box(2.2,2.3,.1,-10+i*4,3.2,5.62,gl);box(26,.25,4,0,1.05,8,lg);for(let i=0;i<8;i++)box(.18,1.1,.18,-12.6+i*3.6,1.7,9.9,lg);box(25.4,.12,.12,0,2.2,9.9,lg);box(1.8,9,1.8,8,7,-1,st);
      const x=c.gx-20,z=c.gz-42;L.position.set(x,c.height(x,z)-.4,z);L.rotation.y=.32;g.add(L);
      // dégage les arbres au pied du chalet
      }}
  life(c,g){const r=rng(c.seed+41),L=[],M=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0),p=new T.Vector3(),s=new T.Vector3(),co=new T.Color();
    for(const w of c.wt){for(let k=0;k<5200&&L.length<620;k++){let x,z;if(w.l){const i=floor(r()*(w.l.length-1)),t=r(),a=w.l[i],b=w.l[i+1];x=mix(a[0],b[0],t)+(r()-.5)*w.r*3.4;z=mix(a[1],b[1],t)+(r()-.5)*w.r*3.4}else{const a=r()*6.283,f=.8+.5*r();x=w.x+cos(a)*w.rx*f;z=w.z+sin(a)*w.rz*f}
        const d=c.waterS(x,z)[0];if(d<-1.5||d>.9||noise(x*.09,z*.09,c.seed+6)<.05||c.fairS(x,z)<3||c.greenS(x,z)<7)continue;L.push([x,z,.55+.75*r()+(d<0?.25:0),0])}}
    // fleurs sauvages dans le foin
    let f=0;for(let k=0;k<5000&&f<420;k++){const x=mix(c.x0,c.x1,r()),z=mix(c.z0,c.z1,r());if(noise(x*.05,z*.05,c.seed+12)<.18||c.surface(x,z)!='deep'||c.near(x,z)[0]>46)continue;L.push([x,z,.16+.12*r(),1+floor(r()*3)]);f++}
    if(!L.length)return;this.reeds=new T.InstancedMesh(this.tu.geometry,this.tu.material,L.length);this.reeds.frustumCulled=false;L.forEach((e,i)=>{M.compose(p.set(e[0],this.gridH(e[0],e[1])-.03,e[1]),q.setFromAxisAngle(Y,r()*6.3),s.set(e[3]?.55:2.6,e[2],e[3]?.55:2.6));this.reeds.setMatrixAt(i,M);const v=r();if(!e[3])co.setRGB(.13+.09*v,.20+.07*v,.055);else co.set(['#8a6fc0','#e8c84a','#e6e2d6'][e[3]-1]).multiplyScalar(.55);this.reeds.setColorAt(i,co)});g.add(this.reeds)}
  // touffes d'herbe près de la balle
  mkTufts(g){const N=this.tuftMax=floor(4800*this.tuftN),P=[],C=[],I=[],r=rng(3);for(let b=0;b<11;b++){const a=r()*6.3,o=.050*r()+.004,x=cos(a)*o*2,z=sin(a)*o*2,w=.0022+.0018*r(),h=.55+.55*r(),t=r()*6.3,l=.26*r()+.04,k=P.length/3;P.push(x-cos(t)*w,0,z-sin(t)*w,x+cos(t)*w,0,z+sin(t)*w,x+cos(a)*l*.45,h*.62,z+sin(a)*l*.45,x+cos(a)*l*1.1,h,z+sin(a)*l*1.1);C.push(.45,.45,.45,.45,.45,.45,.95,.95,.95,1.25,1.25,1.1);I.push(k,k+1,k+2,k,k+2,k+3,k+1,k+3,k+2)}
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('normal',new T.Float32BufferAttribute(P.map((v,i)=>i%3==1?1:0),3));q.setAttribute('color',new T.Float32BufferAttribute(C,3));q.setIndex(I);
    const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),U=this.U;m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.uniforms.uWind=U.uWind;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;uniform vec2 uWind;').replace('#include <begin_vertex>','vec3 transformed=position;{float p=instanceMatrix[3].x*.9+instanceMatrix[3].z*.6;float a=(sin(uT*2.1+p)+.5*sin(uT*4.7+p*2.3)+.8)*(.03+length(uWind)*.022)*position.y*position.y;transformed.x+=a;transformed.z+=a*.5;}');s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
    this.tu=new T.InstancedMesh(q,m,N);this.tu.frustumCulled=false;this.tu.receiveShadow=true;this.tu.setColorAt(0,new T.Color());g.add(this.tu)}
  shellAt(x,z){const q=this.shell;if(!q)return;const P=q.geometry.attributes.position,N=q.geometry.attributes.normal,b=this.sbase,c=this.c;for(let i=0;i<P.count;i++){const X=x+b[i*3],Z=z+b[i*3+2],h=this.meshH(X,Z);P.setXYZ(i,X,h,Z);const e=.7,a=this.meshH(X-e,Z)-this.meshH(X+e,Z),d=this.meshH(X,Z-e)-this.meshH(X,Z+e),l=1/hypot(a/1.4,1,d/1.4);N.setXYZ(i,a/1.4*l,l,d/1.4*l)}P.needsUpdate=N.needsUpdate=true}
  tuftsAt(x,z,dir=0){this.shellAt(x,z);const c=this.c,r=rng((x*13+z*7)|0),M=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0),p=new T.Vector3(),s=new T.Vector3(),co=new T.Color();let n=0;const max_=this.tuftMax;
    for(let k=0;k<max_*2.2&&n<max_;k++){const a=r()*6.283,d=Math.pow(r(),.72)*24,X=x+cos(a)*d,Z=z+sin(a)*d,sf=c.surface(X,Z);if(sf!='rough'&&sf!='deep')continue;if(d<.09)continue;
      const f=c.fairS(X,Z);let h=(sf=='deep'?.17+.17*r():.055+.05*r())*(1-.75*smooth(12,24,d));if(f<2.3&&sf=='rough')h*=.6;if(d<.5)h*=.7;const w=sf=='deep'?1:.75;
      M.compose(p.set(X,this.meshH(X,Z)-.004,Z),q.setFromAxisAngle(Y,r()*6.3),s.set(w*(1+d*.030),h,w*(1+d*.030)));this.tu.setMatrixAt(n,M);const v=r(),sh=1;const dy=r()<.16;co.setRGB(dy?.150:.062+.052*v,dy?.158:.118+.058*v,dy?.070:.032+.016*v);this.tu.setColorAt(n,co);n++}
    this.tu.count=n;this.tu.instanceMatrix.needsUpdate=true;if(this.tu.instanceColor)this.tu.instanceColor.needsUpdate=true}
  // ---------------------------------------------------------------- à chaque image
  // quadrillé du vert : aligné sur la visée du joueur, une ligne passe par la balle
  gridTo(aim,x,z){this.U.uGd.value.set(cos(aim),sin(aim),x,z)}
  setBall(p,air,spin){const b=this.ball,dy=this.c?this.meshH(p[0],p[2])-this.c.height(p[0],p[2]):0,k=clamp(1-(p[1]-this.c.height(p[0],p[2]))/3),d=this.cam.position.distanceTo(b.position),sc=clamp(d*.062,1,12);
    b.position.set(p[0],p[1]+dy*k+.02135*sc,p[2]);b.scale.setScalar(sc);if(spin)b.rotateOnWorldAxis(new T.Vector3(spin[2]||.001,0,-spin[0]).normalize(),hypot(spin[0],spin[2])*.4);
    // ombre : elle glisse à l'opposé du soleil et rapetisse à mesure que la balle monte
    const S=this.U.uSun.value,al0=max(0,p[1]-this.meshH(p[0],p[2])),kx=min(1.6,1/max(.05,S.y)*1);let sx=p[0],sz=p[2],h=this.meshH(sx,sz);for(let i=0;i<3;i++){const a=max(0,p[1]-h);sx=p[0]-S.x*kx*a;sz=p[2]-S.z*kx*a;h=this.meshH(sx,sz)}
    const e=.6,nx=this.meshH(sx-e,sz)-this.meshH(sx+e,sz),nz=this.meshH(sx,sz-e)-this.meshH(sx,sz+e),al=al0,dd=this.cam.position.distanceTo(this.blob.position),bs=.0213*clamp(dd*.062,1,12)*1.55*(1-.62*smooth(0,34,al));this.blob.position.set(sx,h+.006,sz);this.blob.quaternion.setFromUnitVectors(_z,_n.set(nx/1.2,1,nz/1.2).normalize());this.blob.rotateZ(-Math.atan2(S.z,S.x));this.blob.scale.set(bs*min(1.9,1/max(.3,S.y)*.8),bs,1);this.blob.material.opacity=(al<.03?.42:.62)-.40*smooth(0,45,al);this.blob.visible=true;if(al<.4)this.U.uBall.value.set(p[0],p[1],p[2])}
  trailAdd(p){this.tp.push(new T.Vector3(p[0],p[1]+.03,p[2]));if(this.tp.length>this.TN*3)this.tp.shift()}
  trailDraw(){const t=this.tp,N=this.TN,on=t.length>2;this.trail.visible=on;if(!on)return;const P=this.trail.geometry.attributes.position,A=this.trail.geometry.attributes.a,cp=this.cam.position,v=new T.Vector3(),w=new T.Vector3(),u=new T.Vector3();
    for(let i=0;i<N;i++){const f=i/(N-1)*(t.length-1),k=min(t.length-2,floor(f)),q=u.lerpVectors(t[k],t[k+1],f-k);v.subVectors(t[k+1],t[k]);w.subVectors(q,cp);const d=w.length();v.cross(w).normalize().multiplyScalar(clamp(d*.0046,.016,.75)*(.22+.78*i/N));P.setXYZ(i*2,q.x+v.x,q.y+v.y,q.z+v.z);P.setXYZ(i*2+1,q.x-v.x,q.y-v.y,q.z-v.z);const fa=(i/(N-1))**1.7*(this.tf??1);A.setX(i*2,fa);A.setX(i*2+1,fa)}P.needsUpdate=A.needsUpdate=true}
  focusShadow(x,y,z){const S=this.U.uSun.value;this.sun.target.position.set(x,y+.6,z);this.sun.position.set(x+S.x*14,y+.6+S.y*14,z+S.z*14)}
  frame(dt){this.t+=dt;this.U.uT.value=this.t;this.sky.position.copy(this.cam.position);
    if(this.cloth){const w=this.U.uWind.value,sp=w.length(),a=this.cloth.geometry.attributes.position,b=this.fb,amp=.022+min(.085,sp*.013),t=this.t*(3.2+sp*1.5),dr=max(0,1-sp*.30);this.pole.rotation.y=Math.atan2(-w.y,w.x)+sin(this.t*.9)*.12+sin(this.t*2.3)*.05;this.pole.rotation.z=-min(.03,sp*.004)*(1+.4*sin(this.t*2));for(let i=0;i<a.count;i++){const x=b[i*3]/.57,y=b[i*3+1];const wv=sin(x*6.5-t+y*3)*amp*x+sin(x*13-t*1.7+y*7)*amp*.32*x;a.setXYZ(i,b[i*3]*(1-.16*dr-.35*amp*x),y-(dr*.42+.05)*x*x*.5+sin(x*5-t*.8)*.012*x,wv+dr*x*sin(y*16)*.03)}a.needsUpdate=true;this.cloth.geometry.computeVertexNormals()}
    this.fxs.step(dt);this.trailDraw();this.reflect();
    if(this.q>0){const S=this.sunS.copy(this.U.uSun.value).multiplyScalar(1000).add(this.cam.position).project(this.cam),d=this.cam.getWorldDirection(_n).dot(this.U.uSun.value),on=clamp((d-.35)*2)*clamp((1.5-max(abs(S.x),abs(S.y)))*2);S.set(S.x*.5+.5,S.y*.5+.5,on);this.post.render(this.s,this.cam,S,this.t)}else this.r.render(this.s,this.cam)}
}
