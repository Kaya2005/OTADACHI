import { supabase } from '../supabase.js';
const $ = id => document.getElementById(id);
let myUser=null, myProfile=null, myRace='humain';
let msgs=[], dernierTemps=null;
const COLS='id,user_id,username,avatar_url,race,message,created_at';

function showError(msg){
  const box = $('chatBox');
  if(box && !msgs.length) box.innerHTML = '<div class="empty">❌ '+msg+'<br><br>Ouvre la console (F12) pour voir le détail.</div>';
  console.error('[CHAT]', msg);
}
function escapeHTML(v){ return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c])); }

const INFO={
 humain:{icon:'🛡️',name:'Royaume des Humains',banner:'⚔ SALON DU ROYAUME DES HUMAINS'},
 elfe:{icon:'🏹',name:'Royaume des Elfes',banner:'🏹 SALON DU ROYAUME DES ELFES'},
 demon:{icon:'👹',name:'Royaume des Démons',banner:'🔥 SALON DU ROYAUME DES DÉMONS'},
 vampire:{icon:'🧛',name:'Royaume des Vampires',banner:'🧛 SALON DU ROYAUME DES VAMPIRES'},
 ange:{icon:'😇',name:'Royaume des Anges',banner:'😇 SALON DU ROYAUME DES ANGES'},
 esprit:{icon:'👻',name:'Royaume des Esprits',banner:'👻 SALON DU ROYAUME DES ESPRITS'},
 dragon:{icon:'🐉',name:'Royaume des Dragons',banner:'🐉 SALON DU ROYAUME DES DRAGONS'},
 cyborg:{icon:'🤖',name:'Royaume des Machines',banner:'🤖 SALON DU ROYAUME DES MACHINES'}
};

