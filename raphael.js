// 🤖 RAPHAËL — voix du Système OTAWORLD (vrais audios)
const PHRASES = {
  bienvenue: () => "Bienvenue, nouvel éveillé. Avant tout, passe ton éveil pour révéler ton rang.",
  niveau: d => `Niveau supérieur atteint. Tu es maintenant niveau ${d.niveau}. Ta puissance augmente, continue.`,
  duel_recu: d => `Un duel t'attend. ${d.nom || "Un adversaire"} te défie, prépare-toi.`,
  classement: d => `Tu montes dans le classement. Tu es maintenant ${d.position}e, ne relâche pas.`,
  victoire: d => `Victoire confirmée. ${d.nom || "L'adversaire"} a été vaincu.`,
  defaite: () => "Défaite enregistrée. Revanche disponible dans 4 heures.",
  revanche: d => `Le délai est écoulé. Tu peux provoquer ${d.nom || "ton adversaire"} à nouveau.`,
  rang: d => `Rang supérieur atteint. Tu es maintenant rang ${d.rang}.`,
  depasse: d => `Attention. ${d.nom || "Un chasseur"} vient de te dépasser au classement.`,
  top3: d => `Tu entres dans le Top 3. Tu es ${d.position}e. Tous les regards sont sur toi.`,
  badge: d => `Nouveau badge débloqué : ${d.badge}. Récompense ajoutée à ton profil.`,
  premiere_publication: () => "Première publication enregistrée. Le monde commence à te remarquer.",
  retour: () => "Bon retour, chasseur. Tes rivaux ont progressé pendant ton absence.",
  objectif: d => `Plus que ${d.xp} XP avant le niveau suivant. Continue.`,
  nouveauQuiz: () => "Un nouveau quiz est disponible.",
  quizTermine: () => "Quiz terminé. Récompense ajoutée.",
  echecQuiz: () => "Quiz échoué. Réessaie, chasseur.",
  eveilTermine: () => "Éveil terminé. Ton rang est révélé."
};

// Tes vrais fichiers audio, dans assets/races/audio/
const AUDIOS = {
  bienvenue: "bienvenue.mp3",
  nouveauQuiz: "nouveau-quiz.mp3",
  quizTermine: "quiz-termine.mp3",
  echecQuiz: "echec-quiz.mp3",
  eveilTermine: "eveil-termine.mp3",
  rang: "montee-rang.mp3"
};

let file = [], parle = false, audioActuel = null;

function boite() {
  let el = document.getElementById("raphael");
  if (el) return el;
  el = document.createElement("div");
  el.id = "raphael";
  el.style.cssText = "position:fixed;left:12px;right:12px;bottom:18px;z-index:9999;max-width:520px;margin:auto;background:#121214;border:1px solid #c93622;border-radius:4px;padding:14px 16px;color:#f1ece1;box-shadow:0 0 25px #6d28d966;display:none;font-family:'Source Sans 3',sans-serif";
  el.innerHTML = `<div style="color:#cbc5b9;font-size:11px;font-weight:bold;letter-spacing:2px;margin-bottom:5px">🤖 RAPHAËL</div><div id="raphaelTexte" style="font-size:15px;line-height:1.55"></div>`;
  el.onclick = () => {
    el.style.display = "none";
    if (audioActuel) { audioActuel.pause(); audioActuel = null; }
    parle = false;
    suivant();
  };
  document.body.appendChild(el);
  return el;
}

export function raphael(type, donnees = {}) {
  if (!PHRASES[type]) return;
  file.push({ texte: PHRASES[type](donnees), audio: AUDIOS[type] || null });
  if (!parle) suivant();
}

function suivant() {
  const item = file.shift();
  if (!item) { parle = false; return; }
  parle = true;
  const el = boite();
  document.getElementById("raphaelTexte").textContent = item.texte;
  el.style.display = "block";

  const finir = () => setTimeout(() => { el.style.display = "none"; suivant(); }, 800);

  if (!item.audio) { setTimeout(finir, 4000); return; }

  audioActuel = new Audio(new URL("assets/races/audio/" + item.audio, import.meta.url));
  audioActuel.onended = finir;
  audioActuel.onerror = () => setTimeout(finir, 3000);
  audioActuel.play().catch(() => {
    // Le téléphone bloque le son sans toucher : on attend le premier toucher
    document.addEventListener("pointerdown", () => {
      if (audioActuel) audioActuel.play().catch(() => {});
    }, { once: true });
  });
}

window.parlerRaphael = (nom) => raphael(nom);