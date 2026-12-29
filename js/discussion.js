import { supabase } from '../supabase.js';
let myPseudo='Chasseur', myUserId=null, replyTo=null, allPseudos=[], avatarMap={}, avatarById={}, badgeById={}, mentionIds=[], currentMentionIndex=0;
let messagesCache=[], dernierTemps=null;
let lastSeen = localStorage.getItem('otaworld_last_seen') || new Date(0).toISOString();
let readMentions = new Set(JSON.parse(localStorage.getItem('otaworld_read_mentions')||'[]'));
let deletedForMe = new Set(JSON.parse(localStorage.getItem('otaworld_deleted_me')||'[]'));
let selectedId=null, selectedData=null;
let currentVoice=null, currentBtn=null;
const messagesEl=document.getElementById('messages'), input=document.getElementById('messageInput'), form=document.getElementById('messageForm'), status=document.getElementById('connectionStatus'), mentionBox=document.getElementById('mentionBox'), mentionFab=document.getElementById('mentionFab'), mentionBadge=document.getElementById('mentionBadge'), unreadPill=document.getElementById('unreadPill'), unreadCount=document.getElementById('unreadCount');
const COLS='id,user_id,pseudo,text,media_type,media_url,reply_to_user,reply_to_msg,created_at';
function saveReadMentions(){ localStorage.setItem('otaworld_read_mentions', JSON.stringify([...readMentions])); }
function getPseudoColor(pseudo){ const c=['#e65100','#d81b60','#00897b','#1e88e5','#8e24aa','#c49002','#ef6c00','#00838f','#43a047','#5e35b1']; let h=0; for(let i=0;i<pseudo.length;i++) h+=pseudo.charCodeAt(i); return c[h%c.length]; }
function formatMsg(text){ const d=document.createElement('div'); d.textContent=text||''; return d.innerHTML.replace(/@([A-Za-z0-9_À-ÿ]+)/g,'<span class="tag">@$1</span>'); }
function fmtTime(s){ if(!s || !isFinite(s) || isNaN(s)) return '0:00'; s=Math.floor(s); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
function sceau(couleur){ return ' <span class="badge"><svg viewBox="0 0 24 24"><path fill="'+couleur+'" d="M12 1.7l2.5 2 3.2-.3 1.1 3 3 1.1-.3 3.2 2 2.5-2 2.5.3 3.2-3 1.1-1.1 3-3.2-.3-2.5 2-2.5-2-3.2.3-1.1-3-3-1.1.3-3.2-2-2.5 2-2.5-.3-3.2 3-1.1 1.1-3 3.2.3z"/><path fill="#fff" d="M10.6 15.6l-3-3 1.4-1.4 1.6 1.6 4.4-4.4 1.4 1.4z"/></svg></span>'; }
function badgeHtml(p){ if(!p) return ''; if(p.badge==='fondateur') return sceau('#f5b301'); if(p.badge==='equipe') return sceau('#a45dff'); if(p.badge==='pro'||p.verified) return sceau('#0095f6'); return ''; }
function libelleDate(d){
  const jour = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((jour(new Date()) - jour(d)) / 86400000);
  if(diff === 0) return "Aujourd'hui";
  if(diff === 1) return 'Hier';
  return d.toLocaleDateString('fr-FR', { day:'numeric', month:'long', year:'numeric' });
}
function estEnBas(){ return messagesEl.scrollHeight-messagesEl.scrollTop-messagesEl.clientHeight<120; }
function allerEnBas(){ messagesEl.scrollTop=messagesEl.scrollHeight; }
function sauverMessages(){
  try{ localStorage.setItem('otaworld_messages', JSON.stringify(messagesCache.slice(-50))); }catch(e){}
}
function majMentions(){
  if(mentionIds.length>0){ mentionFab.style.display='block'; mentionBadge.textContent=mentionIds.length; }
  else mentionFab.style.display='none';
}

/* ---- Construction d'UNE bulle ---- */
function creerBulle(m){
  const pseudo=m.pseudo||'Chasseur';
  const isMine=m.user_id===myUserId||pseudo===myPseudo;
  const div=document.createElement('div');
  div.className='message'+(isMine?' mine':'');
  div.id='msg-'+m.id;
  const date=new Date(m.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  const isDeleted=m.text==='__DELETED__';
  let quote='';
  if(m.reply_to_user) quote=`<div class="reply-quote"><b>~ ${m.reply_to_user}</b><p></p></div>`;
  const avatarUrl=avatarById[m.user_id]||avatarMap[pseudo];
  const avatarHtml=avatarUrl
    ? `<div class="msg-avatar" data-uid="${m.user_id||''}"><img src="${avatarUrl}" loading="lazy"></div>`
    : `<div class="msg-avatar" data-uid="${m.user_id||''}">${pseudo.charAt(0).toUpperCase()}</div>`;
  div.innerHTML=`${avatarHtml}<div class="msg-content"><div class="bubble"><div class="message-author" style="color:${getPseudoColor(pseudo)}">~ ${pseudo}${badgeHtml(badgeById[m.user_id])}</div>${quote}<span class="body"></span><span class="message-meta">${date} ${isMine?'<span class="ticks">✓✓</span>':''}</span></div></div>`;
  if(m.reply_to_user&&!isDeleted) div.querySelector('.reply-quote p').textContent=m.reply_to_msg||'';
  const corps=div.querySelector('.body');
  if(isDeleted){
    corps.innerHTML=`<span style="color:#8696a0;font-style:italic">🚫 ${isMine?'Vous avez supprimé ce message':'Ce message a été supprimé'}</span>`;
  } else {
    const texte=m.text||'';
    if(!m.media_type && texte.length>450){
      corps.innerHTML=formatMsg(texte.slice(0,450))+'... <span class="voir-plus">Voir plus</span>';
      corps.querySelector('.voir-plus').onclick=(e)=>{ e.stopPropagation(); corps.innerHTML=formatMsg(texte); };
    } else {
      corps.innerHTML=formatMsg(texte);
    }
    if(m.media_type==='image'&&m.media_url)
      corps.innerHTML+=`<img src="${m.media_url}" class="chat-img" loading="lazy" onclick="event.stopPropagation();window.open('${m.media_url}','_blank')">`;
    if(m.media_type==='audio'&&m.media_url){
      const bars=Array.from({length:32},()=>Math.floor(6+Math.random()*24)).map(h=>`<i style="height:${h}px"></i>`).join('');
      corps.innerHTML+=`<div class="voice-row"><button class="voice-play" onclick="event.stopPropagation();window.playVoice(this)">▶</button><div class="voice-bars">${bars}</div><span class="voice-time">0:00</span><button class="voice-speed" onclick="event.stopPropagation();window.changeSpeed(this)">1x</button><div class="voice-ava">${avatarUrl?`<img src="${avatarUrl}">`:pseudo.charAt(0).toUpperCase()}<span class="voice-mic">🎤</span></div></div><audio class="voice-audio" src="${m.media_url}" preload="none" style="display:none"></audio>`;
    }
    if(m.media_type==='sticker') corps.innerHTML=`<span style="font-size:55px">${m.text}</span>`;
  }
  if(m.text&&m.text.includes('@'+myPseudo)&&!isMine&&!readMentions.has(m.id)){
    if(!mentionIds.includes(m.id)) mentionIds.push(m.id);
    div.querySelector('.bubble').style.outline='2px solid #25d366';
  }
  let pressTimer=null;
  div.addEventListener('touchstart',()=>{ pressTimer=setTimeout(()=>selectMsg(m,div),500); },{passive:true});
  div.addEventListener('touchend',()=>clearTimeout(pressTimer));
  div.addEventListener('touchmove',()=>clearTimeout(pressTimer));
  div.addEventListener('contextmenu',(e)=>{ e.preventDefault(); selectMsg(m,div); });
  div.onclick=()=>{
    if(selectedId){ clearSelect(); return; }
    replyTo={user:pseudo,text:m.text};
    document.getElementById('replyBar').style.display='flex';
    document.getElementById('replyUser').textContent='~ '+pseudo;
    document.getElementById('replyText').textContent=m.text;
    input.focus();
  };
  return div;
}

/* ---- Affichage complet (une seule fois) ---- */
function afficherTout(data){
  document.getElementById('emptyState')?.remove();
  messagesEl.innerHTML='';
  mentionIds=[];
  let dernierJour='';
  const frag=document.createDocumentFragment();
  data.forEach(m=>{
    if(deletedForMe.has(String(m.id))) return;
    const jourMsg=libelleDate(new Date(m.created_at));
    if(jourMsg!==dernierJour){
      dernierJour=jourMsg;
      const chip=document.createElement('div');
      chip.className='date-chip'; chip.textContent=jourMsg;
      frag.appendChild(chip);
    }
    frag.appendChild(creerBulle(m));
  });
  messagesEl.appendChild(frag);
  majMentions();
  allerEnBas();
}

/* ---- Ajout d'UN nouveau message, sans tout recharger ---- */
function ajouterMessage(m){
  if(!m || document.getElementById('msg-'+m.id)) return;
  if(deletedForMe.has(String(m.id))) return;
  document.getElementById('emptyState')?.remove();
  const enBas=estEnBas() || m.user_id===myUserId;
  const jourMsg=libelleDate(new Date(m.created_at));
  const chips=messagesEl.querySelectorAll('.date-chip');
  if(!chips.length || chips[chips.length-1].textContent!==jourMsg){
    const chip=document.createElement('div');
    chip.className='date-chip'; chip.textContent=jourMsg;
    messagesEl.appendChild(chip);
  }
  messagesEl.appendChild(creerBulle(m));
  if(!messagesCache.find(x=>x.id===m.id)) messagesCache.push(m);
  if(!dernierTemps || m.created_at>dernierTemps) dernierTemps=m.created_at;
  sauverMessages();
  majMentions();
  if(enBas) allerEnBas();
  else if(m.user_id!==myUserId){
    unreadPill.style.display='block';
    unreadCount.textContent=(parseInt(unreadCount.textContent)||0)+1;
  }
}

/* ---- Photos des expéditeurs seulement, en arrière-plan ---- */
async function chargerAvatars(ids){
  const manquants=[...new Set(ids)].filter(id=>id && !avatarById[id]);
  if(!manquants.length) return;
  const {data}=await supabase.from('profiles').select('id,username,avatar_url').in('id',manquants);
  (data||[]).forEach(p=>{
    if(!p.avatar_url) return;
    avatarById[p.id]=p.avatar_url;
    if(p.username) avatarMap[p.username]=p.avatar_url;
    document.querySelectorAll(`.msg-avatar[data-uid="${p.id}"]`).forEach(el=>{
      el.innerHTML=`<img src="${p.avatar_url}" loading="lazy">`;
    });
  });
}

/* ---- Démarrage ---- */
async function load(){
  // 1. BOUM : messages de la mémoire, zéro attente
  try{
    const moi=JSON.parse(localStorage.getItem('otaworld_profile')||'null');
    if(moi){ myUserId=moi.id; myPseudo=moi.username||'Chasseur'; if(moi.avatar_url) avatarById[moi.id]=moi.avatar_url; }
    const classement=JSON.parse(localStorage.getItem('otaworld_classement')||'[]');
    classement.forEach(p=>{ if(p.avatar_url){ avatarById[p.id]=p.avatar_url; if(p.username) avatarMap[p.username]=p.avatar_url; } });
    const cache=JSON.parse(localStorage.getItem('otaworld_messages')||'[]');
    if(cache.length){
      messagesCache=cache;
      dernierTemps=cache[cache.length-1].created_at;
      afficherTout(cache);
    }
  }catch(e){}

  // 2. Session locale, pas d'attente réseau
  const {data:{session}}=await supabase.auth.getSession();
  if(!session?.user){ location.href='login.html'; return; }
  myUserId=session.user.id;
  localStorage.setItem('otaworld_user_id', myUserId);

  // 3. Profils légers + 50 derniers messages, EN PARALLÈLE
  const [profilsRes, messagesRes]=await Promise.all([
    supabase.from('profiles').select('id,username,verified,badge').limit(200),
    supabase.from('messages').select(COLS).order('created_at',{ascending:false}).limit(50)
  ]);
  const allProfiles=profilsRes.data;
  if(allProfiles){
    allPseudos=[...new Set(allProfiles.map(p=>p.username).filter(Boolean))];
    allProfiles.forEach(p=>{ if(p.id) badgeById[p.id]=p; });
    const moi=allProfiles.find(p=>p.id===myUserId);
    if(moi) myPseudo=moi.username||myPseudo;
  }
  status.textContent='En ligne — '+myPseudo;

  if(messagesRes.error){ status.textContent='Erreur : '+messagesRes.error.message; return; }
  const data=(messagesRes.data||[]).slice().reverse();
  data.forEach(m=>{ if(m.pseudo&&!allPseudos.includes(m.pseudo)) allPseudos.push(m.pseudo); });
  messagesCache=data;
  dernierTemps=data.length?data[data.length-1].created_at:null;
  if(data.length) afficherTout(data);
  sauverMessages();
  chargerAvatars(data.map(m=>m.user_id));

  // 4. Temps réel : les messages arrivent un par un
  supabase.channel('otaworld-messages')
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},payload=>{
      ajouterMessage(payload.new);
      chargerAvatars([payload.new.user_id]);
    })
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'messages'},payload=>{
      const m=payload.new;
      const ancien=document.getElementById('msg-'+m.id);
      if(ancien) ancien.replaceWith(creerBulle(m));
      const i=messagesCache.findIndex(x=>x.id===m.id);
      if(i>-1) messagesCache[i]=m;
      sauverMessages();
    })
    .on('postgres_changes',{event:'DELETE',schema:'public',table:'messages'},payload=>{
      document.getElementById('msg-'+payload.old.id)?.remove();
      messagesCache=messagesCache.filter(x=>x.id!==payload.old.id);
      sauverMessages();
    })
    .subscribe();

  // 5. Filet de sécurité léger : que les NOUVEAUX messages, toutes les 15s
  setInterval(async()=>{
    if(!myUserId || !dernierTemps) return;
    if(currentVoice && !currentVoice.paused) return;
    const {data:nouveaux}=await supabase.from('messages').select(COLS)
      .gt('created_at',dernierTemps).order('created_at',{ascending:true}).limit(50);
    (nouveaux||[]).forEach(ajouterMessage);
  },15000);
}

