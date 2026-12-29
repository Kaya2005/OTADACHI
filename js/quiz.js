import { suivre } from './suivi.js';
import { supabase } from '../supabase.js';
import { raphael } from '../raphael.js';
import { getRankFromXP } from './config.js';

// ---------- XP : affichage partout ----------
function afficherXP(xp) {
  document.querySelectorAll('.xp-value, [data-xp], #xp, #userXp, #xpDisplay, #profileXp')
    .forEach(el => el.textContent = xp);
  localStorage.setItem('otaworld_xp', xp);
}

async function chargerXP() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 0;
  const { data } = await supabase
    .from('profiles').select('xp').eq('id', user.id).single();
  const xp = data?.xp || 0;
  afficherXP(xp);
  return xp;
}

// ---------- Liste des animes : [nom, héros, emoji] ----------
const ANIMES = [
['Naruto','Naruto Uzumaki','🍥'],['One Piece','Monkey D. Luffy','🏴‍☠️'],['Dragon Ball','Son Goku','🐉'],
['Bleach','Ichigo Kurosaki','⚔️'],['Attack on Titan','Eren Yeager','🧱'],['Demon Slayer','Tanjiro Kamado','🌊'],
['Jujutsu Kaisen','Yuji Itadori','👊'],['My Hero Academia','Izuku Midoriya','💥'],['Death Note','Light Yagami','📓'],
['Fullmetal Alchemist','Edward Elric','🦾'],['Hunter x Hunter','Gon Freecss','🎣'],['Solo Leveling','Sung Jinwoo','🗡️'],
['Blue Lock','Yoichi Isagi','⚽'],['Chainsaw Man','Denji','🪚'],['Spy x Family','Loid Forger','🕵️'],
['Tokyo Revengers','Takemichi Hanagaki','🏍️'],['Black Clover','Asta','🍀'],['Fairy Tail','Natsu Dragnir','🔥'],
['One Punch Man','Saitama','👊'],['Mob Psycho 100','Shigeo Kageyama','🧠'],['Haikyuu','Shoyo Hinata','🏐'],
['Kuroko no Basket','Tetsuya Kuroko','🏀'],['Slam Dunk','Hanamichi Sakuragi','🏀'],['Captain Tsubasa','Tsubasa Ozora','⚽'],
['Inazuma Eleven','Mark Evans','⚡'],['Yu-Gi-Oh','Yugi Muto','🃏'],['Pokémon','Sacha','⚡'],
['Digimon','Tai Kamiya','🦖'],['Beyblade','Tyson Granger','🌀'],['Detective Conan','Conan Edogawa','🔍'],
['Gintama','Gintoki Sakata','🍓'],['Re:Zero','Subaru Natsuki','⏳'],['Sword Art Online','Kirito','🗡️'],
['Overlord','Ainz Ooal Gown','💀'],['That Time I Got Reincarnated as a Slime','Limule Tempest','💧'],
['The Rising of the Shield Hero','Naofumi Iwatani','🛡️'],['Dr. Stone','Senku Ishigami','🧪'],
['The Promised Neverland','Emma','🏠'],['Fire Force','Shinra Kusakabe','🔥'],['Vinland Saga','Thorfinn','🪓'],
['Berserk','Guts','⚔️'],['JoJo\'s Bizarre Adventure','Jotaro Kujo','⭐'],['Cowboy Bebop','Spike Spiegel','🚀'],
['Neon Genesis Evangelion','Shinji Ikari','🤖'],['Code Geass','Lelouch Lamperouge','👑'],
['Steins;Gate','Okabe Rintaro','⏰'],['Your Name','Taki Tachibana','☄️'],['Spirited Away','Chihiro','🐷'],
['Princess Mononoke','Ashitaka','🐺'],['A Silent Voice','Shoya Ishida','🤟'],['Violet Evergarden','Violet Evergarden','✉️'],
['Frieren','Frieren','🧝'],['Mashle','Mash Burnedead','💪'],['Kaiju No. 8','Kafka Hibino','🦎'],
['Dandadan','Momo Ayase','👽'],['Wind Breaker','Haruka Sakura','🌪️'],['Sakamoto Days','Taro Sakamoto','🛒'],
['Boruto','Boruto Uzumaki','🌀'],['Seven Deadly Sins','Meliodas','🐷'],['Radiant','Seth','✨'],
['Wakfu','Yugo','🌀'],['Hellsing','Alucard','🧛'],['Tokyo Ghoul','Ken Kaneki','☕'],
['Parasyte','Shinichi Izumi','🖐️'],['Assassination Classroom','Koro-sensei','🐙'],['Noragami','Yato','⛩️'],
['Blue Exorcist','Rin Okumura','😈'],['Soul Eater','Maka Albarn','💀'],['Shaman King','Yoh Asakura','👻'],
['Inuyasha','Inuyasha','🐶'],['Rurouni Kenshin','Kenshin Himura','⚔️'],['Saint Seiya','Seiya','♐'],
['City Hunter','Ryo Saeba','🔫'],['Doraemon','Nobita','🤖'],['Sailor Moon','Usagi Tsukino','🌙'],
['Cardcaptor Sakura','Sakura Kinomoto','🌸'],['Fruits Basket','Tohru Honda','🍙'],['Toradora','Taiga Aisaka','🐯'],
['Anohana','Jinta Yadomi','🌼'],['Angel Beats','Yuzuru Otonashi','👼'],['86','Shinei Nouzen','⚙️'],
['Ranking of Kings','Bojji','👑'],['To Your Eternity','Fushi','🌱'],['Kakegurui','Yumeko Jabami','🎲'],
['Classroom of the Elite','Kiyotaka Ayanokoji','🎓'],['Oregairu','Hachiman Hikigaya','👀'],
['Konosuba','Kazuma Sato','💚'],['No Game No Life','Sora','🎮'],['Log Horizon','Shiroe','🧙'],
['Durarara','Mikado Ryugamine','🏍️'],['Black Lagoon','Revy','🔫'],['Psycho-Pass','Akane Tsunemori','🔫'],
['Ghost in the Shell','Motoko Kusanagi','🤖'],['Samurai Champloo','Mugen','⚔️'],['Kill la Kill','Ryuko Matoi','✂️'],
['Gurren Lagann','Simon','🌀'],['Little Witch Academia','Atsuko Kagari','🧹'],['Darling in the Franxx','Hiro','🌸'],
['Gundam','Amuro Ray','🤖'],['Saiki K','Kusuo Saiki','☕'],['Grand Blue','Iori Kitahara','🤿'],
['Made in Abyss','Riko','🕳️'],['Laid-Back Camp','Rin Shima','🏕️'],['Nichijou','Yuuko Aioi','😂'],
['Golden Kamuy','Saichi Sugimoto','❄️'],['Dororo','Hyakkimaru','⚔️'],['Mushishi','Ginko','🍃'],
['Moriarty the Patriot','William James Moriarty','🎩'],['Banana Fish','Ash Lynx','🍌'],
['Yuri on Ice','Yuri Katsuki','⛸️'],['Free!','Haruka Nanase','🏊'],['Ace of Diamond','Eijun Sawamura','⚾'],
['Bakuman','Moritaka Mashiro','✏️'],['Barakamon','Seishu Handa','🖌️']
];

