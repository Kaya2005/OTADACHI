
import {
    supabase,
    isSupabaseConfigured
} from '../supabase.js';

// ==========================================
// OTADACHI — RANKING ENGINE
// ==========================================

const $ = id => document.getElementById(id);

const PAGE_SIZE = 20;
const MAX_PLAYERS = 100;

let allPlayers = [];
let visiblePlayers = PAGE_SIZE;
let currentUserId = null;

// ==========================================
// RANGS
// ==========================================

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

// ==========================================
// NIVEAU
// ==========================================

function getLevel(xp) {
    return Math.floor(Math.max(0, xp) / 100) + 1;
}

// ==========================================
// FORMAT XP
// ==========================================

function formatXP(xp) {
    return Number(xp || 0).toLocaleString('fr-FR');
}

// ==========================================
// SÉCURITÉ HTML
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

// ==========================================
// NOM DU JOUEUR
// ==========================================

function getPlayerName(player) {
    return player.username ||
        player.display_name ||
        player.full_name ||
        'Chasseur inconnu';
}

// ==========================================
// INITIALISATION
// ==========================================

async function initializeRanking() {

    const list = $('playerList');

    if (!isSupabaseConfigured || !supabase) {
        list.innerHTML = `
            <div class="error">
                Supabase n'est pas configuré.
            </div>
        `;
        return;
    }

    list.innerHTML = `
        <div class="loading">
            Connexion à la guilde...
        </div>
    `;

    try {

        const { data: authData } = await supabase.auth.getUser();

        currentUserId = authData?.user?.id || null;

        // Récupération des profils publics.
        const { data, error } = await supabase
            .from('profiles')
            .select('id, username, display_name, full_name, xp, race')
            .order('xp', { ascending: false })
            .limit(MAX_PLAYERS);

        if (error) throw error;

        allPlayers = data || [];

        // Tri de sécurité côté client.
        allPlayers.sort((a, b) => {
            return Number(b.xp || 0) - Number(a.xp || 0);
        });

        visiblePlayers = PAGE_SIZE;

        displayPodium();
        displayPlayers();
        displayMyPosition();

    } catch (error) {

        console.error('Ranking error:', error);

        list.innerHTML = `
            <div class="error">
                Impossible de charger le classement.<br><br>
                ${escapeHTML(error.message)}
            </div>
        `;

    }

}

// ==========================================
// PODIUM
// ==========================================

function displayPodium() {

    const podium = $('podium');

    if (!podium) return;

    podium.innerHTML = '';

    if (allPlayers.length === 0) {
        podium.innerHTML = `
            <div class="empty" style="grid-column:1/-1">
                Aucun chasseur classé pour le moment.
            </div>
        `;
        return;
    }

    const first = allPlayers[0];
    const second = allPlayers[1];
    const third = allPlayers[2];

    const positions = [
        {
            player: second,
            medal: '🥈',
            position: 2,
            className: ''
        },
        {
            player: first,
            medal: '🥇',
            position: 1,
            className: 'first'
        },
        {
            player: third,
            medal: '🥉',
            position: 3,
            className: ''
        }
    ];

    positions.forEach(item => {

        if (!item.player) return;

        const player = item.player;
        const name = getPlayerName(player);
        const xp = Number(player.xp || 0);

        const card = document.createElement('div');

        card.className = `podium-card ${item.className}`;

        card.innerHTML = `
            <div class="medal">${item.medal}</div>

            <div class="avatar">
                ${escapeHTML(name.charAt(0).toUpperCase())}
            </div>

            <div class="player-name">
                ${escapeHTML(name)}
            </div>

            <div class="player-xp">
                ${formatXP(xp)} XP
            </div>

            <div class="position">
                ${item.position}e PLACE
            </div>
        `;

        podium.appendChild(card);

    });

}

// ==========================================
// LISTE DES JOUEURS
// ==========================================

function displayPlayers() {

    const list = $('playerList');

    if (!list) return;

    list.innerHTML = '';

    const players = allPlayers.slice(0, visiblePlayers);

    if (players.length === 0) {
        list.innerHTML = `
            <div class="empty">
                Aucun chasseur dans le classement.
            </div>
        `;
        return;
    }

    players.forEach((player, index) => {

        const position = index + 1;
        const name = getPlayerName(player);
        const xp = Number(player.xp || 0);
        const rank = getRank(xp);
        const level = getLevel(xp);
        const race = player.race || 'Non définie';

        const isMe = player.id === currentUserId;

        const item = document.createElement('article');

        item.className = 'player';

        if (isMe) {
            item.style.borderColor = '#a45dff';
            item.style.background = '#21152f';
        }

        item.innerHTML = `
            <div class="rank-number">
                #${position}
            </div>

            <div class="player-avatar">
                ${escapeHTML(name.charAt(0).toUpperCase())}
            </div>

            <div class="player-info">
                <strong>
                    ${escapeHTML(name)}
                    ${isMe ? ' (TOI)' : ''}
                    <span class="rank-badge">
                        ${rank}
                    </span>
                </strong>

                <small>
                    ${escapeHTML(race)} · Niveau ${level}
                </small>
            </div>

            <div class="player-xp-box">
                <strong>${formatXP(xp)} XP</strong>
                <small>EXPÉRIENCE</small>
            </div>
        `;

        list.appendChild(item);

    });

    const loadMore = $('loadMore');

    if (loadMore) {
        loadMore.hidden = visiblePlayers >= allPlayers.length;
    }

}

// ==========================================
// POSITION PERSONNELLE
// ==========================================

function displayMyPosition() {

    const box = $('myPosition');
    const text = $('myPositionText');

    if (!box || !text || !currentUserId) return;

    const index = allPlayers.findIndex(
        player => player.id === currentUserId
    );

    if (index === -1) {
        box.style.display = 'block';
        text.textContent =
            'Ton profil ne figure pas encore dans le Top 100.';
        return;
    }

    const player = allPlayers[index];

    box.style.display = 'block';

    text.textContent =
        `#${index + 1} · ${formatXP(player.xp)} XP · Rang ${getRank(Number(player.xp || 0))}`;

}

// ==========================================
// AFFICHER PLUS
// ==========================================

function loadMorePlayers() {

    visiblePlayers += PAGE_SIZE;

    if (visiblePlayers > MAX_PLAYERS) {
        visiblePlayers = MAX_PLAYERS;
    }

    displayPlayers();

}

// ==========================================
// ÉVÉNEMENTS
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    const button = $('loadMore');

    if (button) {
        button.addEventListener('click', loadMorePlayers);
    }

    initializeRanking();

});
