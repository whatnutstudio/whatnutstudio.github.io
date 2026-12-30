// Tout l'affichage 3D d'un trou : terrain, gazon, sable, eau, arbres, ciel, montagnes, drapeau, balle.
import * as T from 'three';
import{rng,noise,smooth,clamp,mix}from'./course.js';
const{sin,cos,PI,min,max,floor,ceil,hypot,sqrt,abs}=Math;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tex=(c,rep,srgb=true)=>{const t=new T.CanvasTexture(c);if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
// ambiances : position du soleil, couleurs
export const MOODS=[
 {az:-60,el:34,sun:'#ffe9c8',si:3.3,sky:'#cfe3f5',gr:'#6d7a4a',hi:1.25,top:'#2f6fb4',hor:'#cfe2ec',fog:.0011,cl:.45},
 {az:50,el:48,sun:'#fff4e0',si:3.4,sky:'#d5e8fa',gr:'#6d7a4a',hi:1.3,top:'#2a69b5',hor:'#d3e6ef',fog:.0009,cl:.55},
 {az:-115,el:24,sun:'#ffd6a0',si:3.4,sky:'#c9d8ef',gr:'#75754a',hi:1.15,top:'#4577ae',hor:'#f0dcc0',fog:.0014,cl:.5},
 {az:75,el:40,sun:'#fff0d6',si:3.3,sky:'#cfe3f5',gr:'#6d7a4a',hi:1.25,top:'#3273b6',hor:'#d6e6ea',fog:.0010,cl:.7},
 {az:130,el:16,sun:'#ffcb98',si:3.3,sky:'#cdd6ee',gr:'#74704c',hi:1.25,top:'#4a6cab',hor:'#f3d3ae',fog:.0011,cl:.6}];
let TX=null;
function textures(){if(TX)return TX;const r=rng(5);
  // herbe : brins vus d'en haut, tuile sans couture
  const[g,x]=cv(512,512);x.fillStyle='#7d7d7d';x.fillRect(0,0,512,512);
  for(let i=0;i<15000;i++){const a=r()*512,b=r()*512,l=5+r()*9,t=-PI/2+(r()-.5)*1.7,v=(r()<.5?20+r()*70:150+r()*105)|0;x.strokeStyle=`rgba(${v},${v},${v},.8)`;x.lineWidth=.8+r()*1.1;for(const ox of[-512,0,512])for(const oy of[-512,0,512]){if(a+ox<-15||a+ox>527||b+oy<-15||b+oy>527)continue;x.beginPath();x.moveTo(a+ox,b+oy);x.lineTo(a+ox+cos(t)*l,b+oy+sin(t)*l);x.stroke()}}
  // branche d'épinette
  const[s,sx]=cv(256,256);sx.lineCap='round';sx.fillStyle='#22381f';sx.beginPath();sx.moveTo(128,252);for(const[X,Y]of[[60,190],[44,130],[70,84],[96,44],[128,8],[160,44],[186,84],[212,130],[196,190]])sx.lineTo(X,Y);sx.fill();sx.globalCompositeOperation='destination-out';for(let i=0;i<240;i++){sx.beginPath();const a=r()*256,b=r()*256;sx.ellipse(a,b,2.5,9*r()+3,(a-128)*.02,0,7);sx.fill()}sx.globalCompositeOperation='source-over';const nd=(x0,y0,a,L,d)=>{const X=x0+cos(a)*L,Y=y0+sin(a)*L;for(let i=0;i<L;i+=1.6){const q=i/L,px=x0+cos(a)*i,py=y0+sin(a)*i;for(const sg of[-1,1]){const A=a+sg*(.75+r()*.35),l=(11-q*5)*(.8+r()*.5),v=r();sx.strokeStyle=`rgb(${44+v*50|0},${70+v*56|0},${42+v*30|0})`;sx.lineWidth=1.5;sx.beginPath();sx.moveTo(px,py);sx.lineTo(px+cos(A)*l,py+sin(A)*l);sx.stroke()}}
    if(d)for(let i=1;i<9;i++){const q=i/9,l=L*.52*(1.05-q);for(const sg of[-1,1])nd(x0+cos(a)*L*q,y0+sin(a)*L*q,a+sg*.78,l,0)}};nd(128,250,-PI/2,232,1);
  // bouquet de feuilles
  const leaf=(c1,c2)=>{const[c,q]=cv(256,256);for(let i=0;i<300;i++){const a=r()*6.3,d=sqrt(r())*112,X=128+cos(a)*d,Y=128+sin(a)*d,l=9+r()*8,v=r();q.save();q.translate(X,Y);q.rotate(r()*6.3);q.fillStyle='#'+new T.Color(c1).lerp(new T.Color(c2),v).getHexString();q.beginPath();q.ellipse(0,0,l,l*.56,0,0,7);q.fill();q.strokeStyle='rgba(0,0,0,.16)';q.lineWidth=1;q.beginPath();q.moveTo(-l,0);q.lineTo(l,0);q.stroke();q.restore()}return tex(c)};
  const[bk,bx]=cv(64,256);bx.fillStyle='#d9d6cc';bx.fillRect(0,0,64,256);for(let i=0;i<60;i++){bx.fillStyle=`rgba(40,36,32,${.4+r()*.5})`;bx.fillRect(r()*64,r()*256,4+r()*22,1+r()*4)}
  const[n,nx]=cv(256,256),im=nx.createImageData(256,256);const P=(x,y,f,s)=>{const F=256/f,i=((x/f)%F+F)%F,j=((y/f)%F+F)%F,a=floor(i),b=floor(j),u=i-a,v=j-b,h=(p,q)=>{const z=sin(((p%F)*127.1+(q%F)*311.7+s*74.7))*43758.5;return z-floor(z)},U=u*u*(3-2*u),W=v*v*(3-2*v);return mix(mix(h(a,b),h(a+1,b),U),mix(h(a,b+1),h(a+1,b+1),U),W)};
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4,f=(s)=>P(x,y,64,s)*.5+P(x,y,32,s+1)*.27+P(x,y,16,s+2)*.15+P(x,y,8,s+3)*.08;im.data[k]=f(1)*255;im.data[k+1]=f(9)*255;im.data[k+2]=P(x,y,4,5)*255;im.data[k+3]=255}nx.putImageData(im,0,0);
  return TX={grass:tex(g,1,false),spruce:tex(s),birch:leaf('#4c7a2c','#86a84c'),maple:leaf('#2f5a24','#5f8a3a'),bark:tex(bk,1),noise:tex(n,1,false)}}
