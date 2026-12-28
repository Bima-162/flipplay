import {
    apiFetch,
    escapeHtml,
    getAuthSession,
    renderNavigation,
    setFlashMessage,
} from './api.js';

const loadingEl = document.querySelector('#favorites-loading');
const errorEl = document.querySelector('#favorites-error');
const emptyEl = document.querySelector('#favorites-empty');
const listEl = document.querySelector('#favorites-list');

function typeClass(type) {
    if (type === 'Anime') return 'type-anime';
    if (type === 'Manga') return 'type-manga';
    if (type === 'Drama') return 'type-drama';
    return 'type-film';
}

function detailText(item) {
    if (item.type === 'Anime' || item.type === 'Drama') {
        return `${item.episodes ?? '-'} Episode`;
    }
    if (item.type === 'Manga') {
        return `${item.chapters ?? '-'} Chapter`;
    }
    return 'Film';
}

function render(items) {
    emptyEl.classList.toggle('hidden', items.length > 0);
    listEl.innerHTML = items.map((item) => {
        const thumbnail = item.thumbnail
            ? `<img class="media-thumb" src="${escapeHtml(item.thumbnail)}" alt="${escapeHtml(item.title)}" loading="lazy">`
            : '<div class="media-thumb-placeholder">Tidak ada thumbnail</div>';

        return `
            <article class="media-card">
                <div class="media-thumb-wrap">
                    ${thumbnail}
                    <span class="type-badge ${typeClass(item.type)}">${escapeHtml(item.type)}</span>
                    <button type="button" class="favorite-btn active" data-media-id="${escapeHtml(item.id)}" aria-label="Hapus dari favorit" aria-pressed="true">♥</button>
                </div>
                <div class="media-body">
                    <h3 class="media-title">${escapeHtml(item.title)}</h3>
                    <p class="media-meta">Genre: ${escapeHtml(item.genre)}</p>
                    <p class="media-meta">${escapeHtml(detailText(item))}</p>
                </div>
            </article>
        `;
    }).join('');
}

async function removeFavorite(button) {
    const { id } = getAuthSession();
    button.disabled = true;
    try {
        await apiFetch(`/users/${encodeURIComponent(id)}/collection/${encodeURIComponent(button.dataset.mediaId)}`, { method: 'DELETE' });
        await loadFavorites();
    } catch (error) {
        errorEl.textContent = `Gagal menghapus favorit: ${error.message}`;
        errorEl.classList.remove('hidden');
        button.disabled = false;
    }
}

async function loadFavorites() {
    const { id, token } = getAuthSession();
    if (!token || !id) {
        setFlashMessage('Silakan login untuk melihat favorit.', 'info');
        window.location.href = 'login.html';
        return;
    }

    loadingEl.classList.remove('hidden');
    errorEl.classList.add('hidden');
    try {
        const result = await apiFetch(`/users/${encodeURIComponent(id)}/collection`);
        render(Array.isArray(result?.data) ? result.data : []);
    } catch (error) {
        errorEl.textContent = `Gagal memuat favorit: ${error.message}`;
        errorEl.classList.remove('hidden');
    } finally {
        loadingEl.classList.add('hidden');
    }
}

listEl.addEventListener('click', (event) => {
    const button = event.target.closest('.favorite-btn');
    if (button) removeFavorite(button);
});

renderNavigation();
loadFavorites();
