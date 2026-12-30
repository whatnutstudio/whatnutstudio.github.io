// Garde-robe : dessine le tissu du golfeur sur son patron de couture (devant, dos, manches, jambes…).
// Le patron suit le corps : une rayure du devant se poursuit dans le dos et bouge avec l'épaule.
import * as T from 'three';
import{rng}from'./course.js';
const{sin,cos,PI,floor,min,max,random}=Math;
export const PATT={uni:'Uni',rayures:'Rayures fines',marin:'Marinière',poitrine:'Bande',blocs:'Blocs',carreaux:'Carreaux',losanges:'Losanges',pois:'Pois',chevron:'Chevrons',epinettes:'Épinettes',boreale:'Aurore'};
export const BPATT={uni:'Uni',lignes:'Lignes fines',carreaux:'Carreaux',losanges:'Losanges',pois:'Pois',camo:'Camouflage'};
export const DEF={skin:'#d29a78',hair:'#4a3020',brow:'#4a3020',lip:'#b5705c',top:'polo',topC:'#1f6f5c',topC2:'#f0ede4',topP:'uni',bot:'pantalon',botC:'#d8cdb8',botC2:'#8b7b5e',botP:'uni',hat:'casquette',hatC:'#f4f4f2',hatC2:'#1f6f5c',shoeC:'#f3f3f1',shoeC2:'#1f6f5c',glove:'#f7f7f5',belt:'#5a3a22'};
export const ENUM={top:['polo','long'],bot:['pantalon','bermuda','jupe'],hat:['casquette','bob','tuque'],topP:Object.keys(PATT),botP:Object.keys(BPATT)};
const hx=c=>{const q=parseInt(c.slice(1),16);return[q>>16,q>>8&255,q&255]},rg=(c,k)=>{const q=hx(c);return`rgb(${q.map(v=>max(0,min(255,v*k))|0)})`},al=(c,a)=>`rgba(${hx(c)},${a})`,lum=c=>{const q=hx(c);return(q[0]*.3+q[1]*.59+q[2]*.11)/255},mixc=(a,b,t)=>{const p=hx(a),q=hx(b);return`rgb(${p.map((v,i)=>v+(q[i]-v)*t|0)})`};
function tree(x,X,Y,h){x.beginPath();for(let i=0;i<3;i++){const y=Y-h+i*h*.24,w=h*(.16+.09*i);x.moveTo(X,y);x.lineTo(X+w,y+h*.36);x.lineTo(X-w,y+h*.36);x.closePath()}x.rect(X-h*.035,Y-h*.2,h*.07,h*.2);x.fill()}
// motif dans un rectangle ; v0 : hauteur de référence commune, S : pixels par mètre, ox : centre
function pattern(x,R,P,c1,c2,S,ox,v0,bottom){const[X,Y,W,H]=R;x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.fillStyle=c1;x.fillRect(X,Y,W,H);x.fillStyle=c2;x.strokeStyle=c2;const m=S;
  const rows=(p,f)=>{for(let y=v0+floor((Y-v0)/p-1)*p;y<Y+H+p;y+=p)f(y)},cols=(p,f)=>{for(let q=ox+floor((X-ox)/p-1)*p;q<X+W+p;q+=p)f(q)};
  if(P=='rayures')rows(.026*m,y=>x.fillRect(X,y,W,.006*m));
  if(P=='marin')rows(.058*m,y=>x.fillRect(X,y,W,.026*m));
  if(P=='poitrine'){x.fillRect(X,v0+.175*m,W,.085*m);x.globalAlpha=.55;x.fillRect(X,v0+.272*m,W,.012*m)}
  if(P=='blocs'){x.fillRect(X,Y,W,v0+.19*m-Y);x.fillStyle=mixc(c1,c2,.45);x.fillRect(X,v0+.19*m,W,.022*m)}
  if(P=='lignes')cols(.024*m,q=>{x.globalAlpha=.6;x.fillRect(q,Y,max(1,.0022*m),H)});
  if(P=='carreaux'){const p=.066*m;x.globalAlpha=.30;rows(p,y=>x.fillRect(X,y,W,p*.42));cols(p,q=>x.fillRect(q-p*.21,Y,p*.42,H));x.globalAlpha=.75;rows(p,y=>x.fillRect(X,y+p*.70,W,max(1,p*.045)));cols(p,q=>x.fillRect(q+p*.49,Y,max(1,p*.045),H));x.globalAlpha=.35;x.fillStyle=lum(c1)>.5?'#000':'#fff';rows(p,y=>x.fillRect(X,y+p*.19,W,max(1,p*.03)));cols(p,q=>x.fillRect(q-p*.015,Y,max(1,p*.03),H))}
  if(P=='losanges'){const p=.085*m,h=p*1.7;let r=0;rows(h/2,y=>{r=Math.round((y-v0)/(h/2));cols(p,q=>{const Q=q+(r&1?p/2:0);x.globalAlpha=r&1?.9:.38;x.beginPath();x.moveTo(Q,y-h/2);x.lineTo(Q+p/2,y);x.lineTo(Q,y+h/2);x.lineTo(Q-p/2,y);x.fill()})});x.globalAlpha=.65;x.setLineDash([.006*m,.005*m]);x.lineWidth=max(1,.0018*m);x.strokeStyle=lum(c1)>.5?'#222':'#fff';for(let k=-30;k<30;k++){x.beginPath();x.moveTo(ox+k*p+p/2-60*p/2,v0-30*h);x.lineTo(ox+k*p+p/2+60*p/2,v0+30*h);x.moveTo(ox+k*p+p/2+60*p/2,v0-30*h);x.lineTo(ox+k*p+p/2-60*p/2,v0+30*h);x.stroke()}}
  if(P=='pois'){const p=.030*m;let r;rows(p*.86,y=>{r=Math.round((y-v0)/(p*.86));cols(p,q=>{x.beginPath();x.arc(q+(r&1?p/2:0),y,.0048*m,0,7);x.fill()})})}
  if(P=='chevron'){const p=.10*m;x.lineWidth=.012*m;rows(.046*m,y=>{x.beginPath();for(let q=ox-8*p,i=0;q<=X+W+p;q+=p/2,i++)x[i?'lineTo':'moveTo'](q,y+(i&1?.030*m:0));x.stroke()})}
  if(P=='epinettes'){const p=.062*m;let r;rows(p*.95,y=>{r=Math.round((y-v0)/(p*.95));cols(p,q=>{const n=(r*7+Math.round((q-ox)/p)*13)&3;x.globalAlpha=[.95,.6,.8,.45][n];tree(x,q+(r&1?p/2:0),y+p*.4,p*(.62+.08*n))})})}
  if(P=='boreale'){const q=x.createLinearGradient(0,v0,0,v0+.60*m);q.addColorStop(0,c2);q.addColorStop(.42,mixc(c1,c2,.55));q.addColorStop(1,c1);x.fillStyle=q;x.fillRect(X,Y,W,H);x.lineCap='round';for(let k=0;k<7;k++){x.globalAlpha=.20;x.strokeStyle=k&1?'#ffffff':c2;x.lineWidth=(.010+.004*k)*m;x.beginPath();for(let q=X-10;q<X+W+20;q+=8){const u=(q-ox)/m,y=v0+(.07+.055*k+.022*sin(u*13+k*1.7)+.012*sin(u*29+k))*m;x[q==X-10?'moveTo':'lineTo'](q,y)}x.stroke()}}
  if(P=='camo'){const r=rng(9);const A=[mixc(c1,c2,.55),c2,mixc(c1,'#000000',.30)];for(let i=0;i<W*H/1500;i++){x.fillStyle=A[i%3];const a=X+r()*W,b=Y+r()*H;x.beginPath();for(let k=0;k<9;k++){const t=k/9*6.283,R=(.018+.022*r())*m;x[k?'lineTo':'moveTo'](a+cos(t)*R*1.5,b+sin(t)*R)}x.fill()}}
  x.restore()}
