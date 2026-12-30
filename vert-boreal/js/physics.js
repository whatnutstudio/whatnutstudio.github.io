// Physique de la balle : traînée, effet Magnus, vent, rebonds avec effet, roulement, coupe, drapeau, arbres.
import{SURF,clamp}from'./course.js';
const{hypot,sqrt,min,max,abs,sin,cos,PI,floor}=Math,G=9.81,RB=.02135,KD=.5*1.2*PI*RB*RB/.0459,RPM=PI/30;
export const CUP=.054;
export const CLUBS=[
 {id:'D', n:'Bois 1',type:'driver',carry:226,la:12.5,rpm:2600},{id:'3', n:'Bois 3',type:'wood',carry:205,la:13.5,rpm:3500},{id:'H4',n:'Hybride 4',type:'wood',carry:184,la:15.5,rpm:4300},
 {id:'5',n:'Fer 5',type:'iron',carry:168,la:16.5,rpm:5200},{id:'6',n:'Fer 6',type:'iron',carry:156,la:18,rpm:6000},{id:'7',n:'Fer 7',type:'iron',carry:144,la:19.5,rpm:6800},{id:'8',n:'Fer 8',type:'iron',carry:132,la:21.5,rpm:7600},{id:'9',n:'Fer 9',type:'iron',carry:120,la:24,rpm:8300},
 {id:'PW',n:"Cocheur d'allée",type:'wedge',carry:106,la:27,rpm:8900},{id:'52',n:'Cocheur 52°',type:'wedge',carry:90,la:30,rpm:9200},{id:'56',n:'Cocheur de sable',type:'wedge',carry:74,la:33.5,rpm:9300},{id:'60',n:'Cocheur 60°',type:'wedge',carry:56,la:38,rpm:9000},
 {id:'P',n:'Fer droit',type:'putter',carry:0,la:0,rpm:0}];
