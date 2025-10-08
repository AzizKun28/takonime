// -------------------- STATE MANAGEMENT --------------------
const state = {
  currentView: 'home',
  currentAnimeId: null,
  ongoingAnime: [],
  searchResults: []
};

// -------------------- DOM ELEMENTS --------------------
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const ongoingContainer = document.getElementById('ongoingContainer');
const searchResultsSection = document.getElementById('searchResultsSection');
const resultsContainer = document.getElementById('results');
const statusMessage = document.getElementById('statusMessage');
const animeDetailSection = document.getElementById('animeDetailSection');
const animeDetailContainer = document.getElementById('animeDetailContent');
const backBtn = document.getElementById('backBtn');
const ongoingSection = document.querySelector('.ongoing-section');
const searchBox = document.querySelector('.search-box');

const API_BASE = 'https://api.jikan.moe/v4';

// -------------------- INITIALIZATION --------------------
async function init() {
  await loadOngoingAnime();
  setupEventListeners();
}

function setupEventListeners() {
  searchBtn.addEventListener('click', handleSearch);
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSearch();
  });
  backBtn.addEventListener('click', () => navigateToHome());
}

// -------------------- NAVIGATION --------------------
function navigateToHome() {
  state.currentView = 'home';
  state.currentAnimeId = null;

  ongoingSection.classList.remove('hidden');
  searchBox.classList.remove('hidden');
  if (state.searchResults.length > 0) {
    searchResultsSection.classList.remove('hidden');
  }

  animeDetailSection.classList.remove('show'); // ✅ Reset transisi
  animeDetailSection.classList.add('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function navigateToDetail(animeId) {
  state.currentView = 'detail';
  state.currentAnimeId = animeId;

  ongoingSection.classList.add('hidden');
  searchResultsSection.classList.add('hidden');
  searchBox.classList.add('hidden');

  animeDetailSection.classList.remove('hidden');
  animeDetailSection.classList.add('show'); // ✅ Tambahkan animasi
  loadAnimeDetail(animeId);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// -------------------- ONGOING ANIME --------------------
async function loadOngoingAnime() {
  try {
    showLoading(ongoingContainer);
    const response = await fetch(`${API_BASE}/seasons/now?limit=12`);
    const data = await response.json();

    if (data.data && data.data.length > 0) {
      state.ongoingAnime = data.data;
      displayAnimeGrid(data.data, ongoingContainer);
    } else {
      ongoingContainer.innerHTML = '<p class="message">Tidak ada anime yang sedang tayang</p>';
    }
  } catch (error) {
    console.error('Error loading ongoing anime:', error);
    ongoingContainer.innerHTML = '<p class="message">Gagal memuat anime. Coba lagi nanti.</p>';
  }
}

// -------------------- SEARCH ANIME --------------------
async function handleSearch() {
  const query = searchInput.value.trim();
  if (!query) {
    showMessage('Masukkan nama anime yang ingin dicari');
    return;
  }

  try {
    showLoading(resultsContainer);
    searchResultsSection.classList.remove('hidden');

    const response = await fetch(`${API_BASE}/anime?q=${encodeURIComponent(query)}&limit=20`);
    const data = await response.json();

    if (data.data && data.data.length > 0) {
      state.searchResults = data.data;
      displayAnimeGrid(data.data, resultsContainer);
      hideMessage();
    } else {
      resultsContainer.innerHTML = '<p class="message">Tidak ada hasil ditemukan</p>';
    }
  } catch (error) {
    console.error('Error searching anime:', error);
    resultsContainer.innerHTML = '<p class="message">Gagal mencari anime. Coba lagi nanti.</p>';
  }
}

// -------------------- DISPLAY GRID --------------------
function displayAnimeGrid(animeList, container) {
  container.innerHTML = animeList.map(anime => `
    <div class="anime-card" onclick="navigateToDetail(${anime.mal_id})">
      <img src="${anime.images.jpg.large_image_url || anime.images.jpg.image_url}" 
           alt="${anime.title}"
           onerror="this.src='https://via.placeholder.com/250x350?text=No+Image'">
      <div class="anime-info">
        <h3>${anime.title}</h3>
        <div class="anime-meta">
          <span>📺 ${anime.episodes || '?'} Episode</span>
          <span>⭐ ${anime.score || 'N/A'}</span>
        </div>
      </div>
    </div>
  `).join('');
}

// -------------------- ANIME DETAIL --------------------
async function loadAnimeDetail(animeId) {
  try {
    showLoading(animeDetailContainer);

    const [animeResponse, episodesResponse] = await Promise.all([
      fetch(`${API_BASE}/anime/${animeId}/full`),
      fetch(`${API_BASE}/anime/${animeId}/episodes`)
    ]);

    const animeData = await animeResponse.json();
    const episodesData = await episodesResponse.json();

    if (animeData.data) {
      displayAnimeDetail(animeData.data, episodesData.data || []);
    } else {
      animeDetailContainer.innerHTML = '<p class="message">Gagal memuat detail anime</p>';
    }
  } catch (error) {
    console.error('Error loading anime detail:', error);
    animeDetailContainer.innerHTML = '<p class="message">Gagal memuat detail anime. Coba lagi nanti.</p>';
  }
}

// -------------------- DETAIL RENDER --------------------
function displayAnimeDetail(anime, episodes) {
  const trailerEmbed = anime.trailer?.embed_url
    ? `<iframe width="100%" height="400" src="${anime.trailer.embed_url}" frameborder="0" allowfullscreen></iframe>`
    : '<p><i>Trailer tidak tersedia.</i></p>';

  animeDetailContainer.innerHTML = `
    <div class="detail-container">
      <div class="detail-header">
        <img src="${anime.images.jpg.large_image_url}" 
             alt="${anime.title}" class="detail-poster">
        <div class="detail-info">
          <h1>${anime.title}</h1>
          <p><strong>Episode:</strong> ${anime.episodes || 'Tidak diketahui'}</p>
          <p><strong>Rating:</strong> ⭐ ${anime.score || 'N/A'}</p>
          <p><strong>Status:</strong> ${anime.status}</p>
          <p><strong>Tipe:</strong> ${anime.type}</p>
          <p><strong>Durasi:</strong> ${anime.duration}</p>
          <p><strong>Studio:</strong> ${anime.studios?.[0]?.name || '-'}</p>
        </div>
      </div>

      <div class="detail-synopsis">
        <h2>Sinopsis</h2>
        <p>${anime.synopsis || 'Sinopsis tidak tersedia.'}</p>
      </div>

      <div class="detail-trailer">
        <h2>🎬 Trailer</h2>
        ${trailerEmbed}
      </div>

      ${episodes.length > 0 ? `
        <div class="episodes-section">
          <h2>📺 Daftar Episode (${episodes.length})</h2>
          <div class="episodes-grid">
            ${episodes.map(ep => `
              <div class="episode-card">
                <div class="episode-number">EP ${ep.mal_id}</div>
                <div class="episode-title">${ep.title || `Episode ${ep.mal_id}`}</div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <button id="backToHome" class="back-btn">⬅️ Kembali</button>
    </div>
  `;

  document.getElementById('backToHome').addEventListener('click', navigateToHome);
}

// -------------------- UTILITIES --------------------
function showLoading(container) {
  container.innerHTML = '<div class="loading">⏳ Memuat...</div>';
}

function showMessage(message) {
  statusMessage.textContent = message;
  statusMessage.style.display = 'block';
  setTimeout(() => hideMessage(), 3000);
}

function hideMessage() {
  statusMessage.style.display = 'none';
}

// -------------------- START APP --------------------
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
