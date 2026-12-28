import {
    apiFetch,
    consumeFlashMessage,
    escapeHtml,
    getAuthSession,
    renderNavigation,
    setFlashMessage,
} from './api.js';

const mediaListEl = document.querySelector('#media-list');
const loadingEl = document.querySelector('#loading-state');
const errorEl = document.querySelector('#error-state');
const flashBannerEl = document.querySelector('#flash-banner');
const profileBannerEl = document.querySelector('#profile-banner');
const searchForm = document.querySelector('#search-form');
const searchInput = document.querySelector('#search-input');
const typeFilter = document.querySelector('#type-filter');
const checkProfileBtn = document.querySelector('#check-profile-btn');

let cachedMedia = [];
let favoriteIds = new Set();
let favoritesLoading = false;

const menuToggle = document.querySelector('#menu-toggle');
const navMenu = document.querySelector('#nav-menu');
const homeMenu = document.querySelector('#home-menu');
const catalogMenu = document.querySelector('#catalog-menu');
const catalogSection = document.querySelector('.catalog-section');
const homeSection = document.querySelector('#beranda');
const heroMediaWall = document.querySelector('#hero-media-wall');

function renderHeroMedia(items) {
    if (!heroMediaWall) return;
    const withThumbnails = items.filter((item) => item.thumbnail).slice(0, 18);
    if (!withThumbnails.length) {
        heroMediaWall.innerHTML = '';
        heroMediaWall.classList.add('empty');
        return;
    }

    const tiles = [...withThumbnails, ...withThumbnails].slice(0, 24);
    heroMediaWall.innerHTML = tiles.map((item) => `
        <div class="hero-media-tile">
            <img src="${escapeHtml(item.thumbnail)}" alt="" loading="eager">
        </div>
    `).join('');
}

const revealObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.12 })
    : null;

catalogSection?.classList.add('reveal-ready');
revealObserver?.observe(catalogSection);

if (!revealObserver) {
    catalogSection?.classList.add('is-visible');
}

function setActiveCatalogMenu(isCatalog) {
    homeMenu?.classList.toggle('active', !isCatalog);
    catalogMenu?.classList.toggle('active', isCatalog);
}

setActiveCatalogMenu(window.location.hash === '#katalog');

catalogMenu?.addEventListener('click', () => setActiveCatalogMenu(true));
homeMenu?.addEventListener('click', () => setActiveCatalogMenu(false));
window.addEventListener('hashchange', () => {
    setActiveCatalogMenu(window.location.hash === '#katalog');
});

let scrollSpyQueued = false;

function updateScrollSpy() {
    scrollSpyQueued = false;
    if (!catalogSection || !homeSection) return;

    const navbarHeight = document.querySelector('.navbar')?.offsetHeight || 64;
    const catalogTop = catalogSection.getBoundingClientRect().top;

    setActiveCatalogMenu(catalogTop <= navbarHeight + window.innerHeight * 0.22);
}

window.addEventListener('scroll', () => {
    if (scrollSpyQueued) return;
    scrollSpyQueued = true;
    window.requestAnimationFrame(updateScrollSpy);
}, { passive: true });

window.addEventListener('resize', updateScrollSpy);
updateScrollSpy();

if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', () => {
        const isOpen = navMenu.classList.toggle('open');
        menuToggle.setAttribute('aria-expanded', String(isOpen));
        menuToggle.setAttribute('aria-label', isOpen ? 'Tutup menu' : 'Buka menu');
    });

    navMenu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('open');
            menuToggle.setAttribute('aria-expanded', 'false');
        });
    });
}

function showFlash() {
    const flash = consumeFlashMessage();
    if (!flash || !flashBannerEl) return;
    flashBannerEl.textContent = flash.message;
    flashBannerEl.className = `alert alert-${flash.type === 'error' ? 'error' : flash.type === 'success' ? 'success' : 'info'}`;
}