const SKYF=`vec3 skyCol(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uTop,1.-pow(1.-h,2.6)*1.);c=mix(c,uTop,smoothstep(.0,.9,h)*.35);
 float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,900.)*6.+pow(s,60.)*.28+pow(s,6.)*.10);return c;}`;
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
      const P=(i,j)=>[px+(e1.x*i+e2.x*j)*S,py+(e1.y*i+e2.y*j)*S,pz+(e1.z*i+e2.z*j)*S],sh=(.42+.62*clamp((py-.25)/.7))*(.55+.5*f);quad(q,P(-1,-1),P(1,-1),P(1,1),P(-1,1),[nn.x,nn.y,nn.z],sh,sh)}}return fin(q)};
  return TG=[{leaf:fin(sp),trunk:trunk(.016,.003,.95),map:'spruce',bark:'#57453a'},{leaf:dec([[0,.78,0,.12,.20],[.06,.58,.05,.15,.19],[-.07,.50,-.04,.15,.18],[.03,.38,-.08,.12,.12]],104,.058),trunk:trunk(.013,.004,.85),map:'birch',bark:null},{leaf:dec([[0,.74,0,.22,.24],[.17,.58,.06,.20,.20],[-.16,.55,.10,.21,.21],[.02,.52,-.19,.20,.20],[-.05,.40,.16,.17,.14],[.12,.40,-.12,.16,.13]],150,.078),trunk:trunk(.022,.008,.7),map:'maple',bark:'#5b4a3c'}]}
