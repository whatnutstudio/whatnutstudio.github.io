// Sauvegarde locale, boutique et défis.
const K='vertboreal1',D={coins:0,rounds:0,birdies:0,eagles:0,aces:0,longest:0,best9:null,holes:{},owned:{set0:1,ball0:1,putt0:1},set:0,ball:0,putt:0,sex:'male',polo:0,cap:0,skin:1,hairC:0,top:'polo',topC2:0,topP:'uni',bot:'pantalon',botC:0,botC2:0,botP:'uni',hat:'casquette',hatC2:0,shoe:0,shoe2:0,glove:0,belt:0,dz:0,name:'',daily:{},mute:0,q:0,tut:0};
let S;try{S=Object.assign({},D,JSON.parse(localStorage.getItem(K)||'{}'))}catch(e){S={...D}}
S.owned=Object.assign({},D.owned,S.owned);
export const P=S;export const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}};
export const SETS=[{n:'Bâtons de location',d:0,f:1,c:0,col:'#c8ced4',t:'Les bâtons du chalet. Ils font la job.'},{n:'Série Érable',d:.03,f:.82,c:250,col:'#d9a066',t:'+3 % de distance, plus tolérante.'},{n:'Série Forgée',d:.055,f:.68,c:800,col:'#8fa3b5',t:'+5,5 % de distance, très tolérante.'},{n:'Série Aurore',d:.085,f:.55,c:2000,col:'#46e0b0',t:'+8,5 % de distance, la plus précise.'}];
export const BALLS=[{n:'Blanche',c:0,col:'#fbfbf8',t:'La classique.'},{n:'Orange feu',c:80,col:'#ff7a26',t:'Facile à suivre dans le ciel.'},{n:'Jaune fluo',c:80,col:'#e8ff3a',t:'On la retrouve même dans le bois.'},{n:'Mordante',c:450,col:'#ff9ec4',spin:1.22,t:'+22 % d’effet : elle freine sec sur le vert.'},{n:'Rôdeuse',c:450,col:'#8fd0ff',roll:.86,t:'Roule 15 % plus loin dans l’allée.'}];
export const PUTTS=[{n:'Lame',c:0,f:1,col:'#c8ced4',t:'Simple et honnête.'},{n:'Maillet',c:300,f:.7,col:'#e8b04a',t:'Pardonne les roulés de travers.'},{n:'Boussole',c:1100,f:.45,col:'#46e0b0',t:'Presque toujours droit.'}];
export const POLOS=[{n:'Boréal',c:'#1f6f5c'},{n:'Marine',c:'#22406e'},{n:'Bourgogne',c:'#7a2436',q:'Fais un birdie',ok:s=>s.birdies>0},{n:'Blanc',c:'#ecebe4',q:'Termine 3 parties',ok:s=>s.rounds>2},{n:'Citrouille',c:'#d56a1e',q:'Frappe à plus de 260 verges',ok:s=>s.longest>=260},{n:'Noir',c:'#22252a',q:'Fais 10 birdies',ok:s=>s.birdies>=10},{n:'Mauve royal',c:'#5b3a8e',q:'Fais un eagle',ok:s=>s.eagles>0},{n:'Or',c:'#c99a2e',q:"Réussis un trou d'un coup",ok:s=>s.aces>0}];
export const CAPS=[{n:'Blanche',c:'#f4f4f2'},{n:'Noire',c:'#24272b'},{n:'Assortie',c:null},{n:'Rouge',c:'#c4302b'},{n:'Marine',c:'#22406e'},{n:'Sable',c:'#cdbb94'},{n:'Forêt',c:'#23513a'},{n:'Orange',c:'#d56a1e'}];
export const SKINS=['#e8b795','#d29a78','#a8714e','#6d4630','#432a1e'];
export const HAIRS=['#4a3020','#17110e','#8a5a2c','#c9a25c','#8c3f1e','#a8a5a0'];
export const COLS=['#f0ede4','#22252a','#22406e','#1f6f5c','#7a2436','#c4302b','#d56a1e','#c9a24a','#5fa8d8','#46e0b0','#d98aa8','#5b3a8e','#8b7b5e','#8a9096'];
export const BOTS=['#d8cdb8','#22252a','#22406e','#8a9096','#f0ede4','#7a6a4c','#7a2436','#23513a','#c4302b','#5fa8d8'];
export const SHOES=['#f3f3f1','#22252a','#8a5a34','#22406e','#c4302b','#d8cdb8'];
export const GLOVES=['#f7f7f5','#22252a','#22406e','#c4302b','#1f6f5c','#e8b04a'];
export const BELTS=['#5a3a22','#1b1c1f','#f0ede4','#22406e','#c4302b'];
// ce qui s'achète : clé → prix (absent = gratuit)
export const COST={'top:long':150,'hat:bob':80,'hat:tuque':200,'topP:chevron':90,'topP:carreaux':120,'topP:losanges':150,'topP:epinettes':220,'topP:boreale':400,'botP:carreaux':120,'botP:losanges':150,'botP:pois':90,'botP:camo':250,dz1:180,dz2:260,dz3:320,dz4:400,dz5:520,dz6:900,dz7:1800};
export const today=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
export function look(s=S){const g=(a,i)=>a[i]||a[0],p=g(POLOS,s.polo),hr=g(HAIRS,s.hairC);return{skin:g(SKINS,s.skin),hair:hr,brow:hr,lip:s.skin>2?'#6e3c34':'#b5705c',top:s.top,topC:p.c,topC2:s.topC2?g(COLS,s.topC2-1):p.c=='#ecebe4'?'#1f6f5c':'#f0ede4',topP:s.topP,bot:s.bot,botC:g(BOTS,s.botC),botC2:s.botC2?g(COLS,s.botC2-1):'#8b7b5e',botP:s.botP,hat:s.hat,hatC:g(CAPS,s.cap).c||p.c,hatC2:s.hatC2?g(COLS,s.hatC2-1):p.c=='#ecebe4'?'#1f6f5c':(g(CAPS,s.cap).c?p.c:'#f0ede4'),shoeC:g(SHOES,s.shoe),shoeC2:s.shoe2?g(COLS,s.shoe2-1):p.c,glove:g(GLOVES,s.glove),belt:g(BELTS,s.belt)}}