/* ---- Sélection / suppression ---- */
function selectMsg(m,div){ const isMine2=m.user_id===myUserId||m.pseudo===myPseudo; const btnAll=document.getElementById('delForAll'); if(btnAll) btnAll.style.display=isMine2?'block':'none'; selectedId=m.id; selectedData=m; document.querySelectorAll('.message.selected').forEach(el=>el.classList.remove('selected')); div.classList.add('selected'); const bar=document.getElementById('selectBar'); if(bar) bar.style.display='flex'; const count=document.getElementById('selectCount'); if(count) count.textContent='1'; }
function clearSelect(){ selectedId=null; selectedData=null; document.querySelectorAll('.message.selected').forEach(el=>el.classList.remove('selected')); const bar=document.getElementById('selectBar'); if(bar) bar.style.display='none'; }
window.clearSelect=clearSelect;
document.getElementById('selectReply')?.addEventListener('click',()=>{ if(!selectedData) return; replyTo={user:selectedData.pseudo,text:selectedData.text}; document.getElementById('replyBar').style.display='flex'; document.getElementById('replyUser').textContent='~ '+selectedData.pseudo; document.getElementById('replyText').textContent=selectedData.text; clearSelect(); input.focus(); });
document.getElementById('selectCopy')?.addEventListener('click',()=>{ if(selectedData) navigator.clipboard.writeText(selectedData.text||''); clearSelect(); });
document.getElementById('selectDel')?.addEventListener('click',()=>{ if(!selectedData) return; document.getElementById('delModal').style.display='flex'; });
document.getElementById('delCancel')?.addEventListener('click',()=>{ document.getElementById('delModal').style.display='none'; });
document.getElementById('delForAll')?.addEventListener('click',async()=>{ if(selectedData&&selectedData.user_id!==myUserId&&selectedData.pseudo!==myPseudo){ alert('Tu ne peux supprimer pour tout le monde que TES messages, My Lord.'); return; } document.getElementById('delModal').style.display='none'; const id=selectedId; const {error}=await supabase.from('messages').update({text:'__DELETED__',media_url:null,media_type:null}).eq('id',id); if(error){ alert('Erreur : '+error.message); } else { const m=messagesCache.find(x=>x.id===id); if(m){ m.text='__DELETED__'; m.media_url=null; m.media_type=null; document.getElementById('msg-'+id)?.replaceWith(creerBulle(m)); sauverMessages(); } } clearSelect(); });
document.getElementById('delForMe')?.addEventListener('click',()=>{ document.getElementById('delModal').style.display='none'; deletedForMe.add(String(selectedId)); localStorage.setItem('otaworld_deleted_me', JSON.stringify([...deletedForMe])); document.getElementById('msg-'+selectedId)?.remove(); clearSelect(); });

