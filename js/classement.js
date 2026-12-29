import { supabase } from '../supabase.js';
import { getRankFromXP, getLevelFromXP, RANK_COLORS } from './config.js';

const podiumEl = document.getElementById('podium');
const playerListEl = document.getElementById('playerList');
const myPositionEl = document.getElementById('myPosition');
const myPositionText = document.getElementById('myPositionText');
const loadMoreBtn = document.getElementById('loadMore');

let allPlayers = [];
let visibleCount = 20;
let myId = null;
let filter = 'all';

function getInitial(name) {
  if (!name) return '⚔';
  return name.trim().charAt(0).toUpperCase();
}

function avatarHtml(p) {
  const photo = p.avatar_url || p.avatar || p.photo || p.photo_url;
  if (photo) {
    return `<img src="${photo}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" alt="">`;
  }
  return getInitial(p.username || p.display_name || p.pseudo || 'Chasseur');
}

function getRankName(xp) {
  return 'RANG ' + getRankFromXP(xp || 0);
}

function getFiltered() {
  if (filter === 'all') return allPlayers;
  if (filter === 'Nation') return allPlayers.filter(p => ['Nation','Légendaire'].includes(getRankFromXP(p.xp||0)));
  if (filter === 'Légendaire') return allPlayers.filter(p => getRankFromXP(p.xp||0) === 'Légendaire');
  if (filter === 'S') return allPlayers.filter(p => ['S','SS','SSS','Nation','Légendaire'].includes(getRankFromXP(p.xp||0)));
  return allPlayers;
}

function updateLegendBox() {
  const box = document.getElementById('legendBox');
  if (box) box.style.display = (filter === 'Nation' || filter === 'Légendaire') ? 'block' : 'none';
}

function renderPodium(players) {
  updateLegendBox();
  if (!players || players.length === 0) { podiumEl.innerHTML = ''; return; }
  const order = [];
  if (players[1]) order.push({ p: players[1], pos: 2, medal: '🥈' });
  if (players[0]) order.push({ p: players[0], pos: 1, medal: '🥇' });
  if (players[2]) order.push({ p: players[2], pos: 3, medal: '🥉' });
  podiumEl.innerHTML = order.map(({ p, pos, medal }) => {
    const name = p.username || p.display_name || p.pseudo || 'Chasseur';
    const isMe = p.id === myId ? ' (TOI)' : '';
    const rank = getRankFromXP(p.xp || 0);
    const color = RANK_COLORS[rank] || '#fff';
    return `
      <div class="podium-card ${pos === 1 ? 'first' : ''}" style="${pos===1?'border-color:'+color:''}">
        <div class="medal">${medal}</div>
        <div class="avatar" style="overflow:hidden">${avatarHtml(p)}</div>
        <div class="player-name">${name}${isMe}</div>
        <div class="player-xp">${p.xp || 0} XP</div>
        <div class="position" style="color:${color}">${pos === 1 ? '👑 CHAMPION' : pos + 'ÈME PLACE'} • ${rank}</div>
      </div>`;
  }).join('');
}

function renderList() {
  updateLegendBox();
  const filtered = getFiltered();
  const rest = filtered.slice(3);
  const toShow = rest.slice(0, visibleCount);
  if (loadMoreBtn) loadMoreBtn.hidden = true;
  if (toShow.length === 0) {
    if (filtered.length > 0 && filtered.length <= 3) {
      playerListEl.innerHTML = '<div class="empty">Le reste du classement arrive bientôt, My Lord !</div>';
    } else {
      playerListEl.innerHTML = '<div class="empty">Aucun chasseur dans cette catégorie pour l’instant.<br>Sois le premier !</div>';
    }
    return;
  }
  playerListEl.innerHTML = toShow.map((p, i) => {
    const name = p.username || p.display_name || p.pseudo || 'Chasseur';
    const isMe = p.id === myId;
    const rank = getRankFromXP(p.xp || 0);
    const color = RANK_COLORS[rank] || '#fff';
    const realPos = i + 4;
    return `
      <div class="player" style="${isMe ? 'border-color:#ff9b49;background:#251339' : ''}">
        <div class="rank-number">${realPos}</div>
        <div class="player-avatar" style="overflow:hidden">${avatarHtml(p)}</div>
        <div class="player-info">
          <strong>${name} ${isMe ? '<span class="rank-badge">TOI</span>' : ''}</strong>
          <small>${p.race || 'Humain'} • <span style="color:${color};font-weight:bold">${getRankName(p.xp || 0)}</span></small>
        </div>
        <div class="player-xp-box">
          <strong>${p.xp || 0} XP</strong>
          <small>NIVEAU ${getLevelFromXP(p.xp || 0)}</small>
        </div>
      </div>`;
  }).join('');
  if (loadMoreBtn) loadMoreBtn.hidden = visibleCount >= rest.length;
}

function renderMyPosition() {
  if (!myId) return;
  const idx = allPlayers.findIndex(p => p.id === myId);
  if (idx === -1) {
    myPositionEl.style.display = 'block';
    myPositionText.textContent = 'Pas encore classé — Fais un Quiz pour gagner de l’XP !';
    return;
  }
  const me = allPlayers[idx];
  myPositionEl.style.display = 'block';
  myPositionText.textContent = `#${idx + 1} — ${me.username || me.pseudo || 'Chasseur'} • ${me.xp || 0} XP • ${getRankName(me.xp || 0)} • NIVEAU ${getLevelFromXP(me.xp || 0)}`;
}

async function load() {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) myId = user.id;
    const { data, error } = await supabase.from('profiles').select('*').order('xp', { ascending: false }).limit(100);
    if (error) { playerListEl.innerHTML = `<div class="error">Erreur: ${error.message}</div>`; return; }
    allPlayers = data || [];
    renderPodium(getFiltered());
    renderList();
    renderMyPosition();
  } catch (err) {
    playerListEl.innerHTML = `<div class="error">Erreur: ${err.message}</div>`;
  }
}

document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    filter = btn.dataset.f || 'all';
    visibleCount = 20;
    renderPodium(getFiltered());
    renderList();
  });
});

if (loadMoreBtn) loadMoreBtn.addEventListener('click', () => { visibleCount += 20; renderList(); });
load();