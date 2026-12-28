import {
    apiFetch,
    clearFieldErrors,
    escapeHtml,
    renderNavigation,
    requireCreator,
    showFieldErrors,
} from './api.js';

// Route guard: hanya creator yang boleh membuka halaman ini
const isAllowed = requireCreator();

const studioAlertEl = document.querySelector('#studio-alert');
const studioLoadingEl = document.querySelector('#studio-loading');
const tbodyEl = document.querySelector('#studio-media-tbody');
const mediaForm = document.querySelector('#media-form');
const formHeadingEl = document.querySelector('#form-heading');
const editingIdInput = document.querySelector('#editing-media-id');
const typeSelect = document.querySelector('#type');
const episodesGroup = document.querySelector('#episodes-group');
const chaptersGroup = document.querySelector('#chapters-group');
const episodesInput = document.querySelector('#episodes');
const chaptersInput = document.querySelector('#chapters');
const thumbnailInput = document.querySelector('#thumbnail');
const previewWrap = document.querySelector('#thumbnail-preview-wrap');
const previewImg = document.querySelector('#thumbnail-preview');
const submitBtn = document.querySelector('#media-submit-btn');
const cancelEditBtn = document.querySelector('#cancel-edit-btn');
const refreshBtn = document.querySelector('#refresh-studio-btn');

let mediaItems = [];

function showStudioAlert(message, type = 'info') {
    studioAlertEl.textContent = message;
    studioAlertEl.className = `alert alert-${type}`;
}

function hideStudioAlert() {
    studioAlertEl.className = 'alert hidden';
    studioAlertEl.textContent = '';
}

function syncTypeFields() {
    const type = typeSelect.value;
    if (type === 'Anime' || type === 'Drama') {
        episodesGroup.classList.remove('hidden');
        episodesInput.disabled = false;
        episodesGroup.querySelector('label').textContent = type === 'Drama' ? 'Jumlah Episode Drama' : 'Jumlah Episode';
        chaptersGroup.classList.add('hidden');
        chaptersInput.disabled = true;
        chaptersInput.value = '';
    } else if (type === 'Manga') {
        chaptersGroup.classList.remove('hidden');
        chaptersInput.disabled = false;
        episodesGroup.classList.add('hidden');
        episodesInput.disabled = true;
        episodesInput.value = '';
    } else {
        episodesGroup.classList.add('hidden');
        episodesInput.disabled = true;
        episodesInput.value = '';
        chaptersGroup.classList.add('hidden');
        chaptersInput.disabled = true;
        chaptersInput.value = '';
    }
}

function resetFormMode() {
    mediaForm.reset();
    clearFieldErrors(mediaForm);
    editingIdInput.value = '';
    formHeadingEl.textContent = 'Tambah Media Baru';
    submitBtn.textContent = 'Simpan Media';
    cancelEditBtn.classList.add('hidden');
    previewWrap.classList.add('hidden');
    previewImg.src = '';
    syncTypeFields();
}

