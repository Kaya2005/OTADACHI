// kingdoms.js — Pour la page LES ROYAUMES (royaumes.html)
import { supabase } from '../supabase.js';

const NAMES = {
  humain: 'ROYAUME HUMAIN',
  elfe: 'ROYAUME DES ELFES',
  demon: 'ROYAUME DÉMONIAQUE',
  vampire: 'ROYAUME DES VAMPIRES',
  ange: 'ROYAUME DES ANGES',
  esprit: 'ROYAUME DES ESPRITS',
  dragon: 'ROYAUME DES DRAGONS',
  cyborg: 'ROYAUME DES MACHINES'
};

async function init() {
  const cards = document.querySelectorAll('.kingdom-card');
  if (!cards.length) return;
  
  // On récupère TA race pour savoir c'est lequel ton Royaume
  let myRace = localStorage.getItem('otaworld_race') || null;
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase.from('profiles').select('race').eq('id', user.id).single();
      if (profile?.race) myRace = profile.race;
    }
  } catch (e) {}
  
  cards.forEach(card => {
    const title = card.querySelector('b')?.textContent?.trim() || '';
    // On retrouve la race de la carte par son titre
    const race = Object.keys(NAMES).find(k => NAMES[k] === title);
    
    card.style.cursor = 'pointer';
    
    // Si c'est TON royaume, on le met en surbrillance
    if (race && race === myRace) {
      card.style.border = '2px solid #ff9b49';
      card.style.boxShadow = '0 0 18px #ff9b4944';
      const badge = document.createElement('p');
      badge.textContent = '👑 TON ROYAUME — Clique pour entrer';
      badge.style.color = '#ff9b49';
      badge.style.fontWeight = 'bold';
      card.querySelector('.info').appendChild(badge);
    }
    
    card.addEventListener('click', () => {
      if (!myRace) {
        alert('✨ Fais d’abord ton Éveil pour découvrir ton Royaume !');
        location.href = 'awakening.html';
        return;
      }
      if (race === myRace) {
        // C'est TON royaume -> on entre dans MON TERRITOIRE + son chat
        location.href = 'kingdom.html';
      } else {
        alert('⛔ Ce n’est pas ton Royaume, My Lord !\nTon Royaume c’est : ' + (NAMES[myRace] || myRace) + '\nVa dans MON TERRITOIRE pour parler à ton peuple.');
      }
    });
  });
}

init();