import { supabase } from '../supabase.js';
const $ = id => document.getElementById(id);
let admin = false;
const el = (tag, texte, classe) => Object.assign(document.createElement(tag), { textContent: texte || '', className: classe || '' });

async function charger() {
  const { data, error } = await supabase.from('boutique_articles').select('*').order('created_at', { ascending: false });
  $('liste').replaceChildren();
  if (error) return $('msg').textContent = 'La boutique est indisponible pour le moment.';
  $('msg').textContent = data.length ? '' : 'Les premiers articles arrivent bientôt.';
  for (const a of data) {
    const carte = el('article', '', 'o-item');
    const img = el('img'); img.src = a.image_url; img.alt = a.nom; img.loading = 'lazy';
    const lien = el('a', 'Commander sur WhatsApp', 'primary-btn');
    lien.href = `https://wa.me/${a.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent('Bonjour, je veux commander : ' + a.nom + ' (Otaworld)')}`;
    lien.target = '_blank'; lien.rel = 'noopener';
    carte.append(img, el('h3', a.nom), el('p', a.description), el('span', a.prix + ' $', 'o-price'), lien);
    if (admin) {
      const b = el('button', 'Retirer l’article');
      b.onclick = async () => {
        if (!confirm(`Retirer « ${a.nom} » ?`)) return;
        const { error } = await supabase.from('boutique_articles').delete().eq('id', a.id);
        if (error) alert(error.message); else charger();
      };
      carte.append(b);
    }
    $('liste').append(carte);
  }
}

$('form').onsubmit = async e => {
  e.preventDefault();
  const form = e.target, f = new FormData(form), photo = f.get('photo');
  const bouton = form.querySelector('button'); bouton.disabled = true;
  try {
    const chemin = crypto.randomUUID() + '.' + photo.name.split('.').pop();
    const envoi = await supabase.storage.from('boutique').upload(chemin, photo);
    if (envoi.error) throw envoi.error;
    const { error } = await supabase.from('boutique_articles').insert({
      nom: f.get('nom'), description: f.get('description'), prix: Number(f.get('prix')),
      whatsapp: f.get('whatsapp'), image_url: supabase.storage.from('boutique').getPublicUrl(chemin).data.publicUrl
    });
    if (error) throw error;
    form.reset(); $('admin').open = false; await charger();
  } catch (err) { alert('Publication impossible : ' + err.message); }
  bouton.disabled = false;
};

const { data: { user } } = await supabase.auth.getUser();
if (user) {
  const { data } = await supabase.from('boutique_admins').select('user_id').eq('user_id', user.id).maybeSingle();
  admin = !!data; $('admin').hidden = !admin;
}
charger();