export const LIE={tee:[1,1,0],fairway:[1,1,0],fringe:[.98,.95,0],green:[1,1,0],rough:[.88,.5,.35],deep:[.72,.3,.8],sand:[.80,.75,.4],water:[1,1,0]};
export class Ball{
  constructor(c){this.c=c;this.p=[0,0,0];this.v=[0,0,0];this.w=[0,0,0];this.mode='rest';this.wind=[0,0];this.t=0;this.ev=[]}
  place(x,z){this.p=[x,this.c?this.c.height(x,z):0,z];this.v=[0,0,0];this.mode='rest';this.surf=this.c?this.c.surface(x,z):'fairway';this.land=[x,z];return this}
  // dir : angle horizontal (0 = -Z, positif = droite) ; side : inclinaison de l'axe de rotation en degrés (positif = vers la droite)
  hit(speed,la,dir,rpm,side=0){const a=la*PI/180,h=cos(a)*speed;this.v=[sin(dir)*h,sin(a)*speed,-cos(dir)*h];const s=side*PI/180,w=rpm*RPM;
    // axe du backspin = droite du joueur ; incliné par « side »
    const rx=cos(dir),rz=sin(dir);this.w=[rx*cos(s)*w,-sin(s)*w,rz*cos(s)*w];
    this.mode='air';this.t=0;this.nb=0;this.start=[...this.p];this.p[1]+=.03;this.apex=this.p[1]}
  putt(speed,dir){this.v=[sin(dir)*speed,0,-cos(dir)*speed];this.w=[0,0,0];this.mode='roll';this.t=0;this.nb=0;this.start=[...this.p]}
  step(dt){if(this.mode=='air')this.air(dt);else if(this.mode=='roll')this.roll(dt);this.t+=dt}
  acc(v,al){const c=this.c,k=c?clamp(al/12,.25,1):1,ux=v[0]-this.wind[0]*k,uy=v[1],uz=v[2]-this.wind[1]*k,s=hypot(ux,uy,uz)||1e-6,w=this.w,W=hypot(...w),S=W*RB/s;
    const cd=min(.5,.205+.34*S),cl=min(.32,S/(.42+2.35*S)),d=-KD*cd*s,l=W>1?KD*cl*s/W:0;
    return[d*ux+l*(w[1]*uz-w[2]*uy),d*uy+l*(w[2]*ux-w[0]*uz)-G,d*uz+l*(w[0]*uy-w[1]*ux)]}
  air(dt){const p=this.p,v=this.v,c=this.c,gy=c?c.height(p[0],p[2]):0,al=p[1]-gy;
    const a=this.acc(v,al),m=[v[0]+a[0]*dt/2,v[1]+a[1]*dt/2,v[2]+a[2]*dt/2],b=this.acc(m,al);
    for(let i=0;i<3;i++){p[i]+=m[i]*dt;v[i]+=b[i]*dt}const k=1-.045*dt;for(let i=0;i<3;i++)this.w[i]*=k;
    if(p[1]>this.apex)this.apex=p[1];
    if(c){if(al<22)this.hitTrees(al,dt);
      const s=c.surface(p[0],p[2]);if(s=='ob'){this.mode='ob';return}if(s!='water')this.land=[p[0],p[2]];
      const dx=p[0]-c.px,dz=p[2]-c.pz,q=hypot(dx,dz);
      if(q<.10&&al<2.2&&hypot(v[0],v[2])>.5&&!this.pinned){this.pinned=1;this.ev.push('pin');const r=.18;v[0]*=-r;v[2]*=-r;v[1]*=.5;this.w=[0,0,0];p[0]=c.px+dx/q*.08;p[2]=c.pz+dz/q*.08}}
    const h=c?c.height(p[0],p[2]):0;
    if(p[1]<=h){p[1]=h;if(!c){this.mode='rest';return}this.bounce()}}
  bounce(){const p=this.p,v=this.v,c=this.c,s=this.surf=c.surface(p[0],p[2]);this.nb++;
    if(s=='water'){this.mode='water';this.ev.push('splash');return}
    const S=SURF[s];let n=c.normal(p[0],p[2]);let vn=v[0]*n[0]+v[1]*n[1]+v[2]*n[2];
    this.ev.push(['land',s,-vn]);
    if(this.nb==1){this.carry=hypot(p[0]-this.start[0],p[2]-this.start[2])}
    // le sol mou se creuse : la normale penche vers l'arrière
    let tx=v[0]-vn*n[0],ty=v[1]-vn*n[1],tz=v[2]-vn*n[2],tl=hypot(tx,ty,tz)||1e-6;const sp=hypot(...v),ang=Math.atan2(tl,-vn);
    const th=clamp(15.4*PI/180*(sp/18.6)*(ang/.775),0,.32)*(s=='green'?1:s=='fairway'||s=='tee'?.62:.8);
    n=[n[0]*cos(th)-tx/tl*sin(th),n[1]*cos(th)-ty/tl*sin(th),n[2]*cos(th)-tz/tl*sin(th)];
    vn=v[0]*n[0]+v[1]*n[1]+v[2]*n[2];tx=v[0]-vn*n[0];ty=v[1]-vn*n[1];tz=v[2]-vn*n[2];
    const q=-vn,e=(q<20?.51-.0375*q+.000903*q*q:.12)*S.e;
    // effet : vitesse tangentielle apportée par la rotation, w × (r n)
    const w=this.w,r=RB,sx=(w[1]*n[2]-w[2]*n[1])*r,sy=(w[2]*n[0]-w[0]*n[2])*r,sz=(w[0]*n[1]-w[1]*n[0])*r;
    const f=S.f,ax=5/7*tx+2/7*sx,ay=5/7*ty+2/7*sy,az=5/7*tz+2/7*sz;
    const fr=s=='sand'?.25:s=='deep'?.5:s=='rough'?.62:1;
    const nx=(tx*(1-f)+ax*f)*fr,ny=(ty*(1-f)+ay*f)*fr,nz=(tz*(1-f)+az*f)*fr;
    const out=max(0,q*e);v[0]=nx+n[0]*out;v[1]=ny+n[1]*out;v[2]=nz+n[2]*out;
    // rotation restante : entre l'ancienne et le roulement pur
    const R=[n[1]*v[2]-n[2]*v[1],n[2]*v[0]-n[0]*v[2],n[0]*v[1]-n[1]*v[0]];for(let i=0;i<3;i++)w[i]=w[i]*(1-f)*.8+R[i]/r*f*.8;
    if(out<.55||s=='sand'&&out<1.2){this.mode='roll';const m=c.normal(p[0],p[2]),u=v[0]*m[0]+v[1]*m[1]+v[2]*m[2];v[0]-=u*m[0];v[2]-=u*m[2];v[1]=0}else p[1]+=.004}
  roll(dt){const p=this.p,v=this.v,c=this.c,s=this.surf=c.surface(p[0],p[2]);
    if(s=='ob'){this.mode='ob';return}
    if(s=='water'){this.mode='water';this.ev.push('splash');return}this.land=[p[0],p[2]];
    const S=SURF[s],n=c.normal(p[0],p[2]),sx=n[0]*n[1]*G*5/7,sz=n[2]*n[1]*G*5/7,sp=hypot(v[0],v[2]),f=S.mu*G;
    if(sp<max(.03,f*dt*1.2)&&hypot(sx,sz)<f){v[0]=v[2]=0;this.mode='rest';return}
    const k=sp>1e-6?min(f*dt,sp)/sp:0;v[0]+=sx*dt-v[0]*k;v[2]+=sz*dt-v[2]*k;
    const ox=p[0],oz=p[2];p[0]+=v[0]*dt;p[2]+=v[2]*dt;p[1]=c.height(p[0],p[2]);
    // coupe
    const ux=p[0]-ox,uz=p[2]-oz,L=ux*ux+uz*uz;if(L>0){const t=clamp(((c.px-ox)*ux+(c.pz-oz)*uz)/L),qx=ox+ux*t-c.px,qz=oz+uz*t-c.pz,q=hypot(qx,qz),V=hypot(v[0],v[2]);
      if(q<CUP*1.12){const lim=1.75*(1-.45*(q/(CUP*1.12))**2);
        if(V<lim){this.mode='holed';this.ev.push('cup');p[0]=c.px;p[2]=c.pz;return}
        if(!this.lip||this.t-this.lip>.3){this.lip=this.t;this.ev.push('lip');const cr=(ux*qz-uz*qx)/sqrt(L)/CUP,a=clamp(cr,-1,1)*.55*clamp(2.6/V,0,1),x=v[0]*cos(a)-v[2]*sin(a),z=v[0]*sin(a)+v[2]*cos(a);v[0]=x*.72;v[2]=z*.72}}}}
  hitTrees(al,dt){const p=this.p,v=this.v,i=floor(p[0]/10),j=floor(p[2]/10);if(this.tc>0){this.tc-=dt;return}
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){const L=this.c.hash[a+','+b];if(L)for(const t of L){const dx=p[0]-t.x,dz=p[2]-t.z,q=hypot(dx,dz),y=p[1]-t.y;if(y>t.h||y<0)continue;
      if(q<.2&&y<t.h*.7){const m=(v[0]*dx+v[2]*dz)/(q||1);if(m<0){v[0]=(v[0]-2*m*dx/q)*.35;v[2]=(v[2]-2*m*dz/q)*.35;v[1]*=.4;this.w=[0,0,0];this.ev.push('wood');this.tc=.08;return}}
      const lo=t.type==0?.10:.30,k=y/t.h,R=t.type==0?t.h*.21*(1.04-k):t.h*.27*sqrt(max(0,1-((k-.64)/.36)**2));
      if(k>lo&&q<R*.85){const s=hypot(...v),z=sin(p[0]*91.7+p[1]*37.3+p[2]*57.1)*43758.5,ch=z-floor(z);
        if(ch<s*dt*.42){const k2=.30+.4*ch*2;v[0]=v[0]*k2+(ch-.2)*3;v[1]*=k2;v[2]=v[2]*k2+(.3-ch)*3;for(let m=0;m<3;m++)this.w[m]*=.2;this.ev.push('leaf');this.tc=.05;return}}}}}
}
// portée d'un bâton selon la vitesse, sur terrain plat et sans vent
function flat(v,la,rpm){const b=new Ball(null);b.hit(v,la,0,rpm);let t=0;while(b.mode=='air'&&t<15){b.step(1/100);t+=.01}return[-b.p[2],b.apex,t]}
const tab={};
export function speedFor(club,dist,la=club.la,rpm=club.rpm){const k=club.id+la.toFixed(1)+'|'+(rpm/200|0);let T=tab[k];if(!T){T=tab[k]=[];for(let v=6;v<=84;v+=3)T.push([v,flat(v,la,rpm)[0]])}
  for(let i=1;i<T.length;i++)if(T[i][1]>=dist){const a=T[i-1],b=T[i];return max(3,a[0]+(b[0]-a[0])*(dist-a[1])/(b[1]-a[1]))}return 84}
export const puttSpeed=d=>sqrt(2*SURF.green.mu*G*max(.05,d));
export function windVec(w){return[sin(w.a)*w.s,-cos(w.a)*w.s]}
export{flat};
