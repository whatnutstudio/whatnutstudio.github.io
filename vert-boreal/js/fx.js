// Petites choses vivantes : mottes, brins, sable, gouttes, ronds dans l'eau, divots, oiseaux, pollen.
import * as T from 'three';
const{sin,cos,PI,random:R,min,max,hypot}=Math;
const G=9.8;
export class FX{
  constructor(sc){this.sc=sc;const N=this.N=360,g=this.g=new T.BufferGeometry();this.p=new Float32Array(N*3).fill(-999);this.a=new Float32Array(N*4);this.c=new Float32Array(N*3);
    g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('a',new T.BufferAttribute(this.a,4));g.setAttribute('col',new T.BufferAttribute(this.c,3));
    this.m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uH:{value:900}},vertexShader:`attribute vec4 a;attribute vec3 col;varying vec4 v;varying vec3 c;uniform float uH;void main(){v=a;c=col;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(a.x*uH/max(.05,-q.z),1.2,90.);}`,
      fragmentShader:`varying vec4 v;varying vec3 c;void main(){vec2 p=(gl_PointCoord-.5)*2.;float s=sin(v.y),k=cos(v.y);p=mat2(k,s,-s,k)*p;float A;vec3 q=c;
        if(v.z<.5)A=smoothstep(1.,.55,length(p));                                     // grain
        else if(v.z<1.5){A=smoothstep(.20*(1.-p.x*p.x)+.03,.10*(1.-p.x*p.x),abs(p.y+p.x*p.x*.25));q*=.8+.5*p.x;} // brin
        else if(v.z<2.5){float r=length(p);A=smoothstep(1.,.7,r)*(.35+.65*smoothstep(.2,1.,r));q+=smoothstep(.45,.0,length(p-vec2(-.3,-.35)))*.9;} // goutte
        else A=exp(-dot(p,p)*3.2)*.75;                                                  // poussière
        A*=v.w;if(A<.02)discard;gl_FragColor=vec4(q,A);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
    this.pts=new T.Points(g,this.m);this.pts.frustumCulled=false;this.pts.renderOrder=4;sc.s.add(this.pts);this.P=[];this.i=0;
    // mottes de gazon qui revolent
    this.dv=[];const dg=new T.IcosahedronGeometry(1,1),dp=dg.attributes.position;for(let i=0;i<dp.count;i++){const s=.75+.45*Math.abs(sin(dp.getX(i)*9+dp.getZ(i)*7));dp.setXYZ(i,dp.getX(i)*s,dp.getY(i)*.28*s,dp.getZ(i)*s*.62)}dg.computeVertexNormals();
    const dc=new Float32Array(dp.count*3);for(let i=0;i<dp.count;i++)dc.set(dp.getY(i)>.03?[.10,.23,.05]:[.13,.085,.045],i*3);dg.setAttribute('color',new T.BufferAttribute(dc,3));const dm=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
    for(let i=0;i<5;i++){const m=new T.Mesh(dg,dm);m.castShadow=true;m.visible=false;sc.s.add(m);this.dv.push({m,v:[0,0,0]})}
    // marques au sol
    const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');for(let i=0;i<160;i++){const t=R()*6.3,d=Math.sqrt(R())*20;x.fillStyle=`rgba(${48+R()*40|0},${32+R()*24|0},${16+R()*14|0},.55)`;x.beginPath();x.ellipse(32+cos(t)*d*1.35,32+sin(t)*d*.62,3+R()*4,2+R()*3,t,0,7);x.fill()}
    const dt=new T.CanvasTexture(c);dt.colorSpace=T.SRGBColorSpace;this.marks=[];for(let i=0;i<8;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({map:dt,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));m.visible=false;sc.s.add(m);this.marks.push(m)}this.mi=0;
    // ronds dans l'eau
    this.rg=[];for(let i=0;i<4;i++){const m=new T.Mesh(new T.RingGeometry(.86,1,48),new T.MeshBasicMaterial({color:'#dfeef0',transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-PI/2;m.visible=false;sc.s.add(m);this.rg.push({m,t:9})}
    // oiseaux
    const bg=new T.InstancedBufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute([0,0,.35,0,0,-.35,1,0,0,0,0,.35,-1,0,0,0,0,-.35],3));const o=[];for(let i=0;i<14;i++)o.push((i%2?1:-1)*(i+1>>1)*2.6+R(),R()*2,(i+1>>1)*2.2+R()*1.5,R()*6);bg.setAttribute('o',new T.InstancedBufferAttribute(new Float32Array(o),4));bg.instanceCount=14;
    this.birds=new T.Mesh(bg,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:{value:0}},vertexShader:'attribute vec4 o;uniform float t;void main(){vec3 p=position*.75;float f=sin(t*7.+o.w)*(.5+.5*sin(t*.7+o.w));p.y+=abs(p.x)*f*.9;gl_Position=projectionMatrix*modelViewMatrix*vec4(p+o.xyz,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(.035,.04,.05,1.);\n#include <colorspace_fragment>\n}'}));this.birds.frustumCulled=false;sc.s.add(this.birds)}
  add(x,y,z,vx,vy,vz,size,col,kind,life,drag=.4,floor=-999){const i=this.i=(this.i+1)%this.N;this.P[i]={v:[vx,vy,vz],t:0,L:life,d:drag,k:kind,w:(R()-.5)*14,f:floor};this.p.set([x,y,z],i*3);this.a.set([size,R()*6.3,kind,1],i*4);this.c.set(col,i*3)}
  clear(){for(const m of this.marks)m.visible=false;for(const d of this.dv)d.m.visible=false;for(const r of this.rg)r.m.visible=false}
  mark(p,n,s,a,o=1){const m=this.marks[this.mi++%8];m.position.set(p[0],p[1]+.004,p[2]);m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...n));m.rotateZ(a);m.scale.set(s,s*.62,1);m.material.opacity=o;m.visible=true}
  // kind : sand, divot, rough, splash, land, leaf ; dir : direction du coup ; k : force 0..1
  fx(kind,p,dir=[0,0],k=1){const s=this.sc,y=kind=='splash'?s.c.waterS(p[0],p[2])[1]:s.meshH(p[0],p[2]),X=p[0],Z=p[2],n=s.c.normal(X,Z),J=(a)=>(R()-.5)*a;
    if(kind=='sand'){for(let i=0;i<170;i++){const q=R(),g=J(.24),f=(1.2+R()*4.2)*k,l=.65+.35*q;this.add(X+J(.12),y+.02,Z+J(.12),dir[0]*f*l+J(1.5),(1.2+R()*3.6)*k,dir[1]*f*l+J(1.5),.014+R()*.026,[.66+g,.56+g*.95,.40+g*.8],0,1.8,.9,y)}
      for(let i=0;i<26;i++){const f=(.6+R()*2.6)*k;this.add(X+J(.2),y+.08,Z+J(.2),dir[0]*f+J(.7),(.5+R()*1.4)*k,dir[1]*f+J(.7),.40+R()*.55,[.66,.56,.40],3,1.3,2.2)}this.mark([X,y,Z],n,.30,Math.atan2(-dir[1],dir[0]),.5)}
    else if(kind=='divot'||kind=='rough'){const nb=kind=='rough'?70:46;for(let i=0;i<nb;i++){const f=(1+R()*4)*k,g=R();this.add(X+J(.10),y+.02,Z+J(.10),dir[0]*f+J(1.3),(1+R()*3.2)*k,dir[1]*f+J(1.3),.020+R()*(kind=='rough'?.05:.026),[.09+.10*g,.20+.12*g,.04+.03*g],1,2.2,1.9,y)}
      for(let i=0;i<22;i++){const f=(1+R()*3)*k;this.add(X,y+.02,Z,dir[0]*f+J(1),(1+R()*2.4)*k,dir[1]*f+J(1),.007+R()*.010,[.12,.08,.045],0,1.6,.6,y)}
      if(kind=='divot'){const kk=max(.62,k); // une vraie galette de gazon, plus quelques morceaux
        for(let i=0;i<5;i++){const d=this.dv[i],b=i==0,f=(b?1.7+R()*.8:1.2+R()*2.6)*kk,z=b?.060:.014+R()*.018;d.m.visible=true;d.m.scale.set(z*1.35,z*(b?.95:1.3),z);d.m.rotation.set(0,Math.atan2(-dir[1],dir[0]),0);d.m.position.set(X+dir[0]*.07+(b?0:J(.06)),y+.03,Z+dir[1]*.07+(b?0:J(.06)));d.v=[dir[0]*f+J(b?.35:1.1),(b?2.7+R()*.7:1.8+R()*2)*kk,dir[1]*f+J(b?.35:1.1)];d.w=b?[J(5),J(5),-(6+R()*6)]:[J(18),J(12),J(18)];d.s=0}
        for(let i=0;i<34;i++){const f=(1+R()*2.6)*kk;this.add(X+dir[0]*.06+J(.05),y+.03,Z+dir[1]*.06+J(.05),dir[0]*f+J(.9),(1.2+R()*2.4)*kk,dir[1]*f+J(.9),.009+R()*.016,[.15+J(.05),.095+J(.03),.05],0,1.8,.5,y)}
        this.mark([X+dir[0]*.07,y,Z+dir[1]*.07],n,.24,Math.atan2(-dir[1],dir[0]))}}
    else if(kind=='land'){const g=R;for(let i=0;i<8+16*k;i++)this.add(X+J(.05),y+.01,Z+J(.05),dir[0]*k*1.5+J(1.4),.5+R()*2*k,dir[1]*k*1.5+J(1.4),.014+R()*.020,[.10+.07*g(),.21+.09*g(),.05],1,1.5,1.8,y);if(k>.45)this.mark([X,y,Z],n,.055,R()*3,.55)}
    else if(kind=='leaf'){for(let i=0;i<26;i++){const g=R();this.add(p[0]+J(1.6),p[1]+J(1.4),p[2]+J(1.6),J(2),J(1.6),J(2),.05+R()*.07,[.10+.12*g,.20+.10*g,.05],1,3.2,2.6,y)}}
    else if(kind=='splash'){for(let i=0;i<190;i++){const t=R()*6.3,q=R(),r=.3+q*2.4;this.add(X+cos(t)*.08,y+.03,Z+sin(t)*.08,cos(t)*r*k+dir[0]*.8,(6.2*(1-q*.62)*(.55+R()*.55))*k,sin(t)*r*k+dir[1]*.8,.030+R()*.075,[.72,.84,.88],2,2,.25,y)}
      for(let i=0;i<14;i++){const t=R()*6.3;this.add(X,y+.2,Z,cos(t)*.7,1.2+R()*1.6,sin(t)*.7,.5+R()*.5,[.75,.85,.88],3,1.0,1.8)}this.rg.forEach((r,i)=>{r.t=-i*.28;r.m.position.set(X,y+.012,Z)})}}
  // le tee réagit différemment à chaque coup : il reste planté croche, casse, ou revole n'importe où
  tee(dir,k=1){const t=this.sc.tee,J=a=>(R()-.5)*a,m=R();this.tv=null;if(!t.visible)return;t.scale.setScalar(2.1);
    if(m<.13){t.rotation.set(J(1.1),0,J(1.1));return}
    const a=Math.atan2(dir[1],dir[0])+(R()<.22?PI+J(1):J(3.4)),s=(.5+R()*2.6)*k;this.tv={v:[cos(a)*s,(1.5+R()*3.2)*(.6+.4*k),sin(a)*s],w:[J(46),J(20),J(46)]};
    if(m<.36){t.scale.y=1.15;this.add(t.position.x,t.position.y+.03,t.position.z,-cos(a)*s*.6+J(1),1.4+R()*2,-sin(a)*s*.6+J(1),.055,[t.material.color.r,t.material.color.g,t.material.color.b],1,2.6,.3,this.sc.meshH(t.position.x,t.position.z))}}
  water(y){this.wy=y}
  step(dt){const wi=this.sc.U.uWind.value,s=this.sc,cp=s.cam.position;let live=false;this.m.uniforms.uH.value=s.r.domElement.height/(2*Math.tan(s.cam.fov*PI/360));
    for(let i=0;i<this.N;i++){const q=this.P[i];if(!q)continue;live=true;q.t+=dt;const k=i*3,a=i*4,v=q.v;if(q.t>q.L){this.P[i]=null;this.p[k+1]=-999;continue}
      const e=Math.exp(-q.d*dt),g=q.k==3?.25:q.k==1?.55:1;for(let j=0;j<3;j++)v[j]*=e;v[1]-=G*g*dt;if(q.k==1||q.k==3){v[0]+=wi.x*dt*.8;v[2]+=wi.y*dt*.8}
      this.p[k]+=v[0]*dt;this.p[k+1]+=v[1]*dt;this.p[k+2]+=v[2]*dt;if(this.p[k+1]<q.f&&v[1]<0){this.p[k+1]=q.f+.004;v[0]=v[1]=v[2]=0;q.w=0;if(q.k==2)q.t=q.L}
      this.a[a+1]+=q.w*dt;this.a[a+3]=min(1,(q.L-q.t)/(q.L*.4))*(q.k==3?.55*(1-q.t/q.L):1);if(q.k==3)this.a[a]+=dt*.7}
    // pollen dans la lumière
    if(R()<dt*7&&this.P.filter(Boolean).length<70){const t=R()*6.3,d=2+R()*9,x=cp.x+cos(t)*d,z=cp.z+sin(t)*d;this.add(x,s.meshH(x,z)+.4+R()*2.6,z,wi.x*.12,.12,wi.y*.12,.012+R()*.014,[1.,.93,.70],0,5,.0);this.P[this.i].mote=1}
    for(const q of this.P)if(q&&q.mote){q.v[1]=.03*sin(q.t*2+q.w);q.v[0]=wi.x*.14}
    const A=this.g.attributes;A.position.needsUpdate=A.a.needsUpdate=A.col.needsUpdate=true;
    for(const d of this.dv)if(d.m.visible&&!d.s){d.v[1]-=G*dt;const m=d.m,p=m.position;p.x+=d.v[0]*dt;p.y+=d.v[1]*dt;p.z+=d.v[2]*dt;m.rotation.x+=d.w[0]*dt;m.rotation.y+=d.w[1]*dt;m.rotation.z+=d.w[2]*dt;const y=s.meshH(p.x,p.z)+.008;if(p.y<y){p.y=y;if(Math.abs(d.v[1])>1.2){d.v[1]*=-.25;d.v[0]*=.4;d.v[2]*=.4}else{d.s=1;m.rotation.x=m.rotation.z=0}}}
    const tv=this.tv;if(tv){const m=s.tee,p=m.position;tv.v[1]-=G*dt;p.x+=tv.v[0]*dt;p.y+=tv.v[1]*dt;p.z+=tv.v[2]*dt;m.rotation.x+=tv.w[0]*dt;m.rotation.y+=tv.w[1]*dt;m.rotation.z+=tv.w[2]*dt;const y=s.meshH(p.x,p.z)+.012;if(p.y<y){p.y=y;if(tv.v[1]<-1){tv.v[1]*=-.34;tv.v[0]*=.55;tv.v[2]*=.55;tv.w=tv.w.map(q=>q*.5)}else{m.rotation.set(PI/2,m.rotation.y,m.rotation.z);this.tv=null}}}
    for(const r of this.rg)if(r.t<2.6){r.t+=dt;const u=max(0,r.t),m=r.m;m.visible=u>0&&r.t<2.6;m.scale.setScalar(.15+u*1.5);m.material.opacity=.5*(1-u/2.6)}
    const b=this.birds,t=s.t;b.material.uniforms.t.value=t;const a=t*.035;b.position.set(cos(a)*150+(s.c?s.c.gx*.5:0),58+sin(t*.13)*5,sin(a)*150+(s.c?s.c.gz*.6:0));b.rotation.y=-a+PI}
}