function renderMediaCards(items) {
    if (!items.length) {
        mediaListEl.innerHTML = `
            <div class="panel" style="grid-column: 1 / -1; text-align: center; color: var(--text-muted);">
                Belum ada data media yang sesuai.
            </div>
        `;
        return;
    }

    mediaListEl.innerHTML = items
        .map((item) => {
            const typeClass =
                item.type === 'Anime' ? 'type-anime'
                    : item.type === 'Manga' ? 'type-manga'
                        : item.type === 'Drama' ? 'type-drama'
                            : 'type-film';
            const countText =
                item.type === 'Anime'
                    ? `${escapeHtml(item.episodes ?? '-')} Episode`
                    : item.type === 'Drama'
                        ? `${escapeHtml(item.episodes ?? '-')} Episode`
                        : item.type === 'Manga'
                            ? `${escapeHtml(item.chapters ?? '-')} Chapter`
                            : 'Film';

            const thumbHtml = item.thumbnail
                ? `<img class="media-thumb" src="${escapeHtml(item.thumbnail)}" alt="${escapeHtml(item.title)}" loading="lazy">`
                : `<div class="media-thumb-placeholder">Tidak ada thumbnail</div>`;
            const isFavorite = favoriteIds.has(String(item.id));

            return `
                <article class="media-card reveal-ready">
                    <div class="media-thumb-wrap">
                        ${thumbHtml}
                        <span class="type-badge ${typeClass}">${escapeHtml(item.type)}</span>
                        <button type="button" class="favorite-btn ${isFavorite ? 'active' : ''}" data-media-id="${escapeHtml(item.id)}" aria-label="${isFavorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}" aria-pressed="${isFavorite}">
                            ${isFavorite ? '♥' : '♡'}
                        </button>
                    </div>
                    <div class="media-body">
                        <h3 class="media-title">${escapeHtml(item.title)}</h3>
                        <p class="media-meta">Genre: ${escapeHtml(item.genre)}</p>
                        <p class="media-meta">${countText}</p>
                    </div>
                </article>
            `;
        })
        .join('');

    mediaListEl.querySelectorAll('.media-card.reveal-ready').forEach((card, index) => {
        card.style.transitionDelay = `${Math.min(index * 70, 350)}ms`;
        if (revealObserver) {
            revealObserver.observe(card);
        } else {
            card.classList.add('is-visible');
        }
    });
}

async function loadFavorites() {
    const { id, token } = getAuthSession();
    favoriteIds = new Set();
    if (!token || !id) return;

    try {
        favoritesLoading = true;
        const result = await apiFetch(`/users/${encodeURIComponent(id)}/collection`);
        const collection = Array.isArray(result?.data) ? result.data : [];
        favoriteIds = new Set(collection.map((item) => String(item.id)));
    } catch (error) {
        console.error('Gagal memuat koleksi favorit:', error);
    } finally {
        favoritesLoading = false;
    }
}

async function toggleFavorite(button) {
    const { id, token } = getAuthSession();
    if (!token || !id) {
        setFlashMessage('Silakan login untuk menyimpan media ke favorit.', 'info');
        window.location.href = 'login.html';
        return;
    }

    const mediaId = button.dataset.mediaId;
    const isFavorite = favoriteIds.has(String(mediaId));
    button.disabled = true;

    try {
        if (isFavorite) {
            await apiFetch(`/users/${encodeURIComponent(id)}/collection/${encodeURIComponent(mediaId)}`, { method: 'DELETE' });
            favoriteIds.delete(String(mediaId));
        } else {
            await apiFetch(`/users/${encodeURIComponent(id)}/collection/${encodeURIComponent(mediaId)}`, { method: 'POST' });
            favoriteIds.add(String(mediaId));
        }
        applyClientFilter();
    } catch (error) {
        window.alert(`Gagal memperbarui favorit: ${error.message}`);
        button.disabled = false;
    }
}

mediaListEl.addEventListener('click', (event) => {
    const button = event.target.closest('.favorite-btn');
    if (button) toggleFavorite(button);
});

function applyClientFilter() {
    const selectedType = typeFilter?.value || '';
    const filtered = selectedType
        ? cachedMedia.filter((item) => item.type === selectedType)
        : cachedMedia;
    renderMediaCards(filtered);
}

async function loadMedia(search = '') {
    loadingEl.classList.remove('hidden');
    errorEl.classList.add('hidden');
    errorEl.textContent = '';

    try {
        const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
        const result = await apiFetch(`/media${query}`);
        cachedMedia = Array.isArray(result?.data) ? result.data : [];
        renderHeroMedia(cachedMedia);
        applyClientFilter();
    } catch (error) {
        mediaListEl.innerHTML = '';
        errorEl.textContent = `Gagal memuat katalog FlipPlay: ${error.message}`;
        errorEl.classList.remove('hidden');
    } finally {
        loadingEl.classList.add('hidden');
    }
}

if (searchForm) {
    searchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        loadMedia(searchInput?.value || '');
    });
}

if (typeFilter) {
    typeFilter.addEventListener('change', applyClientFilter);
}

if (checkProfileBtn) {
    checkProfileBtn.addEventListener('click', async () => {
        checkProfileBtn.disabled = true;
        checkProfileBtn.textContent = 'Memeriksa...';
        profileBannerEl.classList.add('hidden');

        try {
            const result = await apiFetch('/auth/me');
            const user = result?.user || {};
            profileBannerEl.textContent = `Sesi aktif: ${user.name || '-'} (${user.email || '-'}) — Role: ${user.role || 'user'}`;
            profileBannerEl.classList.remove('hidden');
        } catch (error) {
            profileBannerEl.textContent = `Gagal memeriksa profil: ${error.message}`;
            profileBannerEl.className = 'alert alert-error';
        } finally {
            checkProfileBtn.disabled = false;
            checkProfileBtn.textContent = 'Cek Profil';
        }
    });
}

renderNavigation();
showFlash();
loadFavorites().then(() => {
    if (!favoritesLoading) renderMediaCards(cachedMedia);
    loadMedia();
});