const stitch=(x,pts,c,w=1.4,d=[5,3.5])=>{x.save();x.setLineDash(d);x.strokeStyle=c;x.lineWidth=w;x.beginPath();pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](...p));x.stroke();x.restore()};
const line=(x,pts,c,w)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](...p));x.stroke()};
const soft=(x,X,Y,W,H,a,c='0,0,0')=>{const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(${c},${a})`);g.addColorStop(1,`rgba(${c},0)`);x.save();x.translate(X,Y);x.scale(W,H);x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()};
export function atlas(k,lm,q=1){const c=document.createElement('canvas');c.width=2048*q;c.height=1024*q;const x=c.getContext('2d');x.scale(q,q);const L=k,r=rng(4);
  x.fillStyle='#fff';x.fillRect(0,0,2048,1024);
  const dk=al('#000000',.30),st=lum(L.topC)>.45?'rgba(0,0,0,.34)':'rgba(255,255,255,.42)',H=(lm.ptop-lm.waist+.04)*960;
  // ---- haut : devant, dos, manches (même hauteur de référence = motifs qui se suivent)
  const v0=6+(lm.ptop-lm.ny)*960;
  for(const[X,cx,fr]of[[0,280,1],[560,840,0]]){pattern(x,[X,0,560,640],L.topP,L.topC,L.topC2,960,cx,v0);
    // plis et volume doux
    for(let i=0;i<9;i++)soft(x,cx+(r()-.5)*420,H-30-r()*150,20+r()*24,50+r()*60,.10);soft(x,X+16,230,46,190,.24);soft(x,X+544,230,46,190,.24);soft(x,cx,H,300,46,.26);soft(x,cx,170,170,80,.07,'255,255,255');
    line(x,[[X+2,0],[X+2,640]],dk,3);line(x,[[X+558,0],[X+558,640]],dk,3);
    stitch(x,[[X,H-16],[X+560,H-16]],st);
    const sy=v0+.055*960;for(const s of[-1,1]){line(x,[[cx+s*60,v0-8],[cx+s*215,sy]],dk,2);stitch(x,[[cx+s*60,v0-2],[cx+s*215,sy+6]],st)}
    if(!fr){line(x,[[cx-205,v0+92],[cx+205,v0+92]],dk,2.2);stitch(x,[[cx-205,v0+98],[cx+205,v0+98]],st);if(L.top=='long'){x.fillStyle=al(L.topC2,.9);x.font='800 30px "Barlow Condensed",sans-serif';x.textAlign='center';x.fillText('BORÉAL',cx,v0+78)}}
    else{if(L.top=='polo'){ // patte de boutonnage
        const p0=v0+14,p1=v0+.165*960;x.fillStyle=L.topP=='boreale'?L.topC2:L.topC;x.fillRect(cx-15,p0,30,p1-p0);soft(x,cx+16,(p0+p1)/2,7,(p1-p0)/2,.35);line(x,[[cx-15,p0],[cx-15,p1],[cx+15,p1],[cx+15,p0]],dk,2);stitch(x,[[cx-11,p0],[cx-11,p1-4],[cx+11,p1-4],[cx+11,p0]],st,1.2,[4,3]);
        for(let i=0;i<3;i++){const y=p0+34+i*40;x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.arc(cx+1,y+1.5,6.4,0,7);x.fill();x.fillStyle=lum(L.topC)>.7?'#d9d4c6':'#f4f1e6';x.beginPath();x.arc(cx,y,5.8,0,7);x.fill();x.fillStyle='rgba(0,0,0,.5)';for(const[a,b]of[[-1.8,-1.8],[1.8,-1.8],[-1.8,1.8],[1.8,1.8]])x.fillRect(cx+a-.7,y+b-.7,1.4,1.4)}}
      else{line(x,[[cx,v0-10],[cx,v0+.17*960]],'rgba(20,20,20,.7)',7);stitch(x,[[cx,v0-10],[cx,v0+.17*960]],'#c9ccd0',4,[2.5,2.5]);x.fillStyle='#d6d8da';x.fillRect(cx-3,v0+.17*960-6,6,16)}
      x.fillStyle=lum(L.topC)>.55?(L.topC2=='#f0ede4'?'#1f6f5c':L.topC2):'#f4f1e6';tree(x,cx+88,v0+150,30)}}
  for(const cx of[1270,1570]){pattern(x,[cx-150,0,300,400],L.topP,L.topC,L.topC2,640,cx,4+.06*640+ -.02*640);const e=L.top=='long'?lm.la:lm.slv,y=4+(e+.06)*640;line(x,[[cx-150,4+.052*640],[cx+150,4+.052*640]],dk,3);stitch(x,[[cx-150,9+.052*640],[cx+150,9+.052*640]],st);
    if(L.top=='polo'){x.fillStyle=L.topC2;x.fillRect(cx-150,y-13,300,40);line(x,[[cx-150,y-13],[cx+150,y-13]],dk,1.4);x.fillStyle=al(L.topC,.8);x.fillRect(cx-150,y-8,300,2.5)}else{x.fillStyle=mixc(L.topC,'#000000',.18);x.fillRect(cx-150,y-28,300,60);for(let i=-150;i<150;i+=6)line(x,[[cx+i,y-28],[cx+i,y+20]],'rgba(0,0,0,.16)',2);stitch(x,[[cx-150,y-31],[cx+150,y-31]],st);for(let i=0;i<4;i++)soft(x,cx+(r()-.5)*160,4+(lm.la*.52+.06)*640+(r()-.5)*30,60,6,.20)}
    soft(x,cx-150,120,34,190,.22);soft(x,cx+150,120,34,190,.22)}
  // cols
  x.fillStyle=L.topP=='uni'||L.topC2=='#f0ede4'?L.topC2:L.topC;x.fillRect(860,640,252,86);x.fillStyle='rgba(0,0,0,.20)';x.fillRect(860,663,252,5);stitch(x,[[862,720],[1110,720]],lum(L.topC2)>.45?'rgba(0,0,0,.3)':'rgba(255,255,255,.4)',1.2,[4,3]);for(let i=0;i<250;i+=3)line(x,[[862+i,640],[862+i,726]],'rgba(0,0,0,.05)',1);
  x.fillStyle=mixc(L.topC,'#000000',.10);x.fillRect(860,726,252,90);for(let i=0;i<250;i+=4)line(x,[[862+i,728],[862+i,816]],'rgba(0,0,0,.12)',1.4);line(x,[[985-124,726],[985-124,816]],'#333',5);line(x,[[1109,726],[1109,816]],'#333',5);
  // ---- bas
  const sb=lum(L.botC)>.4?'rgba(0,0,0,.30)':'rgba(255,255,255,.34)',Y=m=>404+(lm.waist+.03-m)*600;
  for(const[X,fr]of[[1120,1],[1520,0]]){const cx=X+200;pattern(x,[X,400,400,624],L.botP,L.botC,L.botC2,600,cx,Y(lm.waist));const cr=Y(lm.cro);
    for(let i=0;i<7;i++)soft(x,cx+(r()-.5)*150,cr+(r()-.5)*44,52,12,.07);for(const s of[-1,1]){const lx=cx+s*62;soft(x,lx,Y(lm.knee),48,34,fr?.06:.13);for(let i=0;i<4;i++)soft(x,lx+(r()-.5)*30,Y(lm.knee)+(r()-.5)*60,52,11,.055);
      if(L.bot=='pantalon'){line(x,[[lx,cr+20],[lx,1024]],'rgba(0,0,0,.13)',3);line(x,[[lx+2.5,cr+20],[lx+2.5,1024]],'rgba(255,255,255,.12)',2);for(let i=0;i<5;i++)soft(x,lx+(r()-.5)*30,Y(lm.ankle+.03)+(r()-.5)*44,50,10,.08)}
      const h=L.bot=='bermuda'?Y(lm.berm):Y(lm.ankle-.04);stitch(x,[[lx-62,h-15],[lx+62,h-15]],sb);
      if(fr){line(x,[[cx+s*50,Y(lm.waist-.012)],[cx+s*94,Y(lm.waist-.125)]],dk,2.6);stitch(x,[[cx+s*46,Y(lm.waist-.014)],[cx+s*89,Y(lm.waist-.127)]],sb)}
      else{const a=cx+s*48,b=Y(lm.waist-.085);line(x,[[a-32,b],[a+32,b]],dk,3);stitch(x,[[a-33,b-5],[a+33,b-5],[a+33,b+5],[a-33,b+5],[a-33,b-5]],sb,1.2);x.fillStyle='#3a352c';x.beginPath();x.arc(a,b+10,3.6,0,7);x.fill()}
      line(x,[[cx+s*(fr?94:94),Y(lm.waist)],[cx+s*108,1024]],'rgba(0,0,0,.12)',2)}
    if(fr){line(x,[[cx+2,Y(lm.waist)],[cx+2,cr-6]],dk,2.4);stitch(x,[[cx+16,Y(lm.waist)],[cx+16,cr-46],[cx+4,cr-22]],sb)}else line(x,[[cx,Y(lm.waist)],[cx,cr]],dk,2.4);
    for(const o of[-104,-60,0,60,104])if(!(fr&&o==0)){x.fillStyle=L.botC;x.fillRect(cx+o-6,400,12,26);line(x,[[cx+o-6,400],[cx+o-6,426],[cx+o+6,426],[cx+o+6,400]],dk,1.4)}}
  pattern(x,[1722,0,326,400],L.botP,L.botC,L.botC2,800,1884,6+.03*800);const jy=6+(lm.waist+.03-lm.jupe)*800;for(let i=0;i<13;i++){const X=1729+i*25.8;const g=x.createLinearGradient(X,0,X+25.8,0);g.addColorStop(0,'rgba(0,0,0,.30)');g.addColorStop(.25,'rgba(0,0,0,.02)');g.addColorStop(.8,'rgba(255,255,255,.10)');g.addColorStop(1,'rgba(0,0,0,.12)');x.fillStyle=g;x.fillRect(X,110,25.8,290)}x.fillStyle=L.botC2;x.globalAlpha=.8;x.fillRect(1722,jy-18,326,6);x.globalAlpha=1;stitch(x,[[1722,jy-7],[2048,jy-7]],sb);
  // ---- chapeau
  const hs=lum(L.hatC)>.45?'rgba(0,0,0,.30)':'rgba(255,255,255,.40)';
  if(L.hat=='tuque'){x.fillStyle=L.hatC;x.fillRect(0,640,562,182);x.fillStyle=L.hatC2;x.fillRect(0,672,562,16);x.fillRect(0,696,562,6);for(let i=0;i<28;i++)tree(x,10+i*20,734,22);for(let j=640;j<822;j+=7)for(let i=0;i<562;i+=8){line(x,[[i,j],[i+4,j+5],[i+8,j]],'rgba(0,0,0,.17)',1.6)}x.fillStyle=L.hatC2;x.fillRect(562,740,294,92);for(let i=0;i<290;i+=7)line(x,[[566+i,740],[566+i,832]],'rgba(0,0,0,.26)',2.6)}
  else{x.fillStyle=L.hatC;x.fillRect(0,640,562,182);for(let i=0;i<=6;i++){const X=4+(i+.5)/6*552;line(x,[[X,640],[X,822]],dk,2);stitch(x,[[X-5,640],[X-5,822]],hs,1.2,[4,3]);stitch(x,[[X+5,640],[X+5,822]],hs,1.2,[4,3])}stitch(x,[[0,652],[562,652]],hs);
    // écusson devant (l'atlas est lu de bas en haut sur la calotte)
    x.save();x.translate(4+.25*552,694);x.scale(-1,-1);x.fillStyle=L.hatC2;x.beginPath();x.ellipse(0,0,27,27,0,0,7);x.fill();x.fillStyle=L.hatC;tree(x,0,18,38);x.restore();
    x.fillStyle=L.hat=='bob'?L.hatC:L.hatC2=='#1f6f5c'&&L.hatC=='#f4f4f2'?L.hatC:L.hatC2;x.fillRect(562,640,294,102);const vs=lum(L.hat=='bob'?L.hatC:L.hatC2)>.45?'rgba(0,0,0,.24)':'rgba(255,255,255,.34)';for(let i=0;i<6;i++)stitch(x,[[562,652+i*14],[856,652+i*14]],vs,1.1,[4,3]);if(L.hat=='bob'){x.fillStyle=L.hatC2;x.fillRect(562,640,294,9)}}
  // ---- souliers : u = talon → bout, v = tour (0 = côté, 90° = dessus)
  const sv=t=>836+t/360*180;x.fillStyle=L.shoeC;x.fillRect(0,830,404,194);x.fillStyle=L.shoeC2;x.fillRect(6,830,60,194);x.beginPath();x.moveTo(120,sv(0));x.lineTo(180,sv(0));x.lineTo(210,sv(62));x.lineTo(165,sv(62));x.fill();x.beginPath();x.moveTo(120,sv(180));x.lineTo(180,sv(180));x.lineTo(210,sv(118));x.lineTo(165,sv(118));x.fill();
  x.fillStyle=mixc(L.shoeC,'#000000',.12);x.fillRect(130,sv(74),140,sv(106)-sv(74));for(let i=0;i<7;i++){line(x,[[142+i*19,sv(70)],[152+i*19,sv(110)]],lum(L.shoeC)>.5?'#fff':'#ddd',5);line(x,[[142+i*19,sv(70)+2.5],[152+i*19,sv(110)+2.5]],'rgba(0,0,0,.28)',1.4)}
  line(x,[[296,sv(20)],[312,sv(90)],[296,sv(160)]],'rgba(0,0,0,.25)',2);stitch(x,[[302,sv(20)],[318,sv(90)],[302,sv(160)]],'rgba(0,0,0,.3)',1.2);x.fillStyle='#e9e7e0';x.fillRect(0,sv(180),404,18);x.fillRect(0,1008,404,16);x.fillStyle='#30343a';x.fillRect(0,sv(208),404,sv(332)-sv(208));x.fillStyle='#e9e7e0';x.fillRect(0,830,404,7);
  // grain du tissu
  if(q>.7){x.globalAlpha=.055;for(let i=0;i<5200;i++){x.fillStyle=r()<.5?'#000':'#fff';const a=r()*2020,b=r()*1005;x.fillRect(a,b,1+r()*5,1);x.fillRect(b*2,a*.49,1,1+r()*4)}x.globalAlpha=1}
  x.fillStyle='#fff';x.fillRect(2030,1008,18,16);return c}
