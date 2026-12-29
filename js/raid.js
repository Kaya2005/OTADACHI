import { supabase } from '../supabase.js';
const $ = id => document.getElementById(id);
const BOSS = [['🐲','Ignar, le dragon dévoreur'],['👹','Kurogami, le roi démon'],['🦑','L’Abysse aux mille bras'],['🤖','Unité Zéro']];
const [icone, nom] = BOSS[Math.floor((Date.now() / 864e5 + 3) / 7) % BOSS.length];
$('boss').textContent = icone; $('nom').textContent = nom;
let avant = null;
async function charger() {
  const { data, error } = await supabase.rpc('etat_raid');
  if (error) return $('etat').textContent = 'Le raid n’est pas encore activé.';
  const total = data.reduce((t, r) => t + Number(r.degats), 0), reste = Math.max(5000 - total, 0);
  if (avant !== null && total > avant) { $('boss').classList.remove('touche'); void $('boss').offsetWidth; $('boss').classList.add('touche'); }
  avant = total;
  $('vie').value = reste;
  $('etat').textContent = reste ? `${reste} points de vie restants. Chaque bonne réponse au quiz inflige 10 dégâts.` : 'Boss vaincu ! Les combattants peuvent prendre leur butin.';
  $('butin').hidden = !!reste;
  $('royaumes').replaceChildren(...data.map((r, i) => Object.assign(document.createElement('div'), {
    className: 'o-item', textContent: `${i ? i + 1 + '.' : '👑'} ${r.race} : ${r.degats} dégâts`
  })));
}
$('butin').onclick = async () => {
  const { error } = await supabase.rpc('butin_raid');
  $('etat').textContent = error ? error.message : '+100 XP ajoutés à ton profil.';
  $('butin').disabled = true;
};
charger(); setInterval(charger, 10000);
