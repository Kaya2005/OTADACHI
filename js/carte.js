import { supabase } from '../supabase.js';
import { getRankFromXP, getLevelFromXP, RANK_COLORS, RACES } from './config.js';
const { data: { user } } = await supabase.auth.getUser();
if (!user) location.href = 'login.html';
const { data: p } = await supabase.from('profiles').select('username,xp,race').eq('id', user.id).single();
const race = RACES.find(r => r.id === p.race) || RACES[0], rang = getRankFromXP(p.xp), couleur = RANK_COLORS[rang];
const toile = document.getElementById('carte'), c = toile.getContext('2d');
const fond = new Image();
fond.src = `../assets/races/${race.id}.jpg`;
await fond.decode().catch(() => {});
await document.fonts.ready;
c.fillStyle = '#080611'; c.fillRect(0, 0, 1080, 1350);
if (fond.naturalWidth) {
  const e = Math.max(1080 / fond.width, 1350 / fond.height);
  c.drawImage(fond, (1080 - fond.width * e) / 2, (1350 - fond.height * e) / 2, fond.width * e, fond.height * e);
}
const voile = c.createLinearGradient(0, 500, 0, 1350);
voile.addColorStop(0, '#08061100'); voile.addColorStop(.5, '#080611ee'); c.fillStyle = voile; c.fillRect(0, 0, 1080, 1350);
c.strokeStyle = couleur; c.lineWidth = 16; c.strokeRect(24, 24, 1032, 1302);
const ecrire = (t, y, taille, col = '#fff') => { c.font = `800 ${taille}px Orbitron, sans-serif`; c.fillStyle = col; c.textAlign = 'center'; c.fillText(t, 540, y, 960); };
ecrire('OTAWORLD', 110, 52);
ecrire(p.username, 980, 92);
ecrire('Rang ' + rang, 1085, 70, couleur);
ecrire(`${race.nom}, niveau ${getLevelFromXP(p.xp)}, ${p.xp || 0} XP`, 1170, 40);
ecrire('Viens me défier sur Otaworld', 1265, 36, '#ffb15c');
const bouton = document.getElementById('partager');
bouton.disabled = false;
bouton.onclick = () => toile.toBlob(async b => {
  const f = new File([b], 'carte-otaworld.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {});
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: f.name });
  a.click();
});
