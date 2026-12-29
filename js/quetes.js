import { supabase } from '../supabase.js';
import { lireSuivi } from './suivi.js';
// id, titre, champ suivi, objectif, XP (les gains sont aussi fixés dans le SQL)
const QUETES = [
  ['connexion', 'Présence du chasseur', null, 1, 10],
  ['repondre', 'Répondre à 20 questions', 'rep', 20, 30],
  ['justes', 'Trouver 12 bonnes réponses', 'ok', 12, 40],
  ['serie', 'Enchaîner 5 bonnes réponses', 'record', 5, 50],
  ['sessions', 'Terminer 2 épreuves', 'sessions', 2, 60]
];
const $ = id => document.getElementById(id);
const { data: { user } } = await supabase.auth.getUser();
if (!user) location.href = 'login.html';

async function afficher() {
  const jour = new Date().toISOString().slice(0, 10), s = lireSuivi();
  const { data, error } = await supabase.from('quetes_reclamees').select('quete').eq('user_id', user.id).eq('jour', jour);
  if (error) $('msg').textContent = 'Les récompenses ne sont pas encore activées.';
  const prises = new Set((data || []).map(x => x.quete));
  $('liste').replaceChildren(...QUETES.map(([id, titre, champ, but, xp]) => {
    const fait = Math.min(champ ? s[champ] : 1, but);
    const c = document.createElement('article'); c.className = 'o-item';
    c.innerHTML = `<h3>${titre}</h3><progress max="${but}" value="${fait}"></progress><span>${fait} / ${but}</span><span class="o-price">+${xp} XP</span>`;
    const b = document.createElement('button'); b.className = 'primary-btn';
    b.textContent = prises.has(id) ? 'Récompense reçue' : fait < but ? 'En cours' : 'Recevoir la récompense';
    b.disabled = !!error || prises.has(id) || fait < but;
    b.onclick = async () => {
      b.disabled = true;
      const r = await supabase.rpc('reclamer_quete', { q: id });
      if (r.error) $('msg').textContent = r.error.message;
      afficher();
    };
    c.append(b); return c;
  }));
}
afficher();
