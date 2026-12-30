// Matières du sol : textures procédurales (brins, sable) et code GLSL commun au terrain et aux couches d'herbe.
import * as T from 'three';
import{rng}from'./course.js';
const{sin,cos,PI,floor,min,max}=Math;
const wrapT=(t,a=8)=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=a;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t};
let M=null;
export function groundTextures(){if(M)return M;const N=512,r=rng(77);
  // --- herbe : des milliers de brins peints du plus creux au plus haut, tuile sans couture
  const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='rgb(52,58,40)';x.fillRect(0,0,N,N);x.lineCap='round';
  const n=17000;for(let i=0;i<n;i++){const h=i/n,a=r()*N,b=r()*N,l=(7+r()*13)*(.6+.6*h),t=-PI/2+(r()-.5)*2.1,k=.42+.62*h+(r()-.5)*.22,dry=r()<.07,warm=r();const R=(dry?205:104+34*warm)*k,G=(dry?186:150+12*r())*k,B=(dry?120:72+20*r())*k;
    x.strokeStyle=`rgb(${R|0},${G|0},${B|0})`;x.lineWidth=.9+r()*1.4;const bx=cos(t)*l,by=sin(t)*l,cx=(r()-.5)*7;for(const ox of[-N,0,N])for(const oy of[-N,0,N]){const X=a+ox,Y=b+oy;if(X<-24||X>N+24||Y<-24||Y>N+24)continue;x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+bx*.5+cx,Y+by*.5,X+bx,Y+by);x.stroke()}}
  const im=x.getImageData(0,0,N,N),d=im.data,L=new Float32Array(N*N);let m=[0,0,0];for(let i=0;i<N*N;i++){for(let k=0;k<3;k++)m[k]+=d[i*4+k];L[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255}m=m.map(v=>v/N/N);
  const col=new Uint8Array(N*N*4),nr=new Uint8Array(N*N*4),W=(i,j)=>L[((j+N)%N)*N+(i+N)%N];
  // bruit blanc adouci : hauteur de chaque brin pour les couches
  const w=new Float32Array(N*N);for(let i=0;i<w.length;i++)w[i]=r();
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*4;for(let q=0;q<3;q++)col[k+q]=min(255,d[k+q]/m[q]*118);col[k+3]=255;const dx=W(i-1,j)-W(i+1,j)+.5*(W(i-2,j)-W(i+2,j)),dy=W(i,j-1)-W(i,j+1)+.5*(W(i,j-2)-W(i,j+2));nr[k]=128+max(-1,min(1,dx*2.2))*127;nr[k+1]=128+max(-1,min(1,dy*2.2))*127;
      const g=(a,b)=>w[((j+b+N)%N)*N+(i+a+N)%N];let v=(g(0,0)*2+g(1,0)+g(0,1)+g(1,1))/5;v=(v-.5)*1.75+.5;nr[k+2]=max(0,min(255,v*255));nr[k+3]=255}
  // --- sable : grains, petits cailloux, creux
  const h=new Float32Array(N*N);for(let i=0;i<h.length;i++)h[i]=r();const sm=(s)=>{const o=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){let v=0,q=0;for(let b=-s;b<=s;b++)for(let a=-s;a<=s;a++){v+=h[((j+b+N)%N)*N+(i+a+N)%N];q++}o[j*N+i]=v/q}return o};
  const s1=sm(1),s4=sm(4),S=new Float32Array(N*N);for(let i=0;i<S.length;i++)S[i]=(h[i]-.5)*.25+(s1[i]-.5)*.9+(s4[i]-.5)*4;const sd=new Uint8Array(N*N*4),Z=(i,j)=>S[((j+N)%N)*N+(i+N)%N];
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*4;sd[k]=128+max(-1,min(1,(Z(i-1,j)-Z(i+1,j))*1.1))*127;sd[k+1]=128+max(-1,min(1,(Z(i,j-1)-Z(i,j+1))*1.1))*127;sd[k+2]=max(0,min(255,(S[j*N+i]*.55+.5)*255));sd[k+3]=h[j*N+i]>.992?255:0}
  const dt=a=>wrapT(new T.DataTexture(a,N,N));return M={gcol:dt(col),gnor:dt(nr),sand:dt(sd)}}