function startEditMode(item) {
    clearFieldErrors(mediaForm);
    hideStudioAlert();
    editingIdInput.value = String(item.id);
    formHeadingEl.textContent = `Edit Media: ${item.title}`;
    submitBtn.textContent = 'Perbarui Media';
    cancelEditBtn.classList.remove('hidden');

    mediaForm.title.value = item.title || '';
    typeSelect.value = item.type || 'Anime';
    syncTypeFields();
    mediaForm.genre.value = item.genre || '';

    if (item.type === 'Anime' || item.type === 'Drama') {
        episodesInput.value = item.episodes ?? '';
    } else if (item.type === 'Manga') {
        chaptersInput.value = item.chapters ?? '';
    }

    thumbnailInput.value = '';
    if (item.thumbnail) {
        previewImg.src = item.thumbnail;
        previewWrap.classList.remove('hidden');
    } else {
        previewWrap.classList.add('hidden');
        previewImg.src = '';
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderMediaTable(items) {
    if (!items.length) {
        tbodyEl.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 24px;">
                    Belum ada media. Silakan tambahkan media baru di sebelah kiri.
                </td>
            </tr>
        `;
        return;
    }

    tbodyEl.innerHTML = items
        .map((item) => {
            const detail =
                item.type === 'Anime' || item.type === 'Drama'
                    ? `${escapeHtml(item.episodes ?? '-')} eps`
                    : item.type === 'Manga'
                        ? `${escapeHtml(item.chapters ?? '-')} ch`
                        : 'Film';
            const thumb = item.thumbnail
                ? `<img class="table-thumb" src="${escapeHtml(item.thumbnail)}" alt="${escapeHtml(item.title)}">`
                : `<span style="color: var(--text-muted); font-size: 0.8rem;">-</span>`;

            return `
                <tr>
                    <td>${thumb}</td>
                    <td><strong>${escapeHtml(item.title)}</strong></td>
                    <td>${escapeHtml(item.type)}</td>
                    <td>${escapeHtml(item.genre)}</td>
                    <td>${detail}</td>
                    <td>
                        <div class="table-actions">
                            <button type="button" class="btn btn-secondary btn-sm" data-action="edit" data-id="${item.id}">Edit</button>
                            <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${item.id}">Hapus</button>
                        </div>
                    </td>
                </tr>
            `;
        })
        .join('');
}

async function loadStudioMedia() {
    studioLoadingEl.classList.remove('hidden');
    try {
        const result = await apiFetch('/media');
        mediaItems = Array.isArray(result?.data) ? result.data : [];
        renderMediaTable(mediaItems);
    } catch (error) {
        showStudioAlert(`Gagal memuat daftar media: ${error.message}`, 'error');
    } finally {
        studioLoadingEl.classList.add('hidden');
    }
}

async function deleteMedia(id, btnEl) {
    const confirmed = confirm('Yakin ingin menghapus media ini? Tindakan ini tidak bisa dibatalkan.');
    if (!confirmed) return;

    hideStudioAlert();
    btnEl.disabled = true;
    btnEl.textContent = 'Menghapus...';

    try {
        await apiFetch(`/media/${id}`, { method: 'DELETE' });
        showStudioAlert('Media berhasil dihapus.', 'success');
        if (editingIdInput.value === String(id)) {
            resetFormMode();
        }
        await loadStudioMedia();
    } catch (error) {
        if (error.status === 403) {
            showStudioAlert('Akses ditolak (403): Anda tidak memiliki izin Creator untuk menghapus media.', 'error');
        } else if (error.status === 404) {
            showStudioAlert('Media tidak ditemukan atau sudah terhapus.', 'error');
            await loadStudioMedia();
        } else {
            showStudioAlert(`Gagal menghapus media: ${error.message}`, 'error');
        }
    } finally {
        btnEl.disabled = false;
        btnEl.textContent = 'Hapus';
    }
}

if (isAllowed) {
    renderNavigation();
    syncTypeFields();
    loadStudioMedia();

    typeSelect.addEventListener('change', syncTypeFields);
    cancelEditBtn.addEventListener('click', resetFormMode);
    refreshBtn.addEventListener('click', loadStudioMedia);

    thumbnailInput.addEventListener('change', () => {
        const file = thumbnailInput.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            previewImg.src = e.target?.result || '';
            previewWrap.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    });

    tbodyEl.addEventListener('click', (event) => {
        const btn = event.target.closest('button[data-action]');
        if (!btn) return;
        const id = Number(btn.dataset.id);
        const action = btn.dataset.action;

        if (action === 'edit') {
            const found = mediaItems.find((m) => m.id === id);
            if (found) startEditMode(found);
        } else if (action === 'delete') {
            deleteMedia(id, btn);
        }
    });

    mediaForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        hideStudioAlert();
        clearFieldErrors(mediaForm);

        const editingId = editingIdInput.value.trim();
        const isEditing = Boolean(editingId);

        submitBtn.disabled = true;
        submitBtn.textContent = isEditing ? 'Memperbarui...' : 'Menyimpan...';

        try {
            const formData = new FormData(mediaForm);
            if (isEditing) {
                formData.append('_method', 'PATCH');
            }

            const endpoint = isEditing ? `/media/${editingId}` : '/media';
            await apiFetch(endpoint, {
                method: 'POST',
                body: formData,
            });

            showStudioAlert(
                isEditing ? 'Media berhasil diperbarui.' : 'Media baru berhasil ditambahkan.',
                'success'
            );
            resetFormMode();
            await loadStudioMedia();
        } catch (error) {
            if (error.status === 422 && error.body?.errors) {
                showFieldErrors(mediaForm, error.body.errors);
                showStudioAlert('Validasi gagal. Periksa kembali field yang ditandai.', 'error');
            } else if (error.status === 403) {
                showStudioAlert('Akses ditolak (403): Hanya Creator yang dapat mengelola media.', 'error');
            } else {
                showStudioAlert(`Gagal menyimpan media: ${error.message}`, 'error');
            }
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = isEditing ? 'Perbarui Media' : 'Simpan Media';
        }
    });
}