export class Scene{
  constructor(canvas,q=1){
    const r=this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.92;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
    this.s=new T.Scene();this.cam=new T.PerspectiveCamera(46,1,.08,2600);this.t=0;this.U={uT:{value:0},uSun:{value:new T.Vector3()},uSunC:{value:new T.Color()},uTop:{value:new T.Color()},uHor:{value:new T.Color()},uCl:{value:.5},uNoise:{value:textures().noise},uGrid:{value:0},uPin:{value:new T.Vector2()},uWind:{value:new T.Vector2(1,0)}};
    this.sun=new T.DirectionalLight('#fff',3);this.sun.castShadow=true;const sh=this.sun.shadow;sh.mapSize.set(1024,1024);sh.camera.left=sh.camera.bottom=-3.4;sh.camera.right=sh.camera.top=3.4;sh.camera.near=1;sh.camera.far=30;sh.bias=-.0006;sh.normalBias=.012;sh.radius=2.5;
    this.hemi=new T.HemisphereLight('#fff','#fff',1);this.s.add(this.sun,this.sun.target,this.hemi);this.s.fog=new T.FogExp2('#fff',.001);
    this.mkSky();this.mkBall();this.pr=0;this.fit()}
  fit(){const w=innerWidth,h=innerHeight;if(!this.pr)this.pr=min(devicePixelRatio||1,1.75);this.r.setPixelRatio(this.pr);this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.fov=w<h?54:40;this.cam.updateProjectionMatrix()}
  mkSky(){const U=this.U;this.sky=new T.Mesh(new T.SphereGeometry(2200,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform vec3 uSun,uSunC,uTop,uHor;uniform float uT,uCl;uniform sampler2D uNoise;varying vec3 d;${SKYF}
      void main(){vec3 v=normalize(d);vec3 c=skyCol(v);if(v.y>.015){vec2 p=v.xz/(v.y+.10)*.10;float t=uT*.0011;
        float a=texture2D(uNoise,p+vec2(t,t*.3)).r*.6+texture2D(uNoise,p*2.3+vec2(-t,t)).g*.28+texture2D(uNoise,p*6.1).r*.12;
        float b=texture2D(uNoise,p+uSun.xz*.022+vec2(t,t*.3)).r*.6+texture2D(uNoise,p*2.3+uSun.xz*.03+vec2(-t,t)).g*.28+.06;
        float k=smoothstep(.70-uCl*.36,.93-uCl*.36,a)*smoothstep(.015,.17,v.y);float l=clamp(.72+(a-b)*2.6,.42,1.15);
        vec3 cc=mix(uHor*.62,vec3(1.,.985,.96)*mix(vec3(1.),uSunC,.45),l);c=mix(c,cc,k*.92);}
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));this.sky.renderOrder=-10;this.sky.frustumCulled=false;this.s.add(this.sky)}
  mkBall(){const[c,x]=cv(256,128);x.fillStyle='#808080';x.fillRect(0,0,256,128);for(let j=0;j<11;j++){const la=(j+.5)/11*PI,n=max(3,(22*sin(la))|0);for(let i=0;i<n;i++){const X=(i+(j%2)*.5)/n*256,Y=(j+.5)/11*128;x.fillStyle='#4a4a4a';for(const o of[-256,0,256]){x.beginPath();x.ellipse(X+o,Y,4.6/max(.25,sin(la)),4.6,0,0,7);x.fill()}}}
    this.ballMat=new T.MeshStandardMaterial({color:'#fbfbf8',roughness:.32,bumpMap:tex(c,0,false),bumpScale:.6});this.ball=new T.Mesh(new T.SphereGeometry(.02135,28,20),this.ballMat);this.ball.castShadow=true;this.s.add(this.ball);
    this.blob=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:'#000',transparent:true,opacity:.34,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));this.blob.rotation.x=-PI/2;this.s.add(this.blob);
    this.tee=new T.Mesh(new T.CylinderGeometry(.006,.002,.045,8),new T.MeshStandardMaterial({color:'#e8dfc8'}));this.s.add(this.tee);
    const N=this.TN=90,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*6),3));g.setAttribute('a',new T.BufferAttribute(new Float32Array(N*2),1));const ix=[];for(let i=0;i<N-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);
    this.trail=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{c:{value:new T.Color('#fff')}},vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying float v;void main(){gl_FragColor=vec4(c,v*.62);}'}));this.trail.frustumCulled=false;this.trail.visible=false;this.s.add(this.trail);this.tp=[];
    // particules (mottes, sable, eau)
    const M=this.PN=70;this.pg=new T.BufferGeometry();this.pg.setAttribute('position',new T.BufferAttribute(new Float32Array(M*3).fill(-999),3));this.pm=new T.PointsMaterial({size:.05,color:'#fff',sizeAttenuation:true,transparent:true,opacity:.95});this.pts=new T.Points(this.pg,this.pm);this.pts.frustumCulled=false;this.s.add(this.pts);this.pv=[]}
  burst(p,color,n=34,sp=2.4,size=.035,dir=null){this.pm.color.set(color);this.pm.size=size;const a=this.pg.attributes.position;this.pv=[];for(let i=0;i<this.PN;i++){if(i<n){a.setXYZ(i,p[0],p[1]+.02,p[2]);const t=Math.random()*6.3,q=Math.random();this.pv.push([cos(t)*q*sp*.45+(dir?dir[0]*sp*q:0),sp*(.45+Math.random()*.75),sin(t)*q*sp*.45+(dir?dir[1]*sp*q:0),p[1]-.05])}else a.setXYZ(i,0,-999,0)}a.needsUpdate=true}
  // ---------------------------------------------------------------- construction d'un trou
  build(c,tufts=1){
    if(this.g){this.s.remove(this.g);this.g.traverse(o=>{if(o.geometry&&!o.userData.keep)o.geometry.dispose();if(o.material&&!o.userData.keep){for(const m of[].concat(o.material)){m.dispose()}}});for(const t of this.own||[])t.dispose()}
    this.own=[];this.c=c;const g=this.g=new T.Group();this.s.add(g);const M=this.m=MOODS[[0,1,1,3,2,0,3,2,4][c.i]],U=this.U,tx=textures();
    const az=M.az*PI/180,el=M.el*PI/180;U.uSun.value.set(sin(az)*cos(el),sin(el),-cos(az)*cos(el));U.uSunC.value.set(M.sun);U.uTop.value.set(M.top);U.uHor.value.set(M.hor);U.uCl.value=M.cl;
    this.sun.color.set(M.sun);this.sun.intensity=M.si;this.hemi.color.set(M.sky);this.hemi.groundColor.set(M.gr);this.hemi.intensity=M.hi;this.s.fog.color.set(M.hor);this.s.fog.density=M.fog;U.uPin.value.set(c.px,c.pz);
    this.terrain(c,g,tx);this.water(c,g);this.trees(c,g,tx);this.mountains(c,g);this.pin(c,g);this.props(c,g);this.tuftN=tufts;this.mkTufts(g);this.tuftsAt(0,0,1)}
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
    const mk=(P,N,ix)=>{const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(P,3));q.setAttribute('normal',new T.BufferAttribute(N,3));q.setIndex(ix.length>65535||P.length/3>65535?new T.Uint32BufferAttribute(ix,1):ix);return q};
    this.H=H;this.nx=nx;
    const m=129,P2=new Float32Array(m*m*3),N2=new Float32Array(m*m*3),i2=[],h2=new Float32Array(m*m);
    for(let j=0;j<m;j++)for(let i=0;i<m;i++){const x=A0+i*.5,z=B0+j*.5,a=j*m+i,edge=i==0||j==0||i==m-1||j==m-1;h2[a]=edge?this.gridH(x,z):c.height(x,z);const n=c.normal(x,z,.25);P2.set([x,h2[a],z],a*3);N2.set(n,a*3);if(i<m-1&&j<m-1)i2.push(a,a+m,a+1,a+1,a+m,a+m+1)}
    this.h2=h2;
    const mat=new T.MeshLambertMaterial({color:'#fff'}),U=this.U;mat.onBeforeCompile=s=>{Object.assign(s.uniforms,{uMap:{value:map},uSh:{value:shT},uG:{value:tx.grass},uNoise:U.uNoise,uBox:{value:new T.Vector4(X0,Z0,W,D)},uGrid:U.uGrid,uT:U.uT,uPin:U.uPin,uSun:U.uSun,uSunC:U.uSunC});
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vNw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vNw=normal;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW,vNw;uniform sampler2D uMap,uSh,uG,uNoise;uniform vec4 uBox;uniform float uGrid,uT;uniform vec2 uPin;uniform vec3 uSun,uSunC;float gSh;`)
      .replace('#include <color_fragment>',`
vec2 uv=(vW.xz-uBox.xy)/uBox.zw;vec3 nz=texture2D(uNoise,vW.xz*.013).rgb;float wob=(texture2D(uNoise,vW.xz*.11).r-.5)*1.1;
vec4 sd=(.5-texture2D(uMap,uv))*16.;float dst=length(vW-cameraPosition),fw=clamp(dst*.0022,.02,1.2);
float near=exp(-dst*.055),mid=exp(-dst*.012);
float g1=texture2D(uG,vW.xz*.9).r,g2=texture2D(uG,vW.xz*.23+nz.xy).r,g3=texture2D(uG,vW.xz*3.1).r,g4=texture2D(uNoise,vW.xz*.05).r;
float det=mix(.5,g2,.55*mid);det=mix(det,g1*.6+g3*.4,near*.8);
// rough
vec3 ro=mix(vec3(.070,.150,.036),vec3(.112,.192,.050),clamp(nz.r*1.5-.25,0.,1.));ro=mix(ro,vec3(.215,.215,.090),smoothstep(.55,.8,g4)*.28);
float dp=smoothstep(9.,17.,sd.r+wob*2.);ro=mix(ro,ro*vec3(.86,.80,.80)+vec3(.022,.012,.004),dp);ro*=.35+det*1.3;
// allée : bandes de tonte
float ab=sin((vW.x*.83+vW.z*.56)*.45),ac=sin((vW.x*-.83+vW.z*.56)*.45);float st=smoothstep(-.12,.12,ab)*.5+smoothstep(-.12,.12,ac)*.5;
vec3 fa=mix(vec3(.088,.222,.050),vec3(.128,.285,.068),st);fa*=.90+.2*nz.g;fa*=.55+det*.9;
vec3 col=mix(ro,fa,smoothstep(fw,-fw,sd.r+wob*.25));
float semi=smoothstep(2.2+fw,2.2-fw,sd.r+wob*.25)*smoothstep(-fw,fw,sd.r+wob*.25);col=mix(col,mix(ro,fa,.5),semi*.8);
// départ
float tk=smoothstep(-.1,.1,sin(vW.z*1.9));col=mix(col,mix(vec3(.105,.255,.055),vec3(.128,.288,.068),tk)*(.6+det*.8),smoothstep(fw,-fw,sd.a));
// vert et collier
vec3 fr=vec3(.088,.215,.050)*(.6+det*.8);col=mix(col,fr,smoothstep(1.3+fw,1.3-fw,sd.g));
float ck=smoothstep(-.15,.15,sin((vW.x*.6+vW.z*.8)*2.6))*.5+smoothstep(-.15,.15,sin((vW.x*-.8+vW.z*.6)*2.6))*.5;
vec3 gn=mix(vec3(.135,.310,.082),vec3(.165,.355,.100),ck)*(.94+.12*nz.r)*(.80+mix(.5,g3,near)*.40);float gm=smoothstep(fw,-fw,sd.g);col=mix(col,gn,gm);
// sable
float sb=sd.b+wob*.35;vec3 sa=vec3(.70,.60,.43)*(.90+.18*nz.b+.05*sin(length(vW.xz-floor(vW.xz/9.)*9.)*22.)*near);float sm=smoothstep(fw,-fw,sb);
float lip=smoothstep(.55+fw,.12,abs(sb+.12))*step(0.,.9);col=mix(col,col*.55,lip*(1.-sm)*.8);col=mix(col,sa*(1.-.45*smoothstep(-.75,-.02,sb)),sm);
gSh=texture2D(uSh,uv).r;gSh=mix(gSh,1.,.0);
// soleil rasant dans l'herbe
vec3 vv=normalize(cameraPosition-vW);col*=1.+.22*(1.-sm)*pow(max(dot(-vv,uSun),0.),3.)*uSunC;
diffuseColor.rgb*=col;`)
      .replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\nreflectedLight.directDiffuse*=mix(.16,1.,gSh);reflectedLight.indirectDiffuse*=mix(.74,1.,gSh);')
      .replace('#include <opaque_fragment>',`#include <opaque_fragment>
if(uGrid>.01&&gm>.01){float a=1.1;vec2 q=vW.xz/a,f=abs(fract(q-.5)-.5)*a;float w=clamp(dst*.0011,.006,.05);vec2 L=smoothstep(w*1.7,w*.5,f);vec2 sl=vNw.xz/vNw.y;
 float ss=length(sl);vec3 hc=mix(vec3(.25,.65,1.),vec3(1.,.95,.3),smoothstep(.006,.022,ss));hc=mix(hc,vec3(1.,.22,.12),smoothstep(.022,.045,ss));
 float ph=fract(uT*.55+dot(floor(q),vec2(.37,.61)));float bd=w*2.6;vec2 mv=clamp(sl*32.,-1.,1.)*(ph-.5)*1.1;vec2 cc=(fract(q-mv/a*1.)-.5)*a;
 vec2 e=(fract(q)-.5)*a;float b1=smoothstep(bd,bd*.4,length(vec2(e.x-mv.x,min(f.y,9.))));float b2=smoothstep(bd,bd*.4,length(vec2(min(f.x,9.),e.y-mv.y)));
 float fade=sin(ph*3.1416);float A=max(L.x,L.y)*.30;gl_FragColor.rgb=mix(gl_FragColor.rgb,hc,A*uGrid*gm);gl_FragColor.rgb=mix(gl_FragColor.rgb,hc*1.4,max(b1,b2)*fade*uGrid*gm);}`)};
    for(const q of[mk(P,N,ix),mk(P2,N2,i2)]){const me=new T.Mesh(q,mat);me.receiveShadow=true;g.add(me)}
  }
  gridH(x,z){const[X,Z]=this.box,nx=this.nx,u=(x-X)/2,v=(z-Z)/2,i=clamp(floor(u),0,nx-2),j=clamp(floor(v),0,this.H.length/nx-2),a=u-i,b=v-j,h=this.H,k=j*nx+i;return a+b<1?h[k]+(h[k+1]-h[k])*a+(h[k+nx]-h[k])*b:h[k+nx+1]+(h[k+nx]-h[k+nx+1])*(1-a)+(h[k+1]-h[k+nx+1])*(1-b)}
  // hauteur réellement affichée (pour poser les objets sans qu'ils flottent)
  meshH(x,z){const[a,b,c,d]=this.patch;if(x>a+.5&&x<c-.5&&z>b+.5&&z<d-.5){const u=(x-a)*2,v=(z-b)*2,i=floor(u),j=floor(v),s=u-i,t=v-j,h=this.h2,k=j*129+i;return s+t<1?h[k]+(h[k+1]-h[k])*s+(h[k+129]-h[k])*t:h[k+130]+(h[k+129]-h[k+130])*(1-s)+(h[k+1]-h[k+130])*(1-t)}return this.gridH(x,z)}
  water(c,g){const U=this.U;for(const w of c.wt){let x0,x1,z0,z1;if(w.l){x0=c.x0-40;x1=c.x1+40;z0=min(...w.l.map(p=>p[1]))-14;z1=max(...w.l.map(p=>p[1]))+14}else{x0=w.x-w.rx*1.35;x1=w.x+w.rx*1.35;z0=w.z-w.rz*1.35;z1=w.z+w.rz*1.35}
      const st=w.l?1.6:2.5,P=[],A=[],I=[],id={};const v=(i,j)=>{const k=i+'_'+j;if(id[k]!==undefined)return id[k];const x=x0+i*st,z=z0+j*st;P.push(x,w.y,z);A.push(c.waterS(x,z)[0]);return id[k]=A.length-1};
      for(let i=0;i<(x1-x0)/st;i++)for(let j=0;j<(z1-z0)/st;j++){const s=c.waterS(x0+(i+.5)*st,z0+(j+.5)*st);if(s[0]<2.2&&abs(s[1]-w.y)<.01){const a=v(i,j),b=v(i+1,j),d=v(i,j+1),e=v(i+1,j+1);I.push(a,d,b,b,d,e)}}
      const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('s',new T.Float32BufferAttribute(A,1));q.setIndex(I);
      const m=new T.Mesh(q,new T.ShaderMaterial({transparent:true,uniforms:{...U,fogC:{value:this.s.fog.color},fogD:{value:this.s.fog.density}},vertexShader:'attribute float s;varying float vS;varying vec3 vW;void main(){vS=s;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
        fragmentShader:`uniform vec3 uSun,uSunC,uTop,uHor,fogC;uniform float uT,fogD;uniform sampler2D uNoise;varying float vS;varying vec3 vW;${SKYF}
        void main(){vec3 V=normalize(vW-cameraPosition);float d=length(vW-cameraPosition);vec2 p=vW.xz;float t=uT;
          vec2 n=(texture2D(uNoise,p*.045+vec2(t*.010,t*.006)).rg-.5)+(texture2D(uNoise,p*.13+vec2(-t*.022,t*.015)).gr-.5)*.7+(texture2D(uNoise,p*.5+vec2(t*.05,-t*.04)).rg-.5)*.35*exp(-d*.02);
          vec3 N=normalize(vec3(n.x*.16,1.,n.y*.16));vec3 R=reflect(V,N);R.y=abs(R.y);vec3 sk=skyCol(R);
          float tr=texture2D(uNoise,vec2(atan(R.x,R.z)*1.9,.3)).r*.10+texture2D(uNoise,vec2(atan(R.x,R.z)*9.,.7)).r*.05;
          sk=mix(vec3(.045,.085,.045)+uHor*.05,sk,smoothstep(tr+.06,tr+.12,R.y));
          float F=.03+.97*pow(1.-max(dot(-V,N),0.),4.2);vec3 deep=mix(vec3(.05,.12,.10),vec3(.012,.045,.052),smoothstep(0.,-6.,vS));vec3 c=mix(deep,sk,clamp(F+.06,0.,1.));
          c+=uSunC*pow(max(dot(R,uSun),0.),260.)*2.5;c=mix(c,vec3(.8,.85,.82),smoothstep(-.35,.0,vS+(n.x)*.5)*.10);
          float f=1.-exp(-fogD*fogD*d*d);c=mix(c,fogC,f);gl_FragColor=vec4(c,mix(.45,.97,smoothstep(.2,-2.2,vS)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`}));g.add(m)}}
  trees(c,g,tx){const G=treeGeos(),U=this.U,sway=(mat,k)=>{mat.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.uniforms.uSun=U.uSun;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>',`vec3 transformed=position;{float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.4;float k=position.y*position.y*${k.toFixed(4)};transformed.x+=sin(uT*1.1+ph)*k+sin(uT*3.3+ph+position.x*30.+position.y*25.)*.0022;transformed.z+=cos(uT*.9+ph)*k;}`)
        // les cartes de feuillage gardent leur normale des deux côtés
        ;s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{vec2 e=max(abs(dFdx(vMapUv)),abs(dFdy(vMapUv)))*256.;diffuseColor.a*=1.+max(0.,log2(max(e.x,e.y)))*.38;}').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')}};
    const mats=G.map(q=>{const m=new T.MeshLambertMaterial({map:tx[q.map],alphaTest:.4,side:T.DoubleSide,vertexColors:true,alphaToCoverage:true});sway(m,.012);return m});
    const lists=[[],[],[]],far=[[],[],[]];for(const t of c.trees)(t.near?lists:far)[t.type].push(t);
    const M=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0),p=new T.Vector3(),s=new T.Vector3(),co=new T.Color();
    G.forEach((t,k)=>{const L=lists[k];if(!L.length)return;const a=new T.InstancedMesh(t.leaf,mats[k],L.length),b=new T.InstancedMesh(t.trunk,new T.MeshLambertMaterial(t.bark?{color:t.bark}:{map:tx.bark}),L.length);
      L.forEach((e,i)=>{M.compose(p.set(e.x,e.y,e.z),q.setFromAxisAngle(Y,e.rot),s.set(e.h,e.h,e.h));a.setMatrixAt(i,M);b.setMatrixAt(i,M);const v=.82+.34*e.tint;a.setColorAt(i,co.setRGB(v*(1+.1*e.tint),v,v*.95))});a.geometry.computeBoundingSphere();a.frustumCulled=b.frustumCulled=false;a.userData.keep=b.userData.keep=true;g.add(a,b)});
    // arbres lointains : images rendues à partir des vrais arbres
    const im=this.impostors(G,mats,tx);G.forEach((t,k)=>{const L=far[k];if(!L.length)return;const ge=new T.InstancedBufferGeometry(),W=[.27,.27,.46][k];ge.setAttribute('position',new T.Float32BufferAttribute([-W,0,0,W,0,0,W,1.04,0,-W,1.04,0],3));ge.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));ge.setIndex([0,1,2,0,2,3]);
      const o=new Float32Array(L.length*4),d=new Float32Array(L.length);L.forEach((e,i)=>{o.set([e.x,e.y,e.z,e.h*(1+.1*e.tint)],i*4);d[i]=e.tint});ge.setAttribute('o',new T.InstancedBufferAttribute(o,4));ge.setAttribute('tn',new T.InstancedBufferAttribute(d,1));ge.instanceCount=L.length;
      const m=new T.Mesh(ge,new T.ShaderMaterial({uniforms:{m:{value:im[k]},fogC:{value:this.s.fog.color},fogD:{value:this.s.fog.density}},alphaToCoverage:true,vertexShader:'attribute vec4 o;attribute float tn;varying vec2 u;varying float v,d;void main(){vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-o.xyz));float f=tn>.5?1.:-1.;vec3 p=o.xyz+r*position.x*o.w+vec3(0.,position.y*o.w,0.);u=vec2(uv.x*f+(f<0.?1.:0.),uv.y);v=.80+.36*tn;vec4 q=viewMatrix*vec4(p,1.);d=length(q.xyz);gl_Position=projectionMatrix*q;}',
        fragmentShader:'uniform sampler2D m;uniform vec3 fogC;uniform float fogD;varying vec2 u;varying float v,d;void main(){vec4 c=texture2D(m,u);c.rgb=min(c.rgb/max(c.a,.3),vec3(.55));c.a*=1.+min(d*.004,1.4);if(c.a<.4)discard;c.rgb*=v*(.72+.4*u.y);float f=1.-exp(-fogD*fogD*d*d);gl_FragColor=vec4(mix(c.rgb,fogC,f),smoothstep(.35,.6,c.a));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));m.frustumCulled=false;g.add(m)});this.mats=mats}
  impostors(G,mats,tx){const s=new T.Scene(),l=new T.DirectionalLight(this.sun.color,this.sun.intensity);const S=this.U.uSun.value;l.position.set(S.x*.6+.25,S.y,.75);s.add(l,new T.HemisphereLight(this.hemi.color,this.hemi.groundColor,this.hemi.intensity));const r=this.r,out=[],tm=r.toneMapping,ca=new T.Color();r.getClearColor(ca);const al=r.getClearAlpha();r.toneMapping=T.NoToneMapping;r.setClearColor(0,0);
    G.forEach((t,k)=>{const W=[.27,.27,.46][k],cam=new T.OrthographicCamera(-W,W,1.04,0,.1,10);cam.position.set(0,0,4);const rt=new T.WebGLRenderTarget(k==2?512:256,512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
      const a=new T.InstancedMesh(t.leaf,mats[k],1),b=new T.InstancedMesh(t.trunk,new T.MeshLambertMaterial(t.bark?{color:t.bark}:{map:tx.bark}),1),M=new T.Matrix4();a.setMatrixAt(0,M);b.setMatrixAt(0,M);a.setColorAt(0,new T.Color(1,1,1));s.add(a,b);r.setRenderTarget(rt);r.clear();r.render(s,cam);s.remove(a,b);out.push(rt.texture);this.own.push(rt)});
    r.setRenderTarget(null);r.toneMapping=tm;r.setClearColor(ca,al);return out}
  mountains(c,g){const s=c.seed,cx=(c.x0+c.x1)/2,cz=(c.z0+c.z1)/2;for(const[R,h,col,k]of[[1500,190,'#5d7a8a',.70],[900,95,'#3f6047',.42],[520,34,'#2c4a2c',.16]]){const N=220,P=[],C=[],I=[],a=new T.Color(col).lerp(this.s.fog.color,k),b=new T.Color(col).lerp(this.s.fog.color,min(1,k+.25));
      for(let i=0;i<=N;i++){const t=i/N*2*PI,x=cos(t),z=sin(t),y=h*(.40+.6*(noise(x*2.2+5,z*2.2,s)*.5+.5)*1.2+.18*noise(x*7,z*7,s+1)+.05*noise(x*40,z*40,s+2)+(R<1000?.035*noise(x*170,z*170,s+3):0));P.push(cx+x*R,-30,cz+z*R*1.05,cx+x*R*1.06,y,cz+z*R*1.11);C.push(b.r,b.g,b.b,a.r,a.g,a.b);if(i<N)I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
      const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('color',new T.Float32BufferAttribute(C,3));q.setIndex(I);const m=new T.Mesh(q,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}));m.frustumCulled=false;g.add(m)}
    // plancher de forêt entre le terrain et les montagnes
    const f=new T.Mesh(new T.RingGeometry(60,1600,48),new T.MeshBasicMaterial({color:'#24401f'}));f.rotation.x=-PI/2;f.position.set(cx,-14,cz);g.add(f)}
  pin(c,g){const y=this.meshH(c.px,c.pz),G=this.flag=new T.Group();G.position.set(c.px,y,c.pz);const pole=new T.Mesh(new T.CylinderGeometry(.009,.009,2.2,8),new T.MeshStandardMaterial({color:'#f2efe2',roughness:.4}));pole.position.y=1.1;pole.castShadow=true;
    const fg=new T.PlaneGeometry(.52,.34,14,6);fg.translate(.27,0,0);this.cloth=new T.Mesh(fg,new T.MeshStandardMaterial({color:'#e0382c',side:T.DoubleSide,roughness:.8}));this.cloth.position.y=2.0;this.cloth.castShadow=true;this.pole=new T.Group();this.pole.add(pole,this.cloth);G.add(this.pole);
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
  // touffes d'herbe près de la balle
  mkTufts(g){const N=this.tuftMax=floor(5200*this.tuftN),P=[],C=[],I=[],r=rng(3);for(let b=0;b<7;b++){const a=r()*6.3,o=.035*r()+.004,x=cos(a)*o*2,z=sin(a)*o*2,w=.0045+.003*r(),h=.65+.45*r(),t=r()*6.3,l=.35*r()+.1,k=P.length/3;P.push(x-cos(t)*w,0,z-sin(t)*w,x+cos(t)*w,0,z+sin(t)*w,x+cos(a)*l*.45,h*.62,z+sin(a)*l*.45,x+cos(a)*l*1.1,h,z+sin(a)*l*1.1);C.push(.45,.45,.45,.45,.45,.45,.95,.95,.95,1.25,1.25,1.1);I.push(k,k+1,k+2,k,k+2,k+3,k+1,k+3,k+2)}
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('normal',new T.Float32BufferAttribute(P.map((v,i)=>i%3==1?1:0),3));q.setAttribute('color',new T.Float32BufferAttribute(C,3));q.setIndex(I);
    const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),U=this.U;m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','vec3 transformed=position;{float p=instanceMatrix[3].x*1.7+instanceMatrix[3].z;transformed.x+=sin(uT*2.2+p)*.10*position.y*position.y;}');s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
    this.tu=new T.InstancedMesh(q,m,N);this.tu.frustumCulled=false;this.tu.receiveShadow=true;this.tu.setColorAt(0,new T.Color());g.add(this.tu)}
  tuftsAt(x,z,dir=0){const c=this.c,r=rng((x*13+z*7)|0),M=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0),p=new T.Vector3(),s=new T.Vector3(),co=new T.Color();let n=0;const max_=this.tuftMax;
    for(let k=0;k<max_*2.2&&n<max_;k++){const a=r()*6.283,d=Math.pow(r(),.72)*24,X=x+cos(a)*d,Z=z+sin(a)*d,sf=c.surface(X,Z);if(sf!='rough'&&sf!='deep')continue;if(d<.09)continue;
      const f=c.fairS(X,Z);let h=(sf=='deep'?.17+.17*r():.055+.05*r())*(1-.75*smooth(12,24,d));if(f<2.3&&sf=='rough')h*=.6;if(d<.5)h*=.7;const w=sf=='deep'?1:.75;
      M.compose(p.set(X,this.meshH(X,Z)-.004,Z),q.setFromAxisAngle(Y,r()*6.3),s.set(w*(1+d*.07),h,w*(1+d*.07)));this.tu.setMatrixAt(n,M);const v=r(),sh=1;co.setRGB(.085+.075*v,.178+.075*v,.044+.022*v);this.tu.setColorAt(n,co);n++}
    this.tu.count=n;this.tu.instanceMatrix.needsUpdate=true;if(this.tu.instanceColor)this.tu.instanceColor.needsUpdate=true}
  // ---------------------------------------------------------------- à chaque image
  setBall(p,air,spin){const b=this.ball,dy=this.c?this.meshH(p[0],p[2])-this.c.height(p[0],p[2]):0,k=clamp(1-(p[1]-this.c.height(p[0],p[2]))/3),d=this.cam.position.distanceTo(b.position),sc=clamp(d*.062,1,12);
    b.position.set(p[0],p[1]+dy*k+.02135*sc,p[2]);b.scale.setScalar(sc);if(spin)b.rotateOnWorldAxis(new T.Vector3(spin[2]||.001,0,-spin[0]).normalize(),hypot(spin[0],spin[2])*.4);
    const h=this.meshH(p[0],p[2]);this.blob.position.set(p[0],h+.004,p[2]);const al=p[1]-h;this.blob.scale.setScalar(.02*sc*(1+al*.04));this.blob.material.opacity=.38*clamp(1-al/45,.12,1);this.blob.visible=true}
  trailAdd(p){this.tp.push(new T.Vector3(p[0],p[1]+.03,p[2]));if(this.tp.length>this.TN*3)this.tp.shift()}
  trailDraw(){const t=this.tp,N=this.TN,on=t.length>2;this.trail.visible=on;if(!on)return;const P=this.trail.geometry.attributes.position,A=this.trail.geometry.attributes.a,cp=this.cam.position,v=new T.Vector3(),w=new T.Vector3(),u=new T.Vector3();
    for(let i=0;i<N;i++){const f=i/(N-1)*(t.length-1),k=min(t.length-2,floor(f)),q=u.lerpVectors(t[k],t[k+1],f-k);v.subVectors(t[k+1],t[k]);w.subVectors(q,cp);const d=w.length();v.cross(w).normalize().multiplyScalar(clamp(d*.0016,.006,.25)*(.25+.75*i/N));P.setXYZ(i*2,q.x+v.x,q.y+v.y,q.z+v.z);P.setXYZ(i*2+1,q.x-v.x,q.y-v.y,q.z-v.z);A.setX(i*2,(i/N)**1.4);A.setX(i*2+1,(i/N)**1.4)}P.needsUpdate=A.needsUpdate=true}
  focusShadow(x,y,z){const S=this.U.uSun.value;this.sun.target.position.set(x,y+.6,z);this.sun.position.set(x+S.x*14,y+.6+S.y*14,z+S.z*14)}
  frame(dt){this.t+=dt;this.U.uT.value=this.t;this.sky.position.copy(this.cam.position);
    if(this.cloth){const w=this.U.uWind.value,s=w.length(),a=this.cloth.geometry.attributes.position,amp=.02+min(.09,s*.012);this.pole.rotation.y=Math.atan2(-w.y,w.x);for(let i=0;i<a.count;i++){const x=(i%15)/14;a.setZ(i,sin(x*7-this.t*(5+s))*amp*x);}a.needsUpdate=true;this.cloth.geometry.computeVertexNormals();this.cloth.rotation.z=-max(0,.9-s*.25)*.7}
    if(this.pv.length){const a=this.pg.attributes.position;let live=0;for(let i=0;i<this.pv.length;i++){const v=this.pv[i];let y=a.getY(i);if(y<v[3]){a.setY(i,-999);continue}live++;v[1]-=9.8*dt;a.setXYZ(i,a.getX(i)+v[0]*dt,y+v[1]*dt,a.getZ(i)+v[2]*dt)}a.needsUpdate=true;if(!live)this.pv=[]}
    this.trailDraw();this.r.render(this.s,this.cam)}
}
