import { supabase } from '../supabase.js';
import { getRankFromXP, getLevelFromXP, RACES, RANK_COLORS } from './config.js';

const $ = id => document.getElementById(id);
const statusEl = $('status');
let myId = null;
let selectedFile = null;
let selectedCoverFile = null;

function setStatus(msg, color = '#aaa') {
  if (statusEl) { statusEl.textContent = msg; statusEl.style.color = color; }
}

function raceKey(race) {
  return (race || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function getKingdom(race) {
  const map = {
    humain: 'Royaume des Humains',
    elfe: 'Royaume des Elfes',
    demon: 'Royaume des Démons',
    vampire: 'Royaume des Vampires',
    ange: 'Royaume des Anges',
    esprit: 'Royaume des Esprits',
    dragon: 'Royaume des Dragons',
    cyborg: 'Royaume des Machines'
  };
  return map[raceKey(race)] || 'Royaume des Humains';
}

function getEmoji(race) {
  const map = {
    humain: '🧑',
    elfe: '🧝',
    demon: '😈',
    vampire: '🧛',
    ange: '👼',
    esprit: '👻',
    dragon: '🐉',
    cyborg: '🤖'
  };
  return map[raceKey(race)] || '⚔';
}

async function loadProfile() {
  setStatus('INITIALISATION DU SYSTÈME...');
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { window.location.href = 'login.html'; return; }
  myId = user.id;

  const { data: prof, error } = await supabase.from('profiles').select('*').eq('id', myId).single();
  if (error) { setStatus('Erreur: ' + error.message, '#ff8585'); return; }

  const name = prof.username || user.user_metadata?.username || 'Chasseur';
  const xp = Number(prof.xp || 0);
  // V2 — Rang et Niveau calculés depuis config.js, un seul endroit
  const rank = getRankFromXP(xp);
  const rankColor = RANK_COLORS[rank] || '#9ca3af';
  const level = getLevelFromXP(xp);
  const race = prof.race || 'non-eveille';
  const progress = xp % 100;

  // Avatar
  if (prof.avatar_url) $('avatar').innerHTML = `<img src="${prof.avatar_url}" alt="avatar">`;
  else $('avatar').textContent = getEmoji(race);

  // Cover
  if (prof.cover_url && $('cover')) $('cover').style.backgroundImage = `url(${prof.cover_url})`;

  // Bio
  if ($('bioInput')) $('bioInput').value = prof.bio || '';

  // Identité
  $('username').textContent = name;
  $('hunterId').textContent = 'IDENTIFIANT : ' + myId.slice(0, 8).toUpperCase();
  const rankEl = $('rank');
  rankEl.textContent = 'RANG ' + rank;
  rankEl.style.background = rankColor;
  rankEl.style.color = '#fff';
  rankEl.style.boxShadow = '0 0 18px ' + rankColor;

  // Stats V2 — vraies colonnes, pas de calculs inventés
  $('level').textContent = level;
  $('xp').textContent = xp;
  $('mana').textContent = prof.mana ?? 100;
  $('points').textContent = prof.points || 0;
  if ($('quizWon')) $('quizWon').textContent = prof.quiz_passed || 0;
  if ($('missions')) $('missions').textContent = prof.missions_completed || 0;
  if ($('boss')) $('boss').textContent = prof.bosses_fought || 0;
  if ($('guild')) $('guild').textContent = prof.guild || 'Sans guilde';
  $('rankInfo').textContent = rank;
  $('xpInfo').textContent = xp + ' XP';
  $('levelInfo').textContent = level;
  $('progressBar').style.width = progress + '%';
  $('progressText').textContent = progress + ' / 100 XP vers le niveau ' + (level + 1);
  $('race').textContent = race === 'non-eveille' ? 'Non éveillé' : race.toUpperCase();
  if ($('kingdom')) $('kingdom').textContent = getKingdom(race);
  if ($('kingdomPoints')) $('kingdomPoints').textContent = prof.points || 0;
  $('createdAt').textContent = prof.created_at ? new Date(prof.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '---';
  $('editUsername').value = name;
  $('email').textContent = user.email || '---';
  $('fullId').textContent = myId;

  // Éveil
  if ($('awakeningBanner')) {
    if (!prof.awakening_done) $('awakeningBanner').style.display = 'block';
    else $('awakeningBanner').style.display = 'none';
  }
  if ($('badges')) {
    $('badges').innerHTML = prof.awakening_done
      ? `<span class="pill">✨ Éveillé : ${race.toUpperCase()}</span>`
      : `<span class="pill">⚠️ Éveil non fait</span>`;
  }

  setStatus('SYSTÈME CONNECTÉ — BIENVENUE, ' + name.toUpperCase(), '#71ffb0');
}

// --- PHOTO (Base64, pas de bucket) ---
if ($('chooseAvatar')) $('chooseAvatar').addEventListener('click', () => $('avatarInput').click());

if ($('avatarInput')) $('avatarInput').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 500 * 1024) { setStatus('Photo trop lourde — max 500 Ko, prends une plus petite', '#ff8585'); return; }
  selectedFile = file;
  const reader = new FileReader();
  reader.onload = ev => { $('avatar').innerHTML = `<img src="${ev.target.result}" alt="avatar">`; };
  reader.readAsDataURL(file);
  setStatus('Photo choisie — clique ENREGISTRER LA PHOTO', '#ff9b49');
});

