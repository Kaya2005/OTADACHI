// ===== RAPHAEL - Voix du systeme =====
const RAPHAEL_AUDIOS = {
  bienvenue: "assets/races/audio/bienvenue.mp3",
  nouveauQuiz: "assets/races/audio/nouveau-quiz.mp3",
  quizTermine: "assets/races/audio/quiz-termine.mp3",
  echecQuiz: "assets/races/audio/echec-quiz.mp3",
  eveilTermine: "assets/races/audio/eveil-termine.mp3",
  monteeRang: "assets/races/audio/montee-rang.mp3"
};

let raphaelAudioActuel = null;

function parlerRaphael(nom) {
  const src = RAPHAEL_AUDIOS[nom];
  if (!src) return;
  if (raphaelAudioActuel) {
    raphaelAudioActuel.pause();
    raphaelAudioActuel.currentTime = 0;
  }
  raphaelAudioActuel = new Audio(src);
  raphaelAudioActuel.play().catch(() => {});
}

window.parlerRaphael = parlerRaphael;