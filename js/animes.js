
// ==========================================
// OTADACHI — ANIME DATABASE ENGINE
// API : JIKAN / MYANIMELIST
// ==========================================

const API = 'https://api.jikan.moe/v4';

const $ = id => document.getElementById(id);

let currentPage = 1;
let currentQuery = '';
let isLoading = false;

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

function getImage(anime) {
    return (
        anime.images?.webp?.large_image_url ||
        anime.images?.jpg?.large_image_url ||
        anime.images?.jpg?.image_url ||
        ''
    );
}

function getTitle(anime) {
    return anime.title || anime.title_english || 'Anime inconnu';
}

function getYear(anime) {
    return anime.year ||
        anime.aired?.prop?.from?.year ||
        'Inconnu';
}

// ==========================================
// AFFICHER LES RÉSULTATS
// ==========================================

function displayAnimes(animes) {

    const grid = $('animeGrid');

    if (!grid) return;

    grid.innerHTML = '';

    if (!Array.isArray(animes) || animes.length === 0) {
        grid.innerHTML = `
            <div class="empty">
                Aucun anime trouvé.
                <br><br>
                Essaie un autre nom.
            </div>
        `;
        return;
    }

    animes.forEach(anime => {

        const title = getTitle(anime);
        const image = getImage(anime);
        const score = anime.score
            ? `⭐ ${anime.score}`
            : '⭐ N/A';

        const card = document.createElement('article');

        card.className = 'anime-card';

        const poster = document.createElement('div');
        poster.className = 'poster';

        const img = document.createElement('img');

        img.alt = title;
        img.loading = 'lazy';
        img.src = image;

        img.onerror = () => {
            img.remove();
            poster.innerHTML = `
                <div style="
                    display:flex;
                    align-items:center;
                    justify-content:center;
                    height:100%;
                    color:#a99ab9;
                    font-size:12px;
                ">🎌 OTADACHI</div>
            `;
        };

        poster.appendChild(img);

        const info = document.createElement('div');
        info.className = 'anime-info';

        const titleElement = document.createElement('div');
        titleElement.className = 'anime-title';
        titleElement.textContent = title;

        const meta = document.createElement('div');
        meta.className = 'anime-meta';

        const year = document.createElement('span');
        year.textContent = getYear(anime);

        const rating = document.createElement('span');
        rating.className = 'rating';
        rating.textContent = score;

        meta.append(year, rating);
        info.append(titleElement, meta);
        card.append(poster, info);

        card.addEventListener('click', () => {
            showDetails(anime);
        });

        grid.appendChild(card);

    });

}

// ==========================================
// CHARGER LES ANIMES
// ==========================================

async function loadAnimes() {

    if (isLoading) return;

    isLoading = true;

    const grid = $('animeGrid');

    grid.innerHTML = `
        <div class="loading">
            Exploration de la base de données...
        </div>
    `;

    $('nextPage').disabled = true;
    $('previousPage').disabled = true;

    try {

        let url;

        if (currentQuery) {

            url = `${API}/anime?q=${encodeURIComponent(currentQuery)}&page=${currentPage}&limit=20&sfw=true`;

        } else {

            url = `${API}/top/anime?page=${currentPage}&limit=20&filter=bypopularity`;

        }

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(
                `Erreur API (${response.status}). Réessaie dans quelques instants.`
            );
        }

        const result = await response.json();

        displayAnimes(result.data || []);

        const pagination = result.pagination || {};

        $('resultCount').textContent =
            pagination.items?.total
                ? `${pagination.items.total} résultats`
                : '';

        $('previousPage').disabled = currentPage <= 1;

        $('nextPage').disabled =
            !pagination.has_next_page;

    } catch (error) {

        console.error('OTADACHI Anime API:', error);

        grid.innerHTML = `
            <div class="error">
                Impossible de contacter la base de données.
                <br><br>
                ${escapeHTML(error.message)}
                <br><br>
                Vérifie ta connexion Internet.
            </div>
        `;

    } finally {

        isLoading = false;

    }

}

// ==========================================
// RECHERCHE
// ==========================================

function initializeSearch() {

    const form = $('searchForm');
    const input = $('searchInput');

    form?.addEventListener('submit', event => {

        event.preventDefault();

        const query = input.value.trim();

        if (!query) {
            currentQuery = '';
            $('sectionTitle').textContent = '🔥 ANIMES POPULAIRES';
        } else {
            currentQuery = query;
            $('sectionTitle').textContent =
                `🔎 RÉSULTATS : ${query.toUpperCase()}`;
        }

        currentPage = 1;

        loadAnimes();

    });

}

// ==========================================
// FICHE DÉTAILLÉE
// ==========================================

function showDetails(anime) {

    const modal = $('animeModal');
    const details = $('animeDetails');

    const title = getTitle(anime);
    const image = getImage(anime);

    const genres = (anime.genres || [])
        .map(genre => genre.name)
        .join(' • ') || 'Non renseignés';

    const synopsis =
        anime.synopsis || 'Aucun synopsis disponible.';

    details.innerHTML = `
        <div class="detail-top">

            <img
                src="${escapeHTML(image)}"
                alt="${escapeHTML(title)}"
                onerror="this.style.display='none'"
            >

            <div>
                <h2>${escapeHTML(title)}</h2>

                <p>
                    ⭐ ${escapeHTML(anime.score ?? 'N/A')}
                    <br><br>
                    📅 ${escapeHTML(getYear(anime))}
                    <br><br>
                    🎬 ${escapeHTML(anime.type || 'Inconnu')}
                    <br><br>
                    📺 ${escapeHTML(anime.episodes ?? '?')} épisodes
                </p>
            </div>

        </div>

        <h3 style="
            color:#c18aff;
            font-size:12px;
            margin-top:15px;
        ">SYNOPSIS</h3>

        <p class="detail-description">
            ${escapeHTML(synopsis)}
        </p>

        <p class="detail-genres">
            GENRES : ${escapeHTML(genres)}
        </p>

        <a
            href="${escapeHTML(anime.url || 'https://myanimelist.net')}"
            target="_blank"
            rel="noopener noreferrer"
            style="
                display:block;
                margin-top:18px;
                padding:12px;
                text-align:center;
                background:#7135d6;
                color:white;
                border-radius:6px;
                text-decoration:none;
                font-size:11px;
                font-weight:bold;
            "
        >
            VOIR SUR MYANIMELIST ↗
        </a>
    `;

    modal.classList.add('active');

}

// ==========================================
// FERMER LA FICHE
// ==========================================

function initializeModal() {

    const modal = $('animeModal');

    $('closeModal')?.addEventListener('click', () => {
        modal.classList.remove('active');
    });

    modal?.addEventListener('click', event => {

        if (event.target === modal) {
            modal.classList.remove('active');
        }

    });

    document.addEventListener('keydown', event => {

        if (event.key === 'Escape') {
            modal.classList.remove('active');
        }

    });

}

// ==========================================
// PAGINATION
// ==========================================

function initializePagination() {

    $('previousPage')?.addEventListener('click', () => {

        if (currentPage <= 1 || isLoading) return;

        currentPage--;

        loadAnimes();

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });

    });

    $('nextPage')?.addEventListener('click', () => {

        if (isLoading) return;

        currentPage++;

        loadAnimes();

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });

    });

}

// ==========================================
// INITIALISATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    initializeSearch();

    initializeModal();

    initializePagination();

    loadAnimes();

});
