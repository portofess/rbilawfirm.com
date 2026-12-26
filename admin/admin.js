(function () {
  const AUTH_KEY = 'rbi_cms_auth_v1';
  const SESSION_KEY = 'rbi_cms_session_active';
  const OVERRIDES_KEY = 'rbi_cms_overrides_v1';
  const THEME_KEY = 'rbi_theme_mode';

  const loginView = document.getElementById('login-view');
  const studioView = document.getElementById('studio-view');
  const loginForm = document.getElementById('admin-login-form');
  const loginError = document.getElementById('login-error');

  const previewFrame = document.getElementById('cms-preview-frame');
  const sidebar = document.getElementById('editor-sidebar');
  const sidebarBadge = document.getElementById('sidebar-badge');
  const sidebarTitle = document.getElementById('sidebar-title');
  const sidebarCloseBtn = document.getElementById('sidebar-close-btn');
  const sidebarToast = document.getElementById('sidebar-toast');

  const panelText = document.getElementById('panel-text');
  const panelImage = document.getElementById('panel-image');
  const panelSettings = document.getElementById('panel-settings');

  const editTextInput = document.getElementById('edit-text-input');
  const editHrefGroup = document.getElementById('edit-href-group');
  const editHrefInput = document.getElementById('edit-href-input');
  const saveTextBtn = document.getElementById('save-text-btn');
  const resetTextBtn = document.getElementById('reset-text-btn');

  const editImagePreview = document.getElementById('edit-image-preview');
  const editImageUpload = document.getElementById('edit-image-upload');
  const editImageUrl = document.getElementById('edit-image-url');
  const editImageAlt = document.getElementById('edit-image-alt');
  const saveImageBtn = document.getElementById('save-image-btn');
  const deleteImageBtn = document.getElementById('delete-image-btn');
  const resetImageBtn = document.getElementById('reset-image-btn');

  const adminThemeBtn = document.getElementById('admin-theme-btn');
  const adminThemeLabel = document.getElementById('admin-theme-label');
  const adminViewportBtn = document.getElementById('admin-viewport-btn');
  const adminViewportLabel = document.getElementById('admin-viewport-label');
  const adminSettingsBtn = document.getElementById('admin-settings-btn');
  const adminLogoutBtn = document.getElementById('admin-logout-btn');

  const changeAuthForm = document.getElementById('change-auth-form');
  const exportCmsBtn = document.getElementById('export-cms-btn');
  const importCmsFile = document.getElementById('import-cms-file');
  const resetAllCmsBtn = document.getElementById('reset-all-cms-btn');

  let currentPage = 'index.html';
  let currentSelection = null;
  let currentTheme = localStorage.getItem(THEME_KEY) === 'blue' ? 'blue' : 'light';
  let isMobileViewport = false;
  let pendingImageDataUrl = null;

  function getAuthCreds() {
    try {
      const saved = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
      if (saved && saved.username && saved.password) return saved;
    } catch (_) {}
    return { username: 'admin', password: 'admin123' };
  }

  function saveAuthCreds(username, password) {
    localStorage.setItem(AUTH_KEY, JSON.stringify({ username, password }));
  }

  function showToast(msg, isError) {
    if (!sidebarToast) return;
    sidebarToast.textContent = msg;
    sidebarToast.classList.remove('hidden', 'bg-emerald-50', 'border-emerald-200', 'text-emerald-800', 'bg-red-50', 'border-red-200', 'text-red-700');
    if (isError) {
      sidebarToast.classList.add('bg-red-50', 'border-red-200', 'text-red-700');
    } else {
      sidebarToast.classList.add('bg-emerald-50', 'border-emerald-200', 'text-emerald-800');
    }
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => sidebarToast.classList.add('hidden'), 3200);
  }

  function postToPreview(msg) {
    if (!previewFrame || !previewFrame.contentWindow) return;
    previewFrame.contentWindow.postMessage(Object.assign({ source: 'rbi-admin' }, msg), '*');
  }

  function openSidebar(mode) {
    panelText.classList.add('hidden');
    panelImage.classList.add('hidden');
    panelSettings.classList.add('hidden');

    if (mode === 'text') panelText.classList.remove('hidden');
    if (mode === 'image') panelImage.classList.remove('hidden');
    if (mode === 'settings') panelSettings.classList.remove('hidden');

    sidebar.classList.remove('w-0', 'opacity-0', 'pointer-events-none');
    sidebar.classList.add('w-full', 'sm:w-[370px]', 'lg:w-[400px]', 'opacity-100');
  }

  function closeSidebar() {
    sidebar.classList.remove('w-full', 'sm:w-[370px]', 'lg:w-[400px]', 'opacity-100');
    sidebar.classList.add('w-0', 'opacity-0', 'pointer-events-none');
    currentSelection = null;
    pendingImageDataUrl = null;
    postToPreview({ type: 'clear-selection' });
  }

  function loadPageInPreview(page) {
    currentPage = page;
    closeSidebar();
    document.querySelectorAll('.admin-tab').forEach((btn) => {
      const active = btn.getAttribute('data-page') === page;
      btn.classList.toggle('bg-white', active);
      btn.classList.toggle('text-[#08204A]', active);
      btn.classList.toggle('font-semibold', active);
      btn.classList.toggle('bg-white/10', !active);
      btn.classList.toggle('text-blue-100', !active);
    });
    const sep = page.includes('?') ? '&' : '?';
    previewFrame.src = `../${page}${sep}cms_edit=1`;
  }

  function syncThemeLabel() {
    adminThemeLabel.textContent = currentTheme === 'blue' ? 'Tema: Biru' : 'Tema: Putih';
  }

  function enterStudio() {
    loginView.classList.add('hidden');
    studioView.classList.remove('hidden');
    syncThemeLabel();
    loadPageInPreview('index.html');
  }

  // Check existing session
  if (sessionStorage.getItem(SESSION_KEY) === '1') {
    enterStudio();
  }

  // Login Handler
  loginForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const u = document.getElementById('login-username').value.trim();
    const p = document.getElementById('login-password').value;
    const creds = getAuthCreds();
    if (u === creds.username && p === creds.password) {
      loginError.classList.add('hidden');
      sessionStorage.setItem(SESSION_KEY, '1');
      enterStudio();
    } else {
      loginError.textContent = 'Username atau password salah. Silakan periksa kembali.';
      loginError.classList.remove('hidden');
    }
  });

  // Logout
  adminLogoutBtn?.addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_KEY);
    closeSidebar();
    studioView.classList.add('hidden');
    loginView.classList.remove('hidden');
    document.getElementById('login-password').value = '';
  });

  // Page Tab Switcher
  document.querySelectorAll('.admin-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      loadPageInPreview(btn.getAttribute('data-page'));
    });
  });

  // Theme Toggle in Admin Top Bar
  adminThemeBtn?.addEventListener('click', () => {
    currentTheme = currentTheme === 'blue' ? 'light' : 'blue';
    localStorage.setItem(THEME_KEY, currentTheme);
    syncThemeLabel();
    postToPreview({ type: 'set-theme', theme: currentTheme });
  });

  // Viewport Preview Toggle (Desktop <-> Mobile 390px)
  adminViewportBtn?.addEventListener('click', () => {
    isMobileViewport = !isMobileViewport;
    if (isMobileViewport) {
      previewFrame.classList.remove('w-full');
      previewFrame.classList.add('w-[390px]', 'my-4', 'rounded-[28px]', 'border', 'border-[#B8D0F5]');
      adminViewportLabel.textContent = 'Mobile (390px)';
    } else {
      previewFrame.classList.remove('w-[390px]', 'my-4', 'rounded-[28px]', 'border', 'border-[#B8D0F5]');
      previewFrame.classList.add('w-full');
      adminViewportLabel.textContent = 'Desktop';
    }
  });

  // Open Admin Settings
  adminSettingsBtn?.addEventListener('click', () => {
    const creds = getAuthCreds();
    sidebarBadge.textContent = 'Pengaturan Admin';
    sidebarTitle.textContent = 'Akun & Cadangan Data';
    document.getElementById('set-username').value = creds.username;
    document.getElementById('set-old-pass').value = '';
    document.getElementById('set-new-pass').value = '';
    document.getElementById('set-confirm-pass').value = '';
    openSidebar('settings');
  });

  sidebarCloseBtn?.addEventListener('click', closeSidebar);

  // Listen to element clicks from inside live preview iframe
  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || msg.source !== 'rbi-preview') return;

    if (msg.type === 'theme-changed') {
      currentTheme = msg.theme;
      syncThemeLabel();
      return;
    }

    if (msg.type === 'select-element') {
      currentSelection = msg.payload;
      pendingImageDataUrl = null;

      if (currentSelection.kind === 'text') {
        sidebarBadge.textContent = `Edit Teks (${currentSelection.tagName})`;
        sidebarTitle.textContent = 'Ubah Konten Tulisan';
        editTextInput.value = currentSelection.text || '';
        if (currentSelection.href !== null) {
          editHrefGroup.classList.remove('hidden');
          editHrefInput.value = currentSelection.href || '';
        } else {
          editHrefGroup.classList.add('hidden');
        }
        openSidebar('text');
      } else if (currentSelection.kind === 'image') {
        sidebarBadge.textContent = 'Edit Gambar';
        sidebarTitle.textContent = 'Ganti atau Hapus Gambar';
        const previewSrc = currentSelection.src.startsWith('data:') || currentSelection.src.startsWith('http')
          ? currentSelection.src
          : `../${currentSelection.src}`;
        editImagePreview.src = previewSrc;
        editImageUrl.value = currentSelection.src.startsWith('data:') ? '' : currentSelection.src;
        editImageAlt.value = currentSelection.alt || '';
        editImageUpload.value = '';
        openSidebar('image');
      }
    }
  });

  // Live Text Typing Preview
  editTextInput?.addEventListener('input', () => {
    if (!currentSelection || currentSelection.kind !== 'text') return;
    postToPreview({
      type: 'update-element',
      payload: {
        pageKey: currentSelection.pageKey,
        id: currentSelection.id,
        data: { text: editTextInput.value }
      }
    });
  });

  // Save Text Button
  saveTextBtn?.addEventListener('click', () => {
    if (!currentSelection) return;
    const data = { text: editTextInput.value };
    if (!editHrefGroup.classList.contains('hidden')) {
      data.href = editHrefInput.value.trim();
    }
    postToPreview({
      type: 'update-element',
      payload: { pageKey: currentSelection.pageKey, id: currentSelection.id, data }
    });
    showToast('Perubahan teks berhasil disimpan!');
  });

  resetTextBtn?.addEventListener('click', () => {
    if (!currentSelection) return;
    postToPreview({
      type: 'reset-element',
      payload: { pageKey: currentSelection.pageKey, id: currentSelection.id }
    });
    showToast('Teks dikembalikan ke bawaan.');
    setTimeout(closeSidebar, 600);
  });

  // Compress & Upload New Image
  editImageUpload?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1280;
        let w = img.width;
        let h = img.height;
        if (w > maxW) {
          h = Math.round((h * maxW) / w);
          w = maxW;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.84);
        pendingImageDataUrl = compressed;
        editImagePreview.src = compressed;
        showToast('Gambar siap diterapkan. Klik "Terapkan Gambar".');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  saveImageBtn?.addEventListener('click', () => {
    if (!currentSelection) return;
    const newSrc = pendingImageDataUrl || editImageUrl.value.trim() || currentSelection.src;
    const newAlt = editImageAlt.value.trim();
    postToPreview({
      type: 'update-element',
      payload: {
        pageKey: currentSelection.pageKey,
        id: currentSelection.id,
        data: { src: newSrc, alt: newAlt, hidden: false }
      }
    });
    showToast('Gambar berhasil diperbarui!');
  });

  deleteImageBtn?.addEventListener('click', () => {
    if (!currentSelection) return;
    postToPreview({
      type: 'update-element',
      payload: {
        pageKey: currentSelection.pageKey,
        id: currentSelection.id,
        data: { hidden: true }
      }
    });
    showToast('Gambar telah dihapus dari tampilan.');
  });

  resetImageBtn?.addEventListener('click', () => {
    if (!currentSelection) return;
    postToPreview({
      type: 'reset-element',
      payload: { pageKey: currentSelection.pageKey, id: currentSelection.id }
    });
    showToast('Gambar dikembalikan ke bawaan.');
    setTimeout(closeSidebar, 600);
  });

  // Change Admin Username & Password
  changeAuthForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const creds = getAuthCreds();
    const newU = document.getElementById('set-username').value.trim();
    const oldP = document.getElementById('set-old-pass').value;
    const newP = document.getElementById('set-new-pass').value;
    const confP = document.getElementById('set-confirm-pass').value;

    if (oldP !== creds.password) {
      showToast('Password saat ini tidak sesuai.', true);
      return;
    }
    if (newP !== confP) {
      showToast('Konfirmasi password baru tidak cocok.', true);
      return;
    }
    if (!newU) {
      showToast('Username tidak boleh kosong.', true);
      return;
    }
    saveAuthCreds(newU, newP);
    document.getElementById('set-old-pass').value = '';
    document.getElementById('set-new-pass').value = '';
    document.getElementById('set-confirm-pass').value = '';
    showToast(`Berhasil! Username "${newU}" & password baru telah disimpan.`);
  });

  // Export JSON Backup
  exportCmsBtn?.addEventListener('click', () => {
    const data = localStorage.getItem(OVERRIDES_KEY) || '{}';
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rbi-law-firm-cms-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup perubahan berhasil diunduh.');
  });

  // Import JSON Backup
  importCmsFile?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        localStorage.setItem(OVERRIDES_KEY, JSON.stringify(parsed));
        postToPreview({ type: 'reload-overrides' });
        showToast('Backup perubahan berhasil diterapkan!');
      } catch (_) {
        showToast('Format file JSON tidak valid.', true);
      }
    };
    reader.readAsText(file);
  });

  // Reset All CMS Edits
  resetAllCmsBtn?.addEventListener('click', () => {
    if (!confirm('Reset seluruh perubahan teks dan gambar kembali ke tampilan awal?')) return;
    localStorage.removeItem(OVERRIDES_KEY);
    postToPreview({ type: 'reload-overrides' });
    showToast('Semua konten dikembalikan ke bawaan.');
  });
})();
