import { supabase } from '../supabase.js';

const messagesEl = document.getElementById('messages');
const emptyState = document.getElementById('emptyState');
const form = document.getElementById('messageForm');
const input = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendButton');
const statusEl = document.getElementById('connectionStatus');

// --- ON RÉCUPÈRE LA RACE DANS L'URL : discussion-race.html?race=Elfe ---
const params = new URLSearchParams(window.location.search);
const MA_RACE = params.get('race') || 'Humain';

let myId = null;
let myPseudo = 'Chasseur';

function setStatus(text, color = '#71ffb0') {
  if (statusEl) {
    statusEl.textContent = text;
    statusEl.style.color = color;
  }
}

function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function formatDay(dateStr) {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "AUJOURD'HUI";
  if (d.toDateString() === yesterday.toDateString()) return "HIER";
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase();
}

function renderMessages(data) {
  if (!data || data.length === 0) {
    if (emptyState) emptyState.style.display = 'block';
    return;
  }
  if (emptyState) emptyState.style.display = 'none';
  let html = '';
  let lastDay = '';
  data.forEach(m => {
    const day = formatDay(m.created_at);
    if (day !== lastDay) {
      html += `<div class="day-label">${day}</div>`;
      lastDay = day;
    }
    const isMine = m.user_id === myId;
    const pseudo = m.pseudo || 'Chasseur';
    html += `
      <div class="message ${isMine ? 'mine' : ''}">
        <div class="message-author">${isMine ? 'TOI' : pseudo}</div>
        <div class="bubble">${escapeHtml(m.text)}
          <div class="message-meta">${formatTime(m.created_at)}</div>
        </div>
      </div>`;
  });
  messagesEl.innerHTML = html;
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

async function loadMessages() {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('race', MA_RACE) // <-- SEULE DIFFÉRENCE : on filtre par Race
    .order('created_at', { ascending: true })
    .limit(100);
  if (error) {
    setStatus('Erreur de connexion', '#ff8585');
    return;
  }
  renderMessages(data);
  setStatus('● En ligne — Groupe ' + MA_RACE);
}

async function init() {
  setStatus('Connexion...', '#ff9b49');
  // Affiche la Race en haut
  const titleEl = document.getElementById('raceTitle');
  if (titleEl) titleEl.textContent = 'GROUPE ' + MA_RACE.toUpperCase();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  myId = user.id;
  const { data: prof } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();
  myPseudo = prof?.username || prof?.display_name || user.user_metadata?.username || 'Chasseur';
  await loadMessages();

  supabase
    .channel('otaworld-chat-' + MA_RACE)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => {
      loadMessages();
    })
    .subscribe();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  sendBtn.disabled = true;
  const { error } = await supabase.from('messages').insert({
    user_id: myId,
    pseudo: myPseudo,
    text: text,
    race: MA_RACE // <-- On envoie dans le bon groupe
  });
  if (error) {
    alert(error.message);
  } else {
    input.value = '';
    input.style.height = 'auto';
    await loadMessages();
  }
  sendBtn.disabled = false;
  input.focus();
});

input.addEventListener('input', () => {
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 110) + 'px';
});

init();