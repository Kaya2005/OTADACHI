import { supabase } from '../supabase.js';
const $ = id => document.getElementById(id);

// 🔐 TON CODE SECRET, MY LORD — CHANGE-LE ICI !
const CODE_SECRET = "MOMO2026";

const ANIMES_NOMS = [
"Naruto","One Piece","Dragon Ball","Solo Leveling","Demon Slayer","Jujutsu Kaisen","Attack on Titan","My Hero Academia","Bleach","Death Note","Hunter x Hunter","One Punch Man","Black Clover","Fairy Tail","Boruto","Chainsaw Man","Spy x Family","Tokyo Revengers","Vinland Saga","Mob Psycho 100","Blue Lock","Haikyuu","Kuroko no Basket","Slam Dunk","Fire Force","Dr Stone","The Promised Neverland","Assassination Classroom","Noragami","Tokyo Ghoul","Parasyte","Berserk","Fullmetal Alchemist","Code Geass","Steins Gate","Cowboy Bebop","Evangelion","Gintama","JoJo's Bizarre Adventure","Re:Zero","Sword Art Online","Overlord","That Time I Got Reincarnated as a Slime","Mushoku Tensei","The Rising of the Shield Hero","Konosuba","No Game No Life","Log Horizon","Goblin Slayer","Made in Abyss","Violet Evergarden","Your Name","Spirited Away","Princess Mononoke","Howl's Moving Castle","Akira","Ghost in the Shell","Psycho-Pass","Erased","Your Lie in April","Clannad","Toradora","Kaguya-sama","Oshi no Ko","Frieren","The Apothecary Diaries","Kaiju No 8","Dandadan","Wistoria","Wind Breaker","Solo Leveling Ragnarok","Tower of God","The God of High School","Noblesse","Lookism","Wind Breaker Manhwa","Eleceed","Omniscient Reader","The Beginning After The End","Martial Peak","Apotheosis","Tales of Demons and Gods","One Piece Film Red","Dragon Ball Super","Dragon Ball GT","Naruto Shippuden","Bleach TYBW","Demon Slayer Swordsmith","Jujutsu Kaisen 0","My Hero Academia Movie","Attack on Titan Final","Hunter x Hunter Chimera","One Punch Man S2","Mob Psycho S3","Vinland Saga S2","Spy x Family Code White","Chainsaw Man Movie","Blue Lock Movie","Haikyuu Movie","Kaguya-sama Movie","Frieren Beyond","Solo Leveling S2","Kaiju No 8 S2","Dandadan S2","Oshi no Ko S2","Re:Zero S3","Mushoku Tensei S2","Shield Hero S3","Overlord Movie","Slime Movie","Konosuba S3","Black Clover Movie","Fairy Tail 100 Years","Boruto Two Blue Vortex","One Piece Egghead","Dragon Ball Daima","Naruto Boruto Next","Bleach Hell Verse","Gintama Movie","JoJo Stone Ocean","JoJo Golden Wind","JoJo Diamond","JoJo Stardust","JoJo Battle Tendency","JoJo Phantom Blood","Cowboy Bebop Movie","Evangelion Rebuild","Code Geass R2","Fullmetal Brotherhood","Steins Gate 0","Psycho-Pass S2","Ghost in Shell SAC","Akira Movie","Spirited Away Movie","Your Name Movie","Weathering With You","Suzume","A Silent Voice","I Want to Eat Your Pancreas","5 Centimeters Per Second","Garden of Words","Wolf Children","Summer Wars","Belle","Mirai","Mary and Witch Flower","Earwig","The Boy and the Heron","Doraemon","Detective Conan","Pokemon","Yu-Gi-Oh","Digimon","Beyblade","Inazuma Eleven","Captain Tsubasa","Sailor Moon","Cardcaptor Sakura","Fruits Basket","Ouran High School","Vampire Knight","Black Butler","Soul Eater","Blue Exorcist","D Gray Man","Katekyo Hitman Reborn","Shaman King","Rurouni Kenshin","Inuyasha","Yu Yu Hakusho","Saint Seiya","Fist of North Star","City Hunter","Lupin III","Golgo 13","Astro Boy","Speed Racer","Voltron","Macross","Gundam","Gundam Wing","Gundam Seed","Code Geass Akito","Valvrave","Aldnoah Zero","Darling in the Franxx","Kill la Kill","Gurren Lagann","FLCL","Panty Stocking","Space Dandy","Samurai Champloo","Afro Samurai","Blade of Immortal","Dororo","Golden Kamuy","Kingdom","Arslan Senki","Altair","Vinland Viking","Pluto","Monster","20th Century Boys","Billy Bat","Paranoia Agent","Perfect Blue","Paprika","Millennium Actress","Tokyo Godfathers","Redline","Mind Game","Tekkonkinkreet","Memories","Magnetic Rose","Jin-Roh","Patlabor","Appleseed","Vexille","Steamboy","Metropolis","Osamu Tezuka Black Jack","Phoenix","Buddha","Adolf","MW","Ayako","Ode to Kirihito"
];

function fillAnimeSelect(){
  const sel = $('animeSelect');
  if(!sel) return;
  ANIMES_NOMS.forEach(n=>{
    const o=document.createElement('option');
    o.value=n; o.textContent=n;
    sel.appendChild(o);
  });
}

function monCode(){ return sessionStorage.getItem('otaworld_admin_code') || ''; }
function isUnlocked(){
  return sessionStorage.getItem('otaworld_admin_ok')==='yes' && monCode() !== '';
}
function unlock(code){
  sessionStorage.setItem('otaworld_admin_ok','yes');
  sessionStorage.setItem('otaworld_admin_code', code);
  $('lockScreen').style.display='none';
  $('adminContent').style.display='block';
  fillAnimeSelect();
  loadStats(); loadQuiz(); loadBadges(); loadTickets();
}
if(isUnlocked()){
  $('lockScreen').style.display='none';
  $('adminContent').style.display='block';
  fillAnimeSelect();
  loadStats(); loadQuiz(); loadBadges(); loadTickets();
}
$('unlockBtn').onclick=()=>{
  const code=$('secretInput').value.trim();
  if(code===CODE_SECRET){ unlock(code); }
  else{ $('lockMsg').textContent='⛔ Mauvais code, intrus !'; $('secretInput').value=''; }
};
$('secretInput').addEventListener('keydown',e=>{ if(e.key==='Enter') $('unlockBtn').click(); });
$('logoutAdminBtn').onclick=()=>{
  sessionStorage.removeItem('otaworld_admin_ok');
  sessionStorage.removeItem('otaworld_admin_code');
  location.reload();
};

async function loadStats(){
  const {data:users}=await supabase.from('profiles').select('id,xp,username,race,awakening_done').order('xp',{ascending:false});
  const total=users?.length||0;
  const totalXp=users?.reduce((s,u)=>s+(u.xp||0),0)||0;
  $('stats').innerHTML=`👥 ${total} chasseurs • ⚡ ${totalXp} XP total • 🧝 ${users?.filter(u=>u.awakening_done).length||0} éveillés`;
  $('users').innerHTML=`<table><tr><th>Pseudo</th><th>Race</th><th>XP</th><th>Action</th></tr>${(users||[]).map(u=>`
    <tr><td>${u.username}</td><td>${u.race||'???'}</td><td>${u.xp||0}</td>
    <td><button onclick="window.banUser('${u.id}','${u.username}')">🚫 Ban</button></td></tr>`).join('')}</table>`;
}
window.banUser=async(id,name)=>{
  if(!confirm(`Bannir ${name} ? Il aura 0 XP.`))return;
  await supabase.from('profiles').update({xp:0,points:0,mana:0}).eq('id',id);
  alert(`${name} banni (XP à 0)`);
  loadStats();
};

/* 🏅 BADGES DES CHASSEURS */
let chasseursBadge = [];

function echapper(t){
  return String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function sceau(couleur){
  return ' <span style="display:inline-block;vertical-align:-2px">' +
    '<svg viewBox="0 0 24 24" width="15" height="15">' +
    '<path fill="' + couleur + '" d="M12 1.7l2.5 2 3.2-.3 1.1 3 3 1.1-.3 3.2 2 2.5-2 2.5.3 3.2-3 1.1-1.1 3-3.2-.3-2.5 2-2.5-2-3.2.3-1.1-3-3-1.1.3-3.2-2-2.5 2-2.5-.3-3.2 3-1.1 1.1-3 3.2.3z"/>' +
    '<path fill="#fff" d="M10.6 15.6l-3-3 1.4-1.4 1.6 1.6 4.4-4.4 1.4 1.4z"/></svg></span>';
}
function badgeIcon(p){
  if(!p) return '';
  if(p.badge === 'fondateur') return sceau('#f5b301');
  if(p.badge === 'equipe') return sceau('#a45dff');
  if(p.badge === 'pro' || p.verified) return sceau('#0095f6');
  return '';
}
function nomBadge(p){
  if(p.badge === 'fondateur') return '👑 Fondateur';
  if(p.badge === 'equipe') return '⚔️ Équipe';
  if(p.badge === 'pro') return '✔️ Pro';
  return 'Aucun badge';
}

function afficherBadges(){
  const zone = $('chasseursBadge');
  if(!zone) return;
  const f = ($('badgeRecherche')?.value || '').trim().toLowerCase();
  const liste = chasseursBadge.filter(p => (p.username || '').toLowerCase().includes(f));
  zone.innerHTML = liste.length ? liste.map(p => {
    const actif = b => p.badge === b ? 'outline:2px solid #fff;' : 'opacity:.5;';
    return '<div style="border-bottom:1px solid #2a1a3d;padding:12px 0">' +
      '<b>' + echapper(p.username || 'Chasseur') + badgeIcon(p) + '</b>' +
      ' <span style="color:#a99ab9;font-size:12px">' + echapper(p.race || '???') +
      ' • ' + nomBadge(p) + '</span><br>' +
      '<button style="background:linear-gradient(110deg,#b8860b,#f5b301);color:#000;' + actif('fondateur') +
        '" onclick="window.setBadge(\'' + p.id + '\',\'fondateur\')">👑 Fondateur</button> ' +
      '<button style="' + actif('equipe') +
        '" onclick="window.setBadge(\'' + p.id + '\',\'equipe\')">⚔️ Équipe</button> ' +
      '<button style="background:#0095f6;' + actif('pro') +
        '" onclick="window.setBadge(\'' + p.id + '\',\'pro\')">✔️ Pro</button> ' +
      '<button class="danger" onclick="window.setBadge(\'' + p.id + '\',null)">✕ Retirer</button>' +
      '</div>';
  }).join('') : '<p style="font-size:12px;color:#a99ab9">Aucun chasseur trouvé.</p>';
}
if($('badgeRecherche')) $('badgeRecherche').addEventListener('input', afficherBadges);

async function loadBadges(){
  if(!$('chasseursBadge')) return;
  const { data, error } = await supabase.from('profiles')
    .select('id, username, race, badge, verified')
    .order('xp', { ascending:false });
  if(error){
    $('chasseursBadge').innerHTML =
      '<p style="font-size:12px;color:#ff4444">Erreur : ' + echapper(error.message) + '</p>';
    return;
  }
  chasseursBadge = data || [];
  afficherBadges();
  const { data: demandes, error: errDem } = await supabase
    .rpc('admin_demandes_badge', { code: monCode() });
  if(errDem || !demandes || !demandes.length){
    $('demandesBadge').innerHTML = '';
    return;
  }
  $('demandesBadge').innerHTML =
    '<p style="color:#ff9b48;font-size:12px;letter-spacing:1px">📩 DEMANDES DE BADGE ✔️</p>' +
    demandes.map(d => {
      const p = chasseursBadge.find(c => c.id === d.user_id) || {};
      return '<div style="background:#0f0a1a;border:1px solid #39234f;border-radius:10px;padding:12px;margin:8px 0">' +
        '<b>' + echapper(p.username || 'Chasseur') + badgeIcon(p) + '</b>' +
        '<p style="font-size:13px">💬 ' + echapper(d.message || '(aucun message)') + '</p>' +
        '<button class="green" onclick="window.traiterDemande(\'' + d.id + '\',true)">✔️ Accepter</button> ' +
        '<button class="danger" onclick="window.traiterDemande(\'' + d.id + '\',false)">✕ Refuser</button></div>';
    }).join('');
}

window.setBadge = async (id, nouveau) => {
  const cible = chasseursBadge.find(p => p.id === id);
  if(nouveau === 'fondateur' &&
     !confirm('👑 Donner le badge FONDATEUR à ' + (cible.username || 'ce chasseur') + ' ?'))
    return;
  if(!nouveau && cible.badge &&
     !confirm('Retirer le badge de ' + (cible.username || 'ce chasseur') + ' ?'))
    return;
  const { error } = await supabase.rpc('admin_set_badge',
    { code: monCode(), cible: id, nouveau_badge: nouveau });
  if(error){ alert('Erreur : ' + error.message); return; }
  loadBadges();
};
window.traiterDemande = async (id, accepte) => {
  const { error } = await supabase.rpc('admin_traiter_demande',
    { code: monCode(), demande_id: id, accepte });
  if(error){ alert('Erreur : ' + error.message); return; }
  loadBadges();
};

/* 🛠️ SUPPORT — PROBLÈMES DES CHASSEURS */
async function loadTickets(){
  const zone = $('ticketsSupport');
  if(!zone) return;
  const [{ data: tickets, error }, { data: profils }] = await Promise.all([
    supabase.rpc('admin_tickets', { code: monCode() }),
    supabase.from('profiles').select('id, username, badge, verified')
  ]);
  if(error){
    zone.innerHTML = '<p style="font-size:12px;color:#ff4444">Erreur : ' +
      echapper(error.message) + '</p>';
    return;
  }
  if(!tickets || !tickets.length){
    zone.innerHTML = '<p style="font-size:12px;color:#a99ab9">📬 Aucun problème signalé. Le royaume est en paix, My Lord. 👑</p>';
    return;
  }
  const parId = {};
  (profils || []).forEach(p => parId[p.id] = p);
  const statutTxt = s =>
    s === 'resolu' ? '🟢 Résolu' : s === 'en_cours' ? '🟠 En cours' : '🔴 Ouvert';
  zone.innerHTML = tickets.map(t => {
    const p = parId[t.user_id] || {};
    return '<div style="border:1px solid #39234f;border-radius:10px;padding:13px;margin:10px 0;background:#0f0a1a">' +
      '<b>' + echapper(p.username || 'Chasseur') + badgeIcon(p) + '</b>' +
      ' <span style="font-size:12px;color:#a99ab9">' + statutTxt(t.statut) +
      ' • ' + new Date(t.created_at).toLocaleDateString('fr-FR') + '</span>' +
      '<p style="font-size:14px;line-height:1.6;white-space:pre-wrap">💬 ' +
      echapper(t.message) + '</p>' +
      (t.reponse
        ? '<p style="font-size:13px;color:#f5b301;line-height:1.6;white-space:pre-wrap">👑 Ta réponse : ' +
          echapper(t.reponse) + '</p>' : '') +
      '<textarea id="reponse-' + t.id + '" rows="2" placeholder="Écris ta réponse au chasseur...">' +
      echapper(t.reponse || '') + '</textarea>' +
      '<button onclick="window.repondreTicket(\'' + t.id + '\',\'en_cours\')">🟠 Répondre (en cours)</button> ' +
      '<button class="green" onclick="window.repondreTicket(\'' + t.id + '\',\'resolu\')">🟢 Répondre et résoudre</button>' +
      '</div>';
  }).join('');
}

window.repondreTicket = async (id, statut) => {
  const reponse = $('reponse-' + id).value.trim();
  if(!reponse){ alert('✍️ Écris ta réponse, My Lord.'); return; }
  const { error } = await supabase.rpc('admin_repondre_ticket', {
    code: monCode(), ticket_id: id,
    nouvelle_reponse: reponse, nouveau_statut: statut
  });
  if(error){ alert('Erreur : ' + error.message); return; }
  alert(statut === 'resolu' ? '🟢 Ticket résolu !' : '🟠 Réponse envoyée !');
  loadTickets();
};

async function loadQuiz(){
  const {data}=await supabase.from('quiz_list').select('*').order('created_at');
  $('quizSelect').innerHTML='<option value="">-- Aucun quiz / Juste l\'anime --</option>'+(data||[]).map(q=>`<option value="${q.id}">${q.title}</option>`).join('');
  $('quizList').innerHTML=`<h4>Quiz existants : ${(data||[]).length}</h4>`+(data||[]).map(q=>`<p>• ${q.title} - ${q.difficulty} - ${q.is_active?'✅ Actif':'❌ Inactif'} <button onclick="window.toggleQuiz('${q.id}',${!q.is_active})">${q.is_active?'Désactiver':'Activer'}</button> <button class="danger" onclick="window.deleteQuiz('${q.id}')">Supprimer</button></p>`).join('');
}
window.toggleQuiz=async(id,val)=>{await supabase.from('quiz_list').update({is_active:val}).eq('id',id);loadQuiz();};
window.deleteQuiz=async(id)=>{if(!confirm('Supprimer ce quiz ?'))return;await supabase.from('quiz_list').delete().eq('id',id);loadQuiz();};

$('createQuizBtn').onclick=async()=>{
  const title=$('quizTitle').value.trim();
  if(!title)return alert('Titre vide !');
  const {data:{user}}=await supabase.auth.getUser();
  const {error}=await supabase.from('quiz_list').insert({title,description:$('quizDesc').value,difficulty:$('quizDiff').value,is_active:true,created_by:user?.id});
  if(error)return alert(error.message);
  alert('Quiz créé !');
  $('quizTitle').value='';$('quizDesc').value='';loadQuiz();
};

$('addQBtn').onclick=async()=>{
  const anime=$('animeSelect').value;
  const quiz_id=$('quizSelect').value || null;
  const question=$('qText').value.trim();
  const o1=$('q1').value.trim(),o2=$('q2').value.trim(),o3=$('q3').value.trim(),o4=$('q4').value.trim();
  if(!anime)return alert('Choisis un anime, My Lord ! C\'est ça qui débloque les 200.');
  if(!question||!o1||!o2||!o3||!o4)return alert('Remplis tout ! Réponse 1 = bonne réponse.');
  const {error}=await supabase.from('quiz_questions').insert({
    quiz_id: quiz_id,
    anime: anime,
    question: question,
    opt1:o1,opt2:o2,opt3:o3,opt4:o4,
    correct:0
  });
  if(error)return alert(error.message);
  $('qMsg').textContent=`✅ Question ajoutée pour ${anime} ! Les joueurs qui l'avaient terminé vont le voir en 🔥 NOUVELLES QUESTIONS.`;
  alert(`✅ Question ajoutée pour ${anime} !`);
  $('qText').value='';$('q1').value='';$('q2').value='';$('q3').value='';$('q4').value='';
};

$('giveXpBtn').onclick=async()=>{
  const pseudo=$('targetUser').value.trim();
  const amount=parseInt($('xpAmount').value);
  if(!pseudo||isNaN(amount))return alert('Pseudo + XP !');
  const {data:u}=await supabase.from('profiles').select('id,xp').eq('username',pseudo).single();
  if(!u)return alert('Chasseur introuvable !');
  const newXp=Math.max(0,(u.xp||0)+amount);
  await supabase.from('profiles').update({xp:newXp}).eq('id',u.id);
  alert(`${pseudo} : ${u.xp} → ${newXp} XP`);
  loadStats();
};