// Couleur et relief du sol. Même code pour le terrain et pour les couches de brins.
export const GROUND=`
uniform sampler2D uMap,uSh,uAux,uG,uGn,uSand,uNoise;uniform vec4 uBox;uniform float uT;uniform vec3 uSun,uSunC;uniform vec2 uWind;
vec2 gB;float gSh,gAo,gGm,gSm,gH;vec4 gSd;
float bandE(float c,float f){float w=clamp(fwidth(c)*1.5,.02,1.);return smoothstep(-w,w,sin(c)*f);}
vec3 ground(vec3 w,vec3 n,float dst){
 vec2 p=w.xz,uv=(p-uBox.xy)/uBox.zw;vec4 nz=texture2D(uNoise,p*.013);float nm=texture2D(uNoise,p*.11).r-.5;float wob=nm*1.1;
 vec4 sd=(.5-texture2D(uMap,uv))*16.;gSd=sd;float fw=clamp(dst*.0020,.012,1.2);
 float nr=exp(-dst*.085),md=exp(-dst*.022),fr2=exp(-dst*.007);
 mat2 r1=mat2(.8,.6,-.6,.8),r2=mat2(.28,.96,-.96,.28);
 vec2 pa=p*1.45,pb=r1*p*.52,pc=r2*p*.17+nz.xy*.6;
 vec3 ta=texture2D(uG,pa).rgb,tb=texture2D(uG,pb).rgb,tc=texture2D(uG,pc).rgb;
 vec2 na=texture2D(uGn,pa).rg-.5,nb=texture2D(uGn,pb).rg-.5,nc=texture2D(uGn,pc).rg-.5;nb=nb*r1;nc=nc*r2;
 vec3 one=vec3(.463);vec3 dF=one+(ta-one)*nr*.75+(tb-one)*md*.42+(tc-one)*fr2*.30;vec3 dR=one+(ta-one)*nr*.85+(tb-one)*md*.95+(tc-one)*fr2*.62;dF/=one;dR/=one;
 vec2 bF=na*nr*.9+nb*md*.45,bR=na*nr*1.3+nb*md*1.5+nc*fr2*.9;
 // herbe longue : mottes, zones sèches, foin
 vec2 cl=vec2(texture2D(uNoise,p*.21).g,texture2D(uNoise,p*.21+.37).b)-.5;float clump=texture2D(uNoise,p*.33).r;
 vec3 ro=mix(vec3(.062,.112,.030),vec3(.104,.150,.042),smoothstep(.28,.72,nz.r));float dry=smoothstep(.55,.80,texture2D(uNoise,p*.047).r);ro=mix(ro,vec3(.205,.196,.082),dry*.42);
 float dp=smoothstep(9.,17.,sd.r+wob*2.);ro=mix(ro,ro*vec3(.92,.80,.78)+vec3(.030,.018,.006),dp);ro*=dR*(.72+.56*clump*fr2+.28*(1.-fr2));
 // allée : bandes de tonte dont le reflet change selon l'angle de vue
 vec2 vh=normalize(w.xz-cameraPosition.xz+1e-4);vec2 a1=vec2(.83,.56),a2=vec2(-.83,.56);
 float s1=bandE(dot(p,a1)*.45,1.)*2.-1.,s2=bandE(dot(p,a2)*.45,1.)*2.-1.;float sheen=s1*(.055+.085*dot(vh,vec2(-a1.y,a1.x)))+s2*(.055+.085*dot(vh,vec2(-a2.y,a2.x)));
 vec3 fa=mix(vec3(.094,.176,.046),vec3(.118,.205,.056),nz.g);fa=mix(fa,vec3(.150,.215,.066),smoothstep(.60,.85,nz.b)*.35);fa*=1.+sheen*1.55;fa*=dF;
 float wf=smoothstep(fw,-fw,sd.r+wob*.25);vec3 col=mix(ro,fa,wf);gB=mix(bR+cl*.55,bF,wf);gH=mix(mix(.030,.046,dp)*(.55+.9*clump),.0105,wf);
 float se=smoothstep(2.2+fw,2.2-fw,sd.r+wob*.25)*(1.-wf);col=mix(col,mix(ro,fa,.55),se*.85);gB=mix(gB,mix(bR,bF,.5),se);gH=mix(gH,.022,se);
 float wt=smoothstep(fw,-fw,sd.a);float s3=bandE(p.y*1.9,1.)*2.-1.;vec3 te=vec3(.104,.194,.052)*(1.+s3*(.07-.10*vh.x))*dF;col=mix(col,te,wt);gB=mix(gB,bF*.8,wt);gH=mix(gH,.009,wt);
 float wc=smoothstep(1.3+fw,1.3-fw,sd.g);col=mix(col,vec3(.090,.178,.047)*dF,wc);gB=mix(gB,bF,wc);gH=mix(gH,.015,wc);
 // vert : tonte croisée très fine, grain serré
 gGm=smoothstep(fw,-fw,sd.g);vec2 g1=vec2(.6,.8),g2=vec2(-.8,.6);float s4=bandE(dot(p,g1)*2.6,1.)*2.-1.,s5=bandE(dot(p,g2)*2.6,1.)*2.-1.;
 vec3 tg=texture2D(uG,p*3.6).rgb;vec3 gn=mix(vec3(.132,.246,.072),vec3(.154,.274,.084),nz.r)*(1.+s4*(.045+.06*dot(vh,vec2(-g1.y,g1.x)))+s5*(.045+.06*dot(vh,vec2(-g2.y,g2.x))));
 gn*=1.+((tg-one)/one)*nr*.34+(tb-one)/one*md*.12;col=mix(col,gn,gGm);gB=mix(gB,(texture2D(uGn,p*3.6).rg-.5)*nr*.40,gGm);gH=mix(gH,.0045,gGm);
 // sable : grain, traits de râteau, creux doux, bord humide
 float sb=sd.b+wob*.35;gSm=smoothstep(fw,-fw,sb);
 if(gSm>.001){vec4 s=texture2D(uSand,p*2.3),t=texture2D(uSand,r1*p*.37);vec2 q=p+(nz.xy-.5)*5.+(texture2D(uNoise,p*.06).rg-.5)*1.6;float rk=exp(-dst*.10);float ph=q.x*96.+sin(q.y*1.7)*1.6;float rw=clamp(1.-fwidth(ph)*.45,0.,1.);
  float u=sin(q.x*3.1+q.y*1.3),v=sin(q.y*2.7-q.x*.9);vec2 sn=(s.rg-.5)*nr*1.5+(t.rg-.5)*md*.9+vec2(cos(ph)*.24*rw*rk,0.)+vec2(u,v)*.13;
  float gr=(s.b-.5)*nr*.55+(t.b-.5)*md*.30;vec3 sa=mix(vec3(.560,.470,.330),vec3(.660,.575,.430),clamp(nz.b*1.3-.1+gr,0.,1.))*(1.+gr*.5-.05*(sin(ph)*.5+.5)*rw*rk);sa+=s.a*nr*.35;
  float ed=smoothstep(-.95,-.03,sb);sa=mix(sa,sa*vec3(.52,.46,.40),ed*.85);col=mix(col,sa,gSm);gB=mix(gB,sn,gSm);gH=mix(gH,0.,gSm);}
 float lp=smoothstep(.65+fw,.05,sb)*(1.-gSm)*step(sb,.75+fw);col*=mix(vec3(1.),vec3(.62,.56,.50),lp*.8);gH=mix(gH,.045,lp);
 // rive humide
 vec4 ax=texture2D(uAux,uv);float ws=(.5-ax.b)*12.;float mud=smoothstep(1.5+nm*1.6,-.1,ws)*(1.-gGm)*(1.-wt);col=mix(col,mix(vec3(.060,.052,.034),vec3(.125,.112,.070),clump)*(.7+.6*tb.g),mud*.9);gH*=1.-mud;
 // lumière : ombres des arbres (qui bougent avec le vent), relief, nuages
 vec2 sw=(texture2D(uNoise,p*.045+uT*.028*uWind).rg-.5)*(.7+.9*length(uWind)*.25);float sh=texture2D(uSh,(p+sw-uBox.xy)/uBox.zw).r;
 float fl=texture2D(uNoise,p*.42+sw*.6).r*.6+texture2D(uNoise,p*1.3+sw).g*.4;sh=clamp(sh+smoothstep(.50,.74,fl)*.55*smoothstep(.02,.45,sh)*(1.-sh),0.,1.);
 float cs=texture2D(uNoise,p*.0011+uT*.0011).r*.65+texture2D(uNoise,p*.0033+uT*.0016).g*.35;cs=mix(.50,1.,smoothstep(.36,.56,cs));
 gSh=sh*ax.r*cs;gAo=ax.g*mix(1.,.80,(1.-sh)*.6);
 return col;}
`;
// à insérer dans un MeshLambertMaterial : lumière du sol
export function patchLight(f){return f.replace('#include <normal_fragment_maps>',`vec3 wn=normalize(vec3(vNw.x*1.45+gB.x,vNw.y,vNw.z*1.45+gB.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`)
  .replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\nreflectedLight.directDiffuse*=mix(.05,1.,gSh);reflectedLight.indirectDiffuse*=gAo*mix(.86,1.,gSh);\n{vec3 vv=normalize(cameraPosition-vW);float tr=pow(max(dot(-vv,uSun),0.),4.);reflectedLight.directDiffuse+=diffuseColor.rgb*uSunC*tr*.55*gSh*(1.-gSm);}')}
