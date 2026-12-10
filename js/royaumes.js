
import {
    supabase,
    isSupabaseConfigured
} from '../supabase.js';

// ==========================================
// OTADACHI — KINGDOM ENGINE
// ==========================================

const $ = id => document.getElementById(id);

let selectedRace = null;
let isLoading = false;

// ==========================================
// CONFIGURATION DES ROYAUMES
// ==========================================

const KINGDOMS = {
    'HUMAIN': {
        name: '⚔ ROYAUME HUMAIN',
        description: 'Le royaume de la volonté, de la stratégie et de l’adaptation. Les humains progressent grâce à leur détermination.'
    },

    'ELFE': {
        name: '🏹 ROYAUME DES ELFES',
        description: 'Un peuple ancien lié à la nature, à la sagesse et à la magie. Les elfes sont réputés pour leur agilité.'
    },

    'DÉMON': {
        name: '🔥 ROYAUME DÉMONIAQUE',
        description: 'Un royaume redoutable guidé par la puissance, l’ambition et une volonté sans limites.'
    },

    'SEMI-HUMAIN': {
        name: '🐺 ROYAUME DES HYBRIDES',
        description: 'Des êtres aux capacités extraordinaires qui combinent les forces de plusieurs espèces.'
    },

    'VAMPIRE': {
        name: '🩸 ROYAUME DES VAMPIRES',
        description: 'Un peuple mystérieux associé à la nuit, à la longévité et à la maîtrise des ombres.'
    }
};

// ==========================================
// UTILITAIRES
// ==========================================

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

function getRank(xp) {
    if (xp >= 5000) return 'SSS';
    if (xp >= 3000) return 'SS';
    if (xp >= 1500) return 'S';
    if (xp >= 1000) return 'A';
    if (xp >= 600) return 'B';
    if (xp >= 300) return 'C';
    if (xp >= 200) return 'D';
    if (xp >= 100) return 'E';
    return 'F';
}

function getLevel(xp) {
    return Math.floor(Math.max(0, xp) / 100) + 1;
}

function getName(player) {
    return player.username ||
        player.display_name ||
        player.full_name ||
        'Chasseur inconnu';
}

// ==========================================
// CHARGEMENT DES MEMBRES
// ==========================================

async function loadKingdom(race) {

    if (isLoading) return;

    if (!KINGDOMS[race]) return;

    if (!isSupabaseConfigured || !supabase) {
        showError('Supabase n’est pas configuré.');
        return;
    }

    selectedRace = race;
    isLoading = true;

    const details = $('kingdomDetails');
    const ranking = $('kingdomRanking');

    details.classList.add('active');

    $('kingdomName').textContent = KINGDOMS[race].name;
    $('kingdomDescription').textContent =
        KINGDOMS[race].description;

    $('kingdomMembers').textContent =
        'Recherche des membres...';

    ranking.innerHTML = `
        <div class="loading">
            Connexion au royaume...
        </div>
    `;

    details.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });

    try {

        const { data, error } = await supabase
            .from('profiles')
            .select('id, username, display_name, full_name, xp, race')
            .eq('race', race)
            .order('xp', { ascending: false })
            .limit(100);

        if (error) throw error;

        const players = data || [];

        $('kingdomMembers').textContent =
            `${players.length} chasseur(s) affiché(s) dans ce royaume`;

        displayKingdomRanking(players);

    } catch (error) {

        console.error('Kingdom error:', error);

        showError(error.message);

    } finally {

        isLoading = false;

    }

}

// ==========================================
// AFFICHER LE CLASSEMENT
// ==========================================

function displayKingdomRanking(players) {

    const ranking = $('kingdomRanking');

    ranking.innerHTML = '';

    if (!players.length) {

        ranking.innerHTML = `
            <div class="empty">
                Aucun chasseur dans ce royaume pour le moment.
                <br><br>
                Le premier membre à rejoindre ce royaume
                écrira son histoire !
            </div>
        `;

        return;
    }

    players.forEach((player, index) => {

        const xp = Number(player.xp || 0);
        const name = getName(player);

        const element = document.createElement('article');

        element.className = 'player';

        element.innerHTML = `
            <div class="position">
                #${index + 1}
            </div>

            <div class="avatar">
                ${escapeHTML(name.charAt(0).toUpperCase())}
            </div>

            <div class="player-info">
                <strong>${escapeHTML(name)}</strong>

                <small>
                    Niveau ${getLevel(xp)}
                    · Rang ${getRank(xp)}
                </small>
            </div>

            <div class="xp">
                ${xp.toLocaleString('fr-FR')} XP
            </div>
        `;

        ranking.appendChild(element);

    });

}

// ==========================================
// ERREURS
// ==========================================

function showError(message) {

    $('kingdomDetails').classList.add('active');

    $('kingdomRanking').innerHTML = `
        <div class="error">
            Impossible de charger ce royaume.
            <br><br>
            ${escapeHTML(message)}
        </div>
    `;

}

// ==========================================
// NOMBRE DE MEMBRES PAR ROYAUME
// ==========================================

async function loadKingdomCounts() {

    if (!supabase || !isSupabaseConfigured) return;

    try {

        const { data, error } = await supabase
            .from('profiles')
            .select('race');

        if (error) throw error;

        const counts = {};

        Object.keys(KINGDOMS).forEach(race => {
            counts[race] = 0;
        });

        (data || []).forEach(player => {

            const race = player.race;

            if (Object.hasOwn(counts, race)) {
                counts[race]++;
            }

        });

        document.querySelectorAll('.kingdom-card').forEach(card => {

            const race = card.dataset.race;

            const label = card.querySelector('.kingdom-count');

            if (label && counts[race] !== undefined) {

                label.textContent =
                    `${counts[race]} MEMBRE(S)`;

            }

        });

    } catch (error) {

        console.error('Kingdom counts:', error);

    }

}

// ==========================================
// INITIALISATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    document.querySelectorAll('.kingdom-card').forEach(card => {

        card.addEventListener('click', () => {

            const race = card.dataset.race;

            loadKingdom(race);

        });

    });

    $('closeDetails')?.addEventListener('click', () => {

        $('kingdomDetails').classList.remove('active');

        selectedRace = null;

    });

    loadKingdomCounts();

});
