// Parcours « Vert Boréal » : 9 trous originaux. Tout le relief et toutes les surfaces sortent d'ici,
// autant pour la physique que pour l'affichage. Unités : mètres. Le départ est à (0,0), on joue vers -Z ; d = -z.
const {sin,cos,abs,min,max,hypot,atan2,floor,PI,exp,sqrt}=Math;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
export function rng(s){s=(s|0)||1;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const h2=(x,y,s)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,69069)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
export function noise(x,y,s=0){const i=floor(x),j=floor(y);let u=x-i,v=y-j;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);
  return mix(mix(h2(i,j,s),h2(i+1,j,s),u),mix(h2(i,j+1,s),h2(i+1,j+1,s),u),v)*2-1}
// line : [x, d, altitude] ; b : trappes [x,d,rayon] ; w : lacs [x,d,rx,rd] ou ruisseaux {l:[[x,d]…],r}
export const HOLES=[
 {n:'Le Réveil',par:4,line:[[0,0,3],[4,120,1],[16,230,0],[34,338,2]],w:34,f:[60,305],g:[13,.02,-.014],b:[[48,212,8],[12,322,6],[54,331,6.5],[-26,196,7]],wa:[]},
 {n:'La Mare aux Huards',par:3,line:[[0,0,4],[2,75,0],[4,148,1.5]],w:26,f:[112,134],g:[13,-.018,.018],b:[[-13,142,5.5],[21,152,5]],wa:[[4,84,34,27]]},
 {n:'La Grande Coulée',par:5,line:[[0,0,2],[-10,130,0],[-46,250,3],[-28,370,1],[14,478,4]],w:36,f:[65,440],g:[14,.016,.02],b:[[-66,232,8],[-14,262,7],[-52,372,7],[0,462,6],[32,470,6],[14,452,4.5]],wa:[]},
 {n:'Le Coude du Lac',par:4,line:[[0,0,3],[8,120,1],[2,215,1],[-46,298,1.5],[-88,352,2]],w:33,f:[60,320],g:[13,-.02,-.012],b:[[30,214,8],[-70,340,5.5],[-94,370,6]],wa:[[-58,190,44,68]]},
 {n:'Le Belvédère',par:3,line:[[0,0,21],[1,60,8],[0,128,0]],w:24,f:[100,116],g:[12,.014,-.022],b:[[-16,124,5.5],[15,117,5],[6,146,5.5]],wa:[{l:[[-90,96],[-30,90],[20,97],[90,86]],r:4}]},
 {n:'La Tentation',par:4,line:[[0,0,4],[10,110,1],[28,200,3],[30,284,5]],w:28,f:[55,255],g:[11,-.022,.012],b:[[6,196,7],[46,214,7.5],[14,262,6],[46,272,6],[30,250,4.5]],wa:[[-34,224,24,36]]},
 {n:'Le Ruisseau des Castors',par:5,line:[[0,0,2],[6,140,0],[34,265,1],[46,390,3],[22,498,6]],w:35,f:[65,462],g:[14,.02,.014],b:[[-18,205,8],[60,236,7.5],[28,376,7],[4,488,6],[40,484,6.5]],wa:[{l:[[-110,300],[-30,312],[40,322],[74,306],[140,318]],r:5},{l:[[-120,452],[-40,446],[20,452],[90,462]],r:4}]},
 {n:'Les Épinettes',par:4,line:[[0,0,0],[-4,120,3],[-10,250,8],[6,386,15]],w:27,f:[60,350],g:[12.5,.012,.026],b:[[-30,238,7.5],[-10,372,6],[23,380,6]],wa:[],dense:1},
 {n:'Le Retour au Chalet',par:4,line:[[0,0,5],[-8,120,2],[-4,235,1],[22,366,1.5]],w:35,f:[60,336],g:[14.5,-.016,.02],b:[[-34,226,8.5],[2,356,6],[4,378,5]],wa:[[74,298,42,92]],lodge:1}];
