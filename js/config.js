// ⚔️ OTAWORLD — Configuration centrale
// Une seule échelle de rang et de niveau pour tout le site

export function getRankFromXP(xp) {
   xp = Number(xp || 0);
   if (xp >= 12000) return 'Légendaire';
   if (xp >= 8000) return 'Nation';
   if (xp >= 5000) return 'SSS';
   if (xp >= 3500) return 'SS';
   if (xp >= 2000) return 'S';
   if (xp >= 1000) return 'A';
   if (xp >= 600) return 'B';
   if (xp >= 300) return 'C';
   if (xp >= 100) return 'D';
   return 'E';
}

export function getLevelFromXP(xp) {
   return Math.floor(Number(xp || 0) / 100) + 1;
}

export const RANK_COLORS = {
   E: '#9ca3af',
   D: '#22c55e',
   C: '#3b82f6',
   B: '#a855f7',
   A: '#f59e0b',
   S: '#facc15',
   SS: '#f97316',
   SSS: '#ef4444',
   Nation: '#00ffff',
   'Légendaire': '#ff00ff'
};

export const RACES = [
   { id: 'humain', nom: 'Humain', emoji: '🧑', royaume: 'Royaume des Humains' },
   { id: 'elfe', nom: 'Elfe', emoji: '🧝', royaume: 'Royaume des Elfes' },
   { id: 'demon', nom: 'Démon', emoji: '😈', royaume: 'Royaume des Démons' },
   { id: 'vampire', nom: 'Vampire', emoji: '🧛', royaume: 'Royaume des Vampires' },
   { id: 'ange', nom: 'Ange', emoji: '👼', royaume: 'Royaume des Anges' },
   { id: 'esprit', nom: 'Esprit', emoji: '👻', royaume: 'Royaume des Esprits' },
   { id: 'dragon', nom: 'Dragon', emoji: '🐉', royaume: 'Royaume des Dragons' },
   { id: 'cyborg', nom: 'Cyborg', emoji: '🤖', royaume: 'Royaume des Machines' }
];