// Jeu en ligne de téléphone à téléphone (PeerJS). L'hôte relaie les messages ; aucun compte requis.
const PRE='vertboreal-v1-',ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export class Net{
  constructor(on){this.on=on;this.conns=[];this.host=false;this.id=null}
  peer(id){return new Promise((ok,no)=>{if(!window.Peer)return no(Error('Le module en ligne ne s’est pas chargé.'));const p=this.p=id?new Peer(id):new Peer();const t=setTimeout(()=>no(Error('Le serveur de rencontre ne répond pas. Vérifie ta connexion.')),15000);p.on('open',i=>{clearTimeout(t);ok(i)});p.on('error',e=>{clearTimeout(t);no(e);this.on('err',e)});p.on('disconnected',()=>{if(!p.destroyed)try{p.reconnect()}catch(e){}})})}
  async create(){for(let k=0;k<4;k++){const c=Array.from({length:4},()=>ABC[Math.random()*ABC.length|0]).join('');try{await this.peer(PRE+c);this.host=true;this.id='h';this.code=c;this.p.on('connection',q=>this.accept(q));return c}catch(e){this.p&&this.p.destroy();if(e.type!='unavailable-id')throw e}}throw Error('Réessaie dans un instant.')}
  accept(q){if(this.conns.length>=3||this.closed){q.on('open',()=>{q.send({t:'full'});setTimeout(()=>q.close(),400)});return}
    q.on('open',()=>{q.pid=q.peer.slice(-10);this.conns.push(q);q.on('data',m=>{if(!m||typeof m!='object')return;m.id=q.pid;this.on('msg',m);if(m.t!='hi')this.send(m,q)})});const bye=()=>{const i=this.conns.indexOf(q);if(i<0)return;this.conns.splice(i,1);this.send({t:'bye',id:q.pid});this.on('msg',{t:'bye',id:q.pid})};q.on('close',bye);q.on('error',bye);
    // coupure réseau sans fermeture propre
    const pc=()=>q.peerConnection&&/failed|closed/.test(q.peerConnection.connectionState);const w=setInterval(()=>{if(pc()){clearInterval(w);bye()}},3000)}
  async join(code){const me=await this.peer();this.id=me.slice(-10);this.code=code;return new Promise((ok,no)=>{const q=this.p.connect(PRE+code,{reliable:true});const t=setTimeout(()=>no(Error('Aucune partie trouvée avec ce code.')),14000);this.p.on('error',e=>{clearTimeout(t);no(e.type=='peer-unavailable'?Error('Aucune partie trouvée avec ce code.'):e)});q.on('open',()=>{clearTimeout(t);this.conns=[q];ok()});q.on('data',m=>this.on('msg',m));q.on('close',()=>{if(!this.dead)this.on('msg',{t:'hostgone'})});const w=setInterval(()=>{if(q.peerConnection&&/failed/.test(q.peerConnection.connectionState)){clearInterval(w);if(!this.dead)this.on('msg',{t:'hostgone'})}},3000)})}
  send(m,except){if(!m.id)m={...m,id:this.id};for(const q of this.conns)if(q!==except&&q.open)try{q.send(m)}catch(e){}}
  close(){this.dead=true;try{this.p&&this.p.destroy()}catch(e){}this.conns=[]}
}