export const SURF={tee:{mu:.13,e:.95,f:.55},fairway:{mu:.115,e:.95,f:.55},green:{mu:.056,e:.72,f:.75},fringe:{mu:.10,e:.85,f:.65},rough:{mu:.42,e:.62,f:.85},deep:{mu:.75,e:.42,f:.95},sand:{mu:1.5,e:.16,f:1},water:{mu:1,e:0,f:1}};
export class Course{
  constructor(i,pinSeed=0){
    const H=this.H=HOLES[i];this.i=i;this.seed=i*17+5;const r=rng(this.seed*99+7);
    // ligne centrale lissée
    const L=H.line,P=this.P=[];const at=(k,j)=>L[clamp(k,0,L.length-1)][j];
    for(let k=0;k<L.length-1;k++)for(let s=0;s<14;s++){const t=s/14,f=j=>{const a=at(k-1,j),b=at(k,j),c=at(k+1,j),d=at(k+2,j);return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)};P.push([f(0),f(1),f(2),0])}
    P.push([...L[L.length-1],0]);for(let k=1;k<P.length;k++)P[k][3]=P[k-1][3]+hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]);
    this.len=P[P.length-1][3];const e=L[L.length-1];this.gx=e[0];this.gz=-e[1];this.gy=e[2]+.7;
    this.blob=(ph=>(a)=>1+.13*sin(2*a+ph)+.07*sin(3*a+ph*2.3)+.03*sin(5*a+ph))(r()*6.3);
    this.bumps=[0,1,2,3].map(k=>{const a=r()*6.3,q=(.35+.5*r())*H.g[0];return[this.gx+cos(a)*q,this.gz+sin(a)*q,(k%2?-1:1)*(.10+.12*r()),4+3*r()]});
    this.bk=H.b.map(b=>({x:b[0],z:-b[1],r:b[2],ph:r()*6.3}));
    this.wt=H.wa.map(w=>{if(w.l){const y=min(...w.l.map(p=>this.base(p[0],-p[1],1)));return{l:w.l.map(p=>[p[0],-p[1]]),r:w.r,y:y-.9}}
      const o={x:w[0],z:-w[1],rx:w[2],rz:w[3],ph:r()*6.3};let y=1e9;for(let a=0;a<6.3;a+=.4)y=min(y,this.base(o.x+cos(a)*o.rx,o.z+sin(a)*o.rz,1));o.y=y-.7;return o});
    const m=95;this.x0=min(...P.map(p=>p[0]))-m;this.x1=max(...P.map(p=>p[0]))+m;this.z1=45;this.z0=-max(...P.map(p=>p[1]))-m;
    this.teeY=this.base(0,0,1);
    // drapeau : endroit assez plat du vert
    const rp=rng(this.seed*31+pinSeed*7+3);let best=9;this.px=this.gx;this.pz=this.gz;
    for(let k=0;k<24;k++){const a=rp()*6.3,q=H.g[0]*.62*sqrt(rp()),x=this.gx+cos(a)*q,z=this.gz+sin(a)*q,n=this.normal(x,z,.6),s=hypot(n[0],n[2]);if(this.greenS(x,z)<-3.6&&s<best-.004){best=s;this.px=x;this.pz=z;if(k>7)break}}
    this.py=this.height(this.px,this.pz);
    this.trees=this.plant();this.hash={};for(const t of this.trees)if(t.near){const k=floor(t.x/10)+','+floor(t.z/10);(this.hash[k]||=[]).push(t)}
  }
  near(x,z){ // point le plus proche de la ligne : [distance signée, altitude, longueur]
    const P=this.P,d=-z;let b=1e18,k0=0,t0=0;
    for(let k=0;k<P.length-1;k++){const a=P[k],c=P[k+1],ux=c[0]-a[0],uy=c[1]-a[1],t=clamp(((x-a[0])*ux+(d-a[1])*uy)/(ux*ux+uy*uy)),q=(x-a[0]-ux*t)**2+(d-a[1]-uy*t)**2;if(q<b){b=q;k0=k;t0=t}}
    const a=P[k0],c=P[k0+1];return[sqrt(b),mix(a[2],c[2],t0),mix(a[3],c[3],t0)]}
  base(x,z,raw){const n=this.near(x,z),q=n[0],w=smooth(8,60,q);
    let h=n[1]+noise(x*.021,z*.021,this.seed)*(.9+2.4*w)+noise(x*.055,z*.055,this.seed+1)*(.28+.8*w);
    h+=max(0,q-48)*.10*(1+.6*noise(x*.012,z*.012,this.seed+3))+max(0,q-75)*.12;return h}
  greenS(x,z){const u=x-this.gx,v=z-this.gz,l=hypot(u,v),R=this.H.g[0]*this.blob(atan2(v,u));return l-R}
  greenY(x,z){const g=this.H.g;let h=this.gy+(x-this.gx)*g[1]+(z-this.gz)*g[2];for(const b of this.bumps)h+=b[2]*exp(-((x-b[0])**2+(z-b[1])**2)/(2*b[3]*b[3]));return h}
  bunkS(x,z){let s=99;for(const b of this.bk){const u=x-b.x,v=z-b.z,l=hypot(u,v);if(l<b.r*2+12){const a=atan2(v,u);s=min(s,l-b.r*(1+.22*sin(2*a+b.ph)+.13*sin(3*a+b.ph*1.7)))}}return s}
  waterS(x,z){let s=99,y=-99;for(const w of this.wt){let q;
      if(w.l){q=1e9;for(let k=0;k<w.l.length-1;k++){const a=w.l[k],c=w.l[k+1],ux=c[0]-a[0],uz=c[1]-a[1],t=clamp(((x-a[0])*ux+(z-a[1])*uz)/(ux*ux+uz*uz));q=min(q,hypot(x-a[0]-ux*t,z-a[1]-uz*t))}q-=w.r*(1+.25*noise(x*.08,z*.08,9))}
      else{const u=(x-w.x)/w.rx,v=(z-w.z)/w.rz,l=hypot(u,v),a=atan2(v,u);q=(l/(1+.11*sin(2*a+w.ph)+.07*sin(3*a+w.ph*2)+.03*sin(5*a))-1)*min(w.rx,w.rz)}
      if(q<s){s=q;y=w.y}}return[s,y]}
  fairS(x,z,n){n=n||this.near(x,z);const f=this.H.f,q=n[2],w=this.H.w/2*(1+.16*sin(q*.028+this.seed)+.08*sin(q*.071));
    const e=max(f[0]-q,q-f[1]);const a=n[0]-w;return e<=-w?a:(()=>{const k=w,u=max(0,e+k),v=n[0];return hypot(u,v)-w})()}
  teeS(x,z){return max(abs(x)-4.2,abs(z)-5.5)}
  height(x,z){
    let h=this.base(x,z);const g=this.greenS(x,z);
    const t=hypot(max(0,abs(x)-4.5),max(0,abs(z)-6));if(t<9)h=mix(this.teeY+.35,h,smooth(0,9,t));
    if(g<20)h=mix(this.greenY(x,z),h,smooth(2,20,g));
    const w=this.waterS(x,z);
    if(w[0]<16){const s=w[0];h=s<0?mix(w[1]-.05,w[1]-1.8,smooth(0,-9,s)):mix(w[1]-.05,h,smooth(0,16,s));if(g<2)h=max(h,this.greenY(x,z))}
    const b=this.bunkS(x,z);if(b<2.2){h+=.16*smooth(2.2,.3,b);if(b<.3)h-=1.05*smooth(.3,-2.6,b)}
    return h}
  normal(x,z,e=.15){const a=this.height(x-e,z),b=this.height(x+e,z),c=this.height(x,z-e),d=this.height(x,z+e),nx=(a-b)/(2*e),nz=(c-d)/(2*e),l=1/hypot(nx,1,nz);return[nx*l,l,nz*l]}
  surface(x,z){
    if(x<this.x0||x>this.x1||z<this.z0||z>this.z1)return'ob';
    const g=this.greenS(x,z);if(g<0)return'green';
    if(this.waterS(x,z)[0]<-.15)return'water';
    if(this.bunkS(x,z)<0)return'sand';if(g<1.3)return'fringe';
    if(this.teeS(x,z)<0)return'tee';const n=this.near(x,z),f=this.fairS(x,z,n);
    return f<0?'fairway':f<13?'rough':'deep'}
  plant(){const r=rng(this.seed*7+1),T=[],H=this.H;
    for(let x=this.x0-25;x<this.x1+25;){const sx=6.6;for(let z=this.z0-25;z<this.z1+20;z+=6.6){
        const X=x+(r()-.5)*5.6,Z=z+(r()-.5)*5.6,n=this.near(X,Z),f=this.fairS(X,Z,n),k=r(),sp=r(),sz=r(),ro=r();
        const out=X<this.x0||X>this.x1||Z<this.z0||Z>this.z1;
        if(n[0]<(n[2]<70?13+n[2]*.05:19)||f<(H.dense?7:10)||this.greenS(X,Z)<15||this.bunkS(X,Z)<4||this.waterS(X,Z)[0]<3.5||(H.lodge&&abs(X-this.gx+18)<24&&Z-this.gz>-58&&Z-this.gz<-8)||hypot(X,Z)<16||(abs(X)<14&&Z>0))continue;
        const g=noise(X*.022,Z*.022,this.seed+8),dn=H.dense?.62:.34+.3*g;if(!out&&k>dn+smooth(18,55,n[0])*.45)continue;if(n[0]>75&&k>.55)continue;
        const s=noise(X*.017,Z*.017,this.seed+4)+(sp-.5)*1.1+(H.dense?.4:.1),type=s>-.02?0:s>-.42?1:2; // épinette, bouleau, érable
        const h=(type==0?11+9*sz:type==1?9+6*sz:9+5*sz)*(1+.15*g);
        T.push({x:X,z:Z,y:this.height(X,Z)-.12,h,type,rot:ro*6.28,near:n[0]<44&&!out,tint:r()})}
      x+=sx}return T}
}