if ($('saveAvatar')) $('saveAvatar').addEventListener('click', async () => {
  if (!selectedFile) { setStatus('Choisis d’abord une photo', '#ff8585'); return; }
  setStatus('Enregistrement de la photo...');
  $('saveAvatar').disabled = true;
  try {
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = ev.target.result;
      const { error } = await supabase.from('profiles').update({ avatar_url: base64 }).eq('id', myId);
      if (error) throw error;
      setStatus('PHOTO ENREGISTRÉE ! ⚔', '#71ffb0');
      $('saveAvatar').disabled = false;
      selectedFile = null;
    };
    reader.readAsDataURL(selectedFile);
  } catch (err) {
    setStatus('Erreur photo: ' + err.message, '#ff8585');
    $('saveAvatar').disabled = false;
  }
});

// --- COVER (Base64 aussi) ---
if ($('coverInput')) $('coverInput').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 800 * 1024) { setStatus('Cover trop lourde — max 800 Ko', '#ff8585'); return; }
  const reader = new FileReader();
  reader.onload = async (ev) => {
    const base64 = ev.target.result;
    const { error } = await supabase.from('profiles').update({ cover_url: base64 }).eq('id', myId);
    if (error) { setStatus('Erreur cover: ' + error.message, '#ff8585'); return; }
    $('cover').style.backgroundImage = `url(${base64})`;
    setStatus('COVER ENREGISTRÉE ! 🖼️', '#71ffb0');
  };
  reader.readAsDataURL(file);
});

// --- BIO ---
if ($('saveBio')) $('saveBio').addEventListener('click', async () => {
  const { error } = await supabase.from('profiles').update({ bio: $('bioInput').value }).eq('id', myId);
  setStatus(error ? 'Erreur: ' + error.message : 'BIO SAUVEGARDÉE ! 📝', error ? '#ff8585' : '#71ffb0');
});

// --- PSEUDO ---
if ($('editProfileForm')) $('editProfileForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const newName = $('editUsername').value.trim();
  if (newName.length < 3 || newName.length > 20) { setStatus('Pseudo 3 à 20 caractères', '#ff8585'); return; }
  if (!/^[A-Za-z0-9_]+$/.test(newName)) { setStatus('Lettres, chiffres et _ uniquement', '#ff8585'); return; }
  setStatus('Enregistrement...');
  $('saveUsername').disabled = true;
  const { error } = await supabase.from('profiles').update({ username: newName }).eq('id', myId);
  if (error) setStatus('Erreur: ' + error.message, '#ff8585');
  else { setStatus('PSEUDO MODIFIÉ ! ⚔', '#71ffb0'); await loadProfile(); }
  $('saveUsername').disabled = false;
});

loadProfile();