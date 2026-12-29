// OTAWORLD — ANIME V5 — via PROXY (marche même si Jikan est bloqué)
const $ = id => document.getElementById(id);
let currentPage = 1, currentQuery = '', isLoading = false, offset = 0;

function escapeHTML(v){ return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c])); }

// On passe par un proxy — ton téléphone n'appelle plus Jikan directement
function viaProxy(url){ return 'https://api.allorigins.win/raw?url=' + encodeURIComponent(url); }

async function fetchJikan(url){
  const c = new AbortController(); const t = setTimeout(()=>c.abort(), 12000);
  try{
    const res = await fetch(viaProxy(url), { signal: c.signal });
    clearTimeout(t);
    if(!res.ok) throw new Error('Jikan '+res.status);
    const j = await res.json();
    return (j.data||[]).map(a=>({
      id: a.mal_id, title: a.title || a.title_english, score: a.score,
      year: a.year || a.aired?.prop?.from?.year, type: a.type, episodes: a.episodes,
      synopsis: a.synopsis, url: a.url, image: a.images?.webp?.large_image_url || a.images?.jpg?.large_image_url || '',
      genres: (a.genres||[]).map(g=>g.name)
    }));
  }catch(e){ clearTimeout(t); throw e; }
}

async function fetchKitsu(query, isSearch){
  const c = new AbortController(); const t = setTimeout(()=>c.abort(), 12000);
  try{
    let url;
    if(isSearch) url = `https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(query)}&page[limit]=20&page[offset]=${offset}`;
    else url = `https://kitsu.io/api/edge/anime?sort=-averageRating&page[limit]=20&page[offset]=${offset}`;
    const res = await fetch(viaProxy(url), { signal: c.signal });
    clearTimeout(t);
    if(!res.ok) throw new Error('Kitsu '+res.status);
    const j = await res.json();
    return (j.data||[]).map(a=>{
      const at = a.attributes||{};
      return { id: a.id, title: at.canonicalTitle || at.titles?.en_jp, score: at.averageRating ? (Number(at.averageRating)/10).toFixed(1) : null, year: at.startDate ? at.startDate.slice(0,4) : 'Inconnu', type: at.showType, episodes: at.episodeCount, synopsis: at.synopsis, url: 'https://kitsu.io/anime/'+a.id, image: at.posterImage?.large || at.posterImage?.medium || '', genres: [] };
    });
  }catch(e){ clearTimeout(t); throw e; }
}

function displayAnimes(animes, source){
  const grid=$('animeGrid'); grid.innerHTML='';
  if(!animes?.length){ grid.innerHTML=`<div class="empty">Aucun anime trouvé.</div>`; return; }
  $('resultCount').textContent = `${animes.length} résultats • via ${source}`;
  animes.forEach(anime=>{
    const card=document.createElement('article'); card.className='anime-card';
    card.innerHTML=`<div class="poster"><img src="${escapeHTML(anime.image)}" loading="lazy" onerror="this.remove()"></div><div class="anime-info"><div class="anime-title">${escapeHTML(anime.title)}</div><div class="anime-meta"><span>${escapeHTML(anime.year)}</span><span class="rating">⭐ ${anime.score ?? 'N/A'}</span></div></div>`;
    card.addEventListener('click',()=>showDetails(anime));
    grid.appendChild(card);
  });
}

async function loadAnimes(){
  if(isLoading) return; isLoading=true;
  const grid=$('animeGrid');
  grid.innerHTML=`<div class="loading">Exploration...<br><br><small>Connexion via proxy...</small></div>`;
  $('nextPage').disabled=true; $('previousPage').disabled=true;
  const isSearch = !!currentQuery;
  try{
    const url = isSearch ? `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(currentQuery)}&page=${currentPage}&limit=20&sfw=true` : `https://api.jikan.moe/v4/top/anime?page=${currentPage}&limit=20&filter=bypopularity`;
    const animes = await fetchJikan(url);
    displayAnimes(animes, 'Jikan');
    $('previousPage').disabled = currentPage<=1; $('nextPage').disabled = false;
    isLoading=false; return;
  }catch(e1){ console.log('Jikan échoué:', e1.message); grid.innerHTML=`<div class="loading">Jikan via proxy échoué...<br>On essaie Kitsu...</div>`; }
  try{
    const animes = await fetchKitsu(currentQuery, isSearch);
    displayAnimes(animes, 'Kitsu');
    $('previousPage').disabled = offset<=0; $('nextPage').disabled = false;
  }catch(e2){
    grid.innerHTML=`<div class="error">❌ Jikan + Kitsu bloqués<br>${escapeHTML(e2.message)}<br><br><button onclick="location.reload()" style="margin-top:12px;padding:12px 18px;background:#7135d6;color:white;border:0;border-radius:6px">🔄 RÉESSAYER</button></div>`;
  }finally{ isLoading=false; }
}

function initializeSearch(){
  const form=$('searchForm'), input=$('searchInput'); let timer=null;
  input?.addEventListener('input',()=>{ clearTimeout(timer); timer=setTimeout(()=>{ currentQuery=input.value.trim(); offset=0; currentPage=1; $('sectionTitle').textContent=currentQuery?`🔎 RÉSULTATS : ${currentQuery.toUpperCase()}`:'🔥 ANIMES POPULAIRES'; loadAnimes(); },600); });
  form?.addEventListener('submit',e=>{ e.preventDefault(); currentQuery=input.value.trim(); offset=0; currentPage=1; $('sectionTitle').textContent=currentQuery?`🔎 RÉSULTATS : ${currentQuery.toUpperCase()}`:'🔥 ANIMES POPULAIRES'; loadAnimes(); });
}

function showDetails(anime){
  const modal=$('animeModal'), details=$('animeDetails');
  details.innerHTML=`<div class="detail-top"><img src="${escapeHTML(anime.image)}" onerror="this.style.display='none'"><div><h2>${escapeHTML(anime.title)}</h2><p>⭐ ${escapeHTML(anime.score??'N/A')}<br><br>📅 ${escapeHTML(anime.year)}<br><br>🎬 ${escapeHTML(anime.type||'Inconnu')}<br><br>📺 ${escapeHTML(anime.episodes??'?')} épisodes</p></div></div><h3 style="color:#c18aff;font-size:12px;margin-top:15px">SYNOPSIS</h3><p class="detail-description">${escapeHTML(anime.synopsis||'Aucun synopsis disponible.')}</p><p class="detail-genres">GENRES : ${escapeHTML((anime.genres||[]).join(' • ')||'Non renseignés')}</p><button id="markSeenBtn" style="display:block;width:100%;margin-top:18px;padding:14px;background:linear-gradient(110deg,#7135d6,#a45dff);color:white;border:0;border-radius:8px;font-weight:bold;cursor:pointer">✅ MARQUER COMME VU — +10 XP</button><a href="${escapeHTML(anime.url||'https://myanimelist.net')}" target="_blank" rel="noopener noreferrer" style="display:block;margin-top:10px;padding:12px;text-align:center;background:#1c122a;color:white;border:1px solid #392750;border-radius:6px;text-decoration:none;font-size:11px;font-weight:bold">VOIR LA FICHE ↗</a>`;
  modal.classList.add('active');
  $('markSeenBtn').addEventListener('click', async ()=>{
    const btn=$('markSeenBtn'); btn.disabled=true; btn.textContent='ENREGISTREMENT...';
    try{
      const { supabase } = await import('../supabase.js');
      const { data:{user} } = await supabase.auth.getUser(); if(!user){ window.location.href='login.html'; return;