function sameDay(a,b){ const d1=new Date(a), d2=new Date(b); return d1.getFullYear()===d2.getFullYear() && d1.getMonth()===d2.getMonth() && d1.getDate()===d2.getDate(); }
function dayLabel(dateStr){
  const d=new Date(dateStr), now=new Date();
  const hier=new Date(now); hier.setDate(now.getDate()-1);
  if(sameDay(d,now)) return "AUJOURD'HUI";
  if(sameDay(d,hier)) return "HIER";
  return d.toLocaleDateString('fr-FR',{day:'numeric',month:'long'});
}
function sauver(){
  try {
    const legers = msgs.slice(-50).map(m => ({ ...m, avatar_url:null }));
    localStorage.setItem('otaworld_kchat_'+myRace, JSON.stringify(legers));
  } catch(e){}
}
function bulleHTML(m){
  const isMe = myUser && m.user_id===myUser.id;
  const who = isMe ? 'TOI' : escapeHTML(m.username||'Chasseur');
  const time = new Date(m.created_at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
  return `<div class="msg ${isMe?'me':''}" id="km-${m.id}"><span class="who">${who}</span><div class="bubble"><p>${escapeHTML(m.message)}</p><small>${time}</small></div></div>`;
}
function afficherTout(){
  const box=$('chatBox');
  if(!msgs.length){
    box.innerHTML='<div class="empty">Aucun message.<br><br>Sois le premier à parler à ton Royaume ! 💬</div>';
    return;
  }
  let html='', lastDay='';
  msgs.forEach(m=>{
    const day=dayLabel(m.created_at);
    if(day!==lastDay){ html+=`<div class="date-sep">${day}</div>`; lastDay=day; }
    html+=bulleHTML(m);
  });
  box.innerHTML=html;
  box.scrollTop=box.scrollHeight;
}
function ajouterMsg(m){
  if(!m || m.race!==myRace) return;
  if(m.id && document.getElementById('km-'+m.id)) return;
  const box=$('chatBox');
  if(!msgs.length) box.innerHTML='';
  const enBas = box.scrollHeight-box.scrollTop-box.clientHeight<120 ||
                (myUser && m.user_id===myUser.id);
  const seps=box.querySelectorAll('.date-sep');
  const day=dayLabel(m.created_at);
  if(!seps.length || seps[seps.length-1].textContent!==day)
    box.insertAdjacentHTML('beforeend', `<div class="date-sep">${day}</div>`);
  box.insertAdjacentHTML('beforeend', bulleHTML(m));
  msgs.push(m);
  if(!dernierTemps || m.created_at>dernierTemps) dernierTemps=m.created_at;
  sauver();
  if(enBas) box.scrollTop=box.scrollHeight;
}

async function loadMessages(){
  try{
    const { data, error } = await supabase.from('kingdom_messages')
      .select(COLS).eq('race', myRace)
      .order('created_at',{ascending:false}).limit(50);
    if(error){ showError('Erreur Supabase : '+error.message+' — As-tu RUN le SQL de la table kingdom_messages ?'); return; }
    msgs=(data||[]).slice().reverse();
    dernierTemps=msgs.length?msgs[msgs.length-1].created_at:null;
    afficherTout();
    sauver();
  }catch(e){ showError('Erreur JS : '+e.message); }
}

function activerRoyaume(){
  const info = INFO[myRace] || INFO['humain'];
  if($('kingdomIcon')) $('kingdomIcon').textContent=info.icon;
  if($('kingdomShort')) $('kingdomShort').textContent=info.name;
  if($('bannerTitle')) $('bannerTitle').textContent=info.banner;
}

async function init(){
  try{
    /* 1. BOUM : mémoire du téléphone */
    try {
      const cache=JSON.parse(localStorage.getItem('otaworld_profile')||'null');
      if(cache && cache.race && cache.awakening_done){
        myUser={ id:cache.id };
        myProfile=cache;
        myRace=String(cache.race).toLowerCase().trim().replace('é','e');
        activerRoyaume();
        const cacheMsgs=JSON.parse(localStorage.getItem('otaworld_kchat_'+myRace)||'[]');
        if(cacheMsgs.length){
          msgs=cacheMsgs;
          dernierTemps=cacheMsgs[cacheMsgs.length-1].created_at;
          afficherTout();
        }
      }
    } catch(e){}

    /* 2. Session locale + vérification en arrière-plan */
    const { data:{session} } = await supabase.auth.getSession();
    if(!session?.user){ window.location.href='login.html'; return; }
    myUser=session.user;
    const { data:profile, error:perr } = await supabase.from('profiles')
      .select('id,username,avatar_url,race,awakening_done')
      .eq('id',myUser.id).single();
    if(perr){ showError('Profil introuvable : '+perr.message); return; }
    myProfile=profile||{};
    myRace = String(myProfile.race||'humain').toLowerCase().trim().replace('é','e');
    if(!myProfile.awakening_done || myRace==='non-eveille'){
      $('chatBox').innerHTML='<div class="empty">⚠️ Tu dois faire ton Éveil avant de parler à ton Royaume.<br><br><a href="awakening.html" style="color:#ff9b49;font-weight:bold">→ FAIRE MA CÉRÉMONIE D\'ÉVEIL</a></div>';
      return;
    }
    activerRoyaume();
    await loadMessages();

    /* Temps réel : un message à la fois, pas tout le salon */
    supabase.channel('kingdom-chat-'+myRace)
      .on('postgres_changes',
        {event:'INSERT',schema:'public',table:'kingdom_messages',filter:'race=eq.'+myRace},
        payload=>ajouterMsg(payload.new))
      .subscribe();

    /* Filet de sécurité léger : que les nouveaux, toutes les 15s */
    setInterval(async ()=>{
      if(!dernierTemps) return;
      const { data } = await supabase.from('kingdom_messages')
        .select(COLS).eq('race', myRace)
        .gt('created_at', dernierTemps)
        .order('created_at',{ascending:true}).limit(50);
      (data||[]).forEach(ajouterMsg);
    }, 15000);
  }catch(e){ showError('Erreur init : '+e.message); }
}

// ✅ RETOUR qui marche toujours, même si kingdoms.html n'existe pas
const backBtn = document.querySelector('.back');
if(backBtn){
  backBtn.addEventListener('click', (e)=>{
    e.preventDefault();
    if(window.history.length > 1) window.history.back();
    else window.location.href = 'kingdoms.html';
  });
}

$('chatForm').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const input=$('chatInput');
  const text=input.value.trim();
  if(!text || !myUser) return;
  input.value='';
  const { data, error } = await supabase.from('kingdom_messages')
    .insert({ user_id:myUser.id, username:myProfile.username||'Chasseur', avatar_url:myProfile.avatar_url||null, race:myRace, message:text })
    .select(COLS).single();
  if(error){ showError('Envoi impossible : '+error.message); input.value=text; }
  else ajouterMsg(data);
});
init();