const $ = id => document.getElementById(id);
let selected = null, questions = [], index = 0, score = 0;
let erreurs = [];
let timer = null, timeLeft = 10, locked = false, user = null, xpActuel = 0;

const today = () => new Date().toISOString().slice(0, 10);
const key = () => 'otaworld_quiz_' + (user?.id || 'invite');
const getState = () => { try { return JSON.parse(localStorage.getItem(key())) || {}; } catch { return {}; } };
const setState = s => localStorage.setItem(key(), JSON.stringify(s));
const melanger = a => [...a].sort(() => Math.random() - .5);

// Badge XP toujours visible
const badge = document.createElement('div');
badge.style.cssText = 'position:fixed;top:60px;right:12px;background:#130d21;border:1px solid #a45dff;color:#c18aff;padding:8px 14px;border-radius:20px;font-weight:bold;font-size:13px;z-index:99;box-shadow:0 0 15px #9b5cff44';
badge.innerHTML = '⚡ <span class="xp-value">0</span> XP';
document.body.appendChild(badge);

// ---------- Catégories ----------
function afficherCategories(filtre = '') {
  const box = $('categories');
  if (!box) return;
  box.innerHTML = '';
  ANIMES
    .filter(a => a[0].toLowerCase().includes(filtre.toLowerCase()))
    .forEach(a => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'category' + (selected === a[0] ? ' active' : '');
      b.innerHTML = `<span class="emoji">${a[2]}</span><span>${a[0]}</span>`;
      b.onclick = () => { selected = a[0]; afficherCategories($('searchAnime').value); };
      box.appendChild(b);
    });
  if (!box.children.length)
    box.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:#a99dbb">Aucun anime trouvé.</p>';
}

// AFFICHAGE IMMÉDIAT des catégories, avant tout le reste
afficherCategories();
$('searchAnime').addEventListener('input', e => afficherCategories(e.target.value));

// ---------- Questions : TON tableau admin d'abord ----------
async function genererQuestions() {
  let choisies = [];
  const { data: duTableau } = await supabase.from('questions')
    .select('*').eq('mode', 'quiz').eq('actif', true)
    .ilike('categorie', selected);

  if (duTableau && duTableau.length) {
    const { data: vues } = await supabase.from('questions_vues')
      .select('question_id').eq('user_id', user.id);
    const dejaVues = new Set((vues || []).map(v => v.question_id));
    const fraiches = melanger(duTableau.filter(q => !dejaVues.has(q.id)));
    const anciennes = melanger(duTableau.filter(q => dejaVues.has(q.id)));
    choisies = [...fraiches, ...anciennes].slice(0, 20);
    if (choisies.length) {
      await supabase.from('questions_vues').upsert(
        choisies.map(q => ({ user_id: user.id, question_id: q.id })),
        { onConflict: 'user_id,question_id' }
      );
    }
  }

  questions = choisies.map(q => ({
    q: q.question,
    bonne: q.bonne_reponse,
    choix: melanger([q.choix_a, q.choix_b, q.choix_c, q.choix_d])
  }));

  // Pas encore 20 questions dans ton tableau ? On complète avec l'ancien système
  if (questions.length < 20) {
    const principal = ANIMES.find(a => a[0] === selected);
    const pool = [principal, ...melanger(ANIMES.filter(a => a[0] !== selected)).slice(0, 19)];
    const generees = melanger(pool).map((a, i) => {
      if (i % 2 === 0) {
        const faux = melanger(ANIMES.filter(x => x[1] !== a[1])).slice(0, 3).map(x => x[1]);
        return { q: `Qui est le personnage principal de ${a[0]} ?`, bonne: a[1], choix: melanger([a[1], ...faux]) };
      }
      const faux = melanger(ANIMES.filter(x => x[0] !== a[0])).slice(0, 3).map(x => x[0]);
      return { q: `${a[1]} est le héros de quel anime ?`, bonne: a[0], choix: melanger([a[0], ...faux]) };
    });
    questions.push(...generees.slice(0, 20 - questions.length));
  }

  questions = melanger(questions).slice(0, 20);
}

async function changerXP(delta, raison) {
  const ancienRang = getRankFromXP(xpActuel);
  const { data, error } = await supabase.rpc('ajouter_xp', { delta, raison });
  if (error) { console.error(error); return; }
  xpActuel = data;
  afficherXP(xpActuel);
  // 🤖 RAPHAËL : montée en rang
  const nouveauRang = getRankFromXP(xpActuel);
  if (delta > 0 && nouveauRang !== ancienRang) {
    raphael('rang', { rang: nouveauRang });
  }
  if (xpActuel <= 0) {
    const s = getState();
    s.cooldownUntil = Date.now() + 5 * 60 * 60 * 1000;
    setState(s);
  }
}

function verifierBlocages() {
  const s = getState(), now = Date.now();
  const sessions = s.date === today() ? s.sessions || 0 : 0;
  $('sessionStat').textContent = `${Math.min(sessions + 1, 3)} / 3`;
  if (s.cooldownUntil && s.cooldownUntil > now) {
    $('cooldownBox').style.display = 'block';
    $('cooldownBox').innerHTML = `💀 <b>RÉCUPÉRATION DU SYSTÈME</b><br>Tu es tombé à 0 XP. Reviens dans environ ${Math.ceil((s.cooldownUntil - now) / 3600000)}h.`;
    $('startQuiz').disabled = true;
    return false;
  }
  if (sessions >= 3) {
    $('cooldownBox').style.display = 'block';
    $('cooldownBox').innerHTML = '⛔ <b>3 SESSIONS TERMINÉES</b><br>Reviens demain, chasseur.';
    $('startQuiz').disabled = true;
    return false;
  }
  if (s.date === today() && s.lastEnd && now - s.lastEnd < 3600000) {
    $('pauseBox').style.display = 'block';
    $('pauseText').textContent = `Prochaine session dans ${Math.ceil((3600000 - (now - s.lastEnd)) / 60000)} minute(s).`;
    $('startQuiz').disabled = true;
    return false;
  }
  $('startQuiz').disabled = false;
  return true;
}