/* ---- Vocaux : chargés seulement quand on appuie sur ▶ ---- */
window.playVoice=function(btn){ const row=btn.closest('.voice-row'); const audio=row.nextElementSibling; const timeEl=row.querySelector('.voice-time'); const bars=row.querySelectorAll('.voice-bars i'); if(currentVoice&&currentVoice!==audio){ currentVoice.pause(); if(currentBtn) currentBtn.textContent='▶'; } if(audio.paused){ audio.play(); btn.textContent='⏸'; currentVoice=audio; currentBtn=btn; } else { audio.pause(); btn.textContent='▶'; } audio.ontimeupdate=()=>{ timeEl.textContent=fmtTime(audio.currentTime); const pct=audio.duration&&isFinite(audio.duration)?audio.currentTime/audio.duration:0; bars.forEach((b,i)=>{ b.style.background=i/bars.length<=pct?'#53bdeb':'#aebac1'; }); }; audio.onended=()=>{ btn.textContent='▶'; timeEl.textContent=fmtTime(audio.duration); bars.forEach(b=>b.style.background='#aebac1'); currentVoice=null; }; };
window.changeSpeed=function(btn){ const audio=btn.closest('.voice-row').nextElementSibling; const speeds=[1,1.5,2]; let cur=parseFloat(btn.textContent)||1; let next=speeds[(speeds.indexOf(cur)+1)%speeds.length]; audio.playbackRate=next; btn.textContent=next+'x'; };

/* ---- Mentions / non lus ---- */
mentionFab.onclick=()=>{ if(mentionIds.length===0) return; const id=mentionIds[currentMentionIndex%mentionIds.length]; readMentions.add(id); saveReadMentions(); currentMentionIndex++; const el=document.getElementById('msg-'+id); if(el){ el.scrollIntoView({behavior:'smooth',block:'center'}); el.classList.add('msg-highlight'); setTimeout(()=>el.classList.remove('msg-highlight'),2000); } if(currentMentionIndex>=mentionIds.length){ mentionIds=[]; currentMentionIndex=0; mentionFab.style.display='none'; lastSeen=new Date().toISOString(); localStorage.setItem('otaworld_last_seen',lastSeen); } else mentionBadge.textContent=mentionIds.length-currentMentionIndex; unreadPill.style.display='none'; };
unreadPill.onclick=()=>{ allerEnBas(); unreadPill.style.display='none'; unreadCount.textContent='0'; lastSeen=new Date().toISOString(); localStorage.setItem('otaworld_last_seen',lastSeen); };
messagesEl.addEventListener('scroll',()=>{ if(estEnBas()){ unreadPill.style.display='none'; unreadCount.textContent='0'; lastSeen=new Date().toISOString(); localStorage.setItem('otaworld_last_seen',lastSeen); } },{passive:true});
input.addEventListener('input',()=>{ if(!mentionBox) return; const cursor=input.selectionStart; const before=input.value.slice(0,cursor); const match=before.match(/@([A-Za-z0-9_À-ÿ]*)$/); if(!match){ mentionBox.style.display='none'; return; } const search=match[1].toLowerCase(); const list=allPseudos.filter(p=>p.toLowerCase().includes(search)&&p!==myPseudo); if(list.length===0){ mentionBox.style.display='none'; return; } mentionBox.innerHTML=''; list.slice(0,6).forEach(p=>{ const item=document.createElement('div'); item.className='mention-item'; const photo=avatarMap[p]; const avatar=photo?`<b style="overflow:hidden;padding:0"><img src="${photo}" style="width:100%;height:100%;object-fit:cover"></b>`:`<b>${p.charAt(0).toUpperCase()}</b>`; item.innerHTML=`${avatar}<span>@${p}</span><small>Chasseur</small>`; item.addEventListener('mousedown',(e)=>{ e.preventDefault(); const c=input.selectionStart; const b2=input.value.slice(0,c); input.value=b2.replace(/@([A-Za-z0-9_À-ÿ]*)$/,'@'+p+' ')+input.value.slice(c); mentionBox.style.display='none'; input.focus(); }); mentionBox.appendChild(item); }); mentionBox.style.display='block'; });
document.getElementById('cancelReply').onclick=()=>{ replyTo=null; document.getElementById('replyBar').style.display='none'; };