function afficherQuestion() {
  locked = false;
  const q = questions[index];
  $('scoreText').textContent = `Score : ${score}/20 — Question ${index + 1}/20`;
  $('progress').style.width = (index / 20 * 100) + '%';
  $('question').textContent = q.q;
  $('resultBox').innerHTML = '';
  $('nextBtn').style.display = 'none';
  const box = $('answers');
  box.innerHTML = '';
  q.choix.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'opt';
    b.textContent = c;
    b.onclick = () => repondre(c, b);
    box.appendChild(b);
  });
  timeLeft = 10;
  $('timerText').textContent = '⏱️ 10s';
  clearInterval(timer);
  timer = setInterval(() => {
    timeLeft--;
    $('timerText').textContent = `⏱️ ${timeLeft}s`;
    if (timeLeft <= 0) repondre(null, null);
  }, 1000);
}

async function repondre(choix, bouton) {
  if (locked) return;
  locked = true;
  clearInterval(timer);
  const q = questions[index];
  const juste = choix === q.bonne;
  document.querySelectorAll('.opt').forEach(b => {
    b.disabled = true;
    if (b.textContent === q.bonne) b.style.borderColor = '#22c55e';
    if (b === bouton && !juste) b.style.borderColor = '#ff4444';
  });
  if (juste) { score++; supabase.rpc('frapper_boss').then(() => {}); }
  const serie = suivre(juste).serie;
  if (!juste) erreurs.push(q);
  $('scoreText').textContent = `Score : ${score}/20 — Question ${index + 1}/20`;
  await changerXP(juste ? 10 : -5, 'Quiz ' + selected);
  $('resultBox').innerHTML = `<div class="card">${juste
    ? `✅ Bonne réponse ! ${serie > 1 ? 'Série de ' + serie + ' 🔥 ' : ''}<b style="color:#22c55e">+10 XP</b>`
    : `❌ ${choix ? 'Mauvaise réponse.' : 'Temps écoulé !'} La réponse était <b>${q.bonne}</b>. <b style="color:#ff4444">-5 XP</b>`}
    <br>⚡ Tu as maintenant <b>${xpActuel} XP</b></div>`;
  $('nextBtn').textContent = index === 19 ? 'VOIR LE BILAN 🏆' : 'QUESTION SUIVANTE →';
  $('nextBtn').style.display = 'block';
}

function terminer() {
  const s = getState();
  const sessions = (s.date === today() ? s.sessions || 0 : 0) + 1;
  setState({ ...s, date: today(), sessions, lastEnd: Date.now() });
  $('progress').style.width = '100%';
  $('question').innerHTML = `🏆 <b>SESSION TERMINÉE</b><br><br>Score : ${score}/20<br>⚡ XP actuel : ${xpActuel} XP<br><br>⏳ Pause d'1h avant la prochaine session.`;
  $('answers').innerHTML = '';
  $('resultBox').innerHTML = '';
  $('nextBtn').style.display = 'none';
  $('timerText').textContent = '';
  afficherXP(xpActuel);
  suivre('session');
  const bilan = document.createElement('div');
  bilan.className = 'card';
  bilan.innerHTML = `<b>${Math.round(score * 5)} % de réussite</b><p><a href="quetes.html">Voir mes quêtes du jour</a></p>` + (erreurs.length ? '<h3>À revoir</h3>' : '<p>Sans faute !</p>');
  erreurs.forEach(e => bilan.append(Object.assign(document.createElement('p'), { textContent: e.q + ' Réponse : ' + e.bonne })));
  $('resultBox').append(bilan);
  // 🤖 RAPHAËL : quiz terminé ou échec
  raphael(score >= 10 ? 'quizTermine' : 'echecQuiz');
}

$('nextBtn').onclick = () => { index++; index >= 20 ? terminer() : afficherQuestion(); };

$('startQuiz').onclick = async () => {
  if (!selected) { alert('Choisis d\'abord un anime, chasseur ⚔️'); return; }
  if (!verifierBlocages()) return;
  // 🤖 RAPHAËL : nouveau quiz
  raphael('nouveauQuiz');
  $('startQuiz').disabled = true;
  $('startQuiz').textContent = '⏳ CHARGEMENT DES QUESTIONS...';
  await genererQuestions();
  index = 0; score = 0; erreurs = [];
  $('listBox').style.display = 'none';
  $('gameBox').style.display = 'block';
  afficherQuestion();
};

// ---------- Démarrage ----------
async function init() {
  const { data: { user: u } } = await supabase.auth.getUser();
  if (!u) { window.location.href = 'login.html'; return; }
  user = u;
  xpActuel = await chargerXP();
  verifierBlocages();
}
init();
// Clavier : touches 1 à 4 pour répondre
document.addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') document.querySelectorAll('.opt')[Number(e.key) - 1]?.click(); });