/* ---- Envoi : la bulle apparaît tout de suite ---- */
async function envoyer(payload){
  const {data,error}=await supabase.from('messages').insert(payload).select(COLS).single();
  if(error){ alert('Erreur : '+error.message); return false; }
  ajouterMessage(data);
  return true;
}
form.addEventListener('submit',async(e)=>{ e.preventDefault(); const text=input.value.trim(); if(!text) return; const payload={user_id:myUserId,pseudo:myPseudo,text:text}; if(replyTo){ payload.reply_to_user=replyTo.user; payload.reply_to_msg=replyTo.text; } input.value=''; input.dispatchEvent(new Event('input')); if(mentionBox) mentionBox.style.display='none'; replyTo=null; document.getElementById('replyBar').style.display='none'; const ok=await envoyer(payload); if(!ok){ input.value=text; input.dispatchEvent(new Event('input')); return; } mentionIds.forEach(id=>readMentions.add(id)); saveReadMentions(); mentionIds=[]; currentMentionIndex=0; if(mentionFab) mentionFab.style.display='none'; lastSeen=new Date().toISOString(); localStorage.setItem('otaworld_last_seen',lastSeen); });

/* ---- Emoji / stickers / photo / micro ---- */
const emojiBtn=document.getElementById('emojiBtn'), emojiPicker=document.getElementById('emojiPicker'), stickerBtn=document.getElementById('stickerBtn'), stickerPicker=document.getElementById('stickerPicker'), attachBtn=document.getElementById('attachBtn'), photoInput=document.getElementById('photoInput'), micBtn=document.getElementById('micBtn'), recordingBar=document.getElementById('recordingBar'), recTime=document.getElementById('recTime');
const EMOJIS=['😀','😂','😍','😭','😡','😱','🔥','❤️','👑','⚔️','💪','👊','😎','🤔','🙏','👏','🎉','💀','😈','✨','🐉','🗡️','🛡️'];
const STICKERS=['😈','🔥','⚔️','👑','🐉','💀','😎','🗡️','🛡️','🌑','⚡','👊','😤','🤩','🎯','🏆','😂','😍','🙏','👏','🎉','💀'];
if(emojiBtn) emojiBtn.onclick=()=>{ if(stickerPicker) stickerPicker.style.display='none'; if(emojiPicker.style.display==='block'){ emojiPicker.style.display='none'; return; } emojiPicker.innerHTML=''; EMOJIS.forEach(e=>{ const s=document.createElement('span'); s.textContent=e; s.onclick=()=>{ input.value+=e; input.dispatchEvent(new Event('input')); input.focus(); }; emojiPicker.appendChild(s); }); emojiPicker.style.display='block'; };
if(stickerBtn) stickerBtn.onclick=()=>{ if(emojiPicker) emojiPicker.style.display='none'; if(stickerPicker.style.display==='block'){ stickerPicker.style.display='none'; return; } stickerPicker.innerHTML=''; STICKERS.forEach(e=>{ const s=document.createElement('span'); s.textContent=e; s.onclick=async()=>{ stickerPicker.style.display='none'; await envoyer({user_id:myUserId,pseudo:myPseudo,text:e,media_type:'sticker'}); }; stickerPicker.appendChild(s); }); stickerPicker.style.display='block'; };
if(attachBtn) attachBtn.onclick=()=>photoInput.click();
if(photoInput) photoInput.onchange=async()=>{ const file=photoInput.files[0]; if(!file) return; status.textContent='Envoi de la photo...'; const name=Date.now()+'-'+file.name.replace(/[^a-zA-Z0-9.]/g,''); const {error:upErr}=await supabase.storage.from('chat-media').upload(name,file); if(upErr){ alert('Erreur photo : '+upErr.message); status.textContent='En ligne — '+myPseudo; return; } const pub=supabase.storage.from('chat-media').getPublicUrl(name); await envoyer({user_id:myUserId,pseudo:myPseudo,text:'📷 Photo',media_url:pub.data.publicUrl,media_type:'image'}); status.textContent='En ligne — '+myPseudo; };
let mediaRecorder=null, audioChunks=[], recTimer=null, recSec=0, recPaused=false;
if(micBtn) micBtn.onclick=async()=>{ if(mediaRecorder&&mediaRecorder.state==='recording'){ stopRec(false); return; } try{ const stream=await navigator.mediaDevices.getUserMedia({audio:true}); mediaRecorder=new MediaRecorder(stream); audioChunks=[]; recSec=0; recPaused=false; mediaRecorder.ondataavailable=e=>{ if(e.data.size>0) audioChunks.push(e.data); }; mediaRecorder.onstop=async()=>{ clearInterval(recTimer); stream.getTracks().forEach(t=>t.stop()); if(audioChunks.length===0) return; const blob=new Blob(audioChunks,{type:'audio/webm'}); if(blob.size<1000){ alert('Vocal trop court, My Lord. Parle au moins 1 seconde.'); return; } const name=Date.now()+'-vocal.webm'; const {error:upErr}=await supabase.storage.from('chat-media').upload(name,blob); if(upErr){ alert('Erreur vocal : '+upErr.message); return; } const pub=supabase.storage.from('chat-media').getPublicUrl(name); await envoyer({user_id:myUserId,pseudo:myPseudo,text:'🎤 Vocal',media_url:pub.data.publicUrl,media_type:'audio'}); }; mediaRecorder.start(250); micBtn.classList.add('recording'); if(recordingBar) recordingBar.style.display='flex'; recTimer=setInterval(()=>{ if(!recPaused){ recSec++; if(recTime) recTime.textContent=fmtTime(recSec); } },1000); }catch(e){ alert('Micro refusé. Autorise le micro.'); } };
function stopRec(cancel){ if(mediaRecorder&&(mediaRecorder.state==='recording'||mediaRecorder.state==='paused')) mediaRecorder.stop(); if(micBtn) micBtn.classList.remove('recording'); if(recordingBar) recordingBar.style.display='none'; if(cancel) audioChunks=[]; }
document.getElementById('sendRec')?.addEventListener('click',()=>stopRec(false));
document.getElementById('cancelRec')?.addEventListener('click',()=>{ audioChunks=[]; stopRec(true); });
document.getElementById('pauseRec')?.addEventListener('click',(e)=>{ if(!mediaRecorder) return; if(mediaRecorder.state==='recording'){ mediaRecorder.pause(); recPaused=true; e.target.textContent='▶ Reprendre'; } else if(mediaRecorder.state==='paused'){ mediaRecorder.resume(); recPaused=false; e.target.textContent='⏸ Pause'; } });

load();