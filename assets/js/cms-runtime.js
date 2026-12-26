(function () {
  const STORAGE_KEY = 'rbi_cms_overrides_v1';
  const THEME_KEY = 'rbi_theme_mode';

  // Apply persisted theme immediately to avoid flash
  function applyTheme(theme) {
    const mode = theme === 'blue' ? 'blue' : 'light';
    if (mode === 'blue') {
      document.documentElement.setAttribute('data-theme', 'blue');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem(THEME_KEY, mode);
    } catch (_) {}
    updateThemeButtons(mode);
  }

  function getSavedTheme() {
    try {
      return localStorage.getItem(THEME_KEY) === 'blue' ? 'blue' : 'light';
    } catch (_) {
      return 'light';
    }
  }

  function updateThemeButtons(mode) {
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      const label = btn.querySelector('[data-theme-label]');
      const dot = btn.querySelector('[data-theme-dot]');
      if (mode === 'blue') {
        btn.setAttribute('aria-pressed', 'true');
        btn.setAttribute('title', 'Ganti ke Tema Putih');
        if (label) label.textContent = 'Tema Putih';
        if (dot) {
          dot.style.backgroundColor = '#FFFFFF';
          dot.style.borderColor = '#93C5FD';
        }
      } else {
        btn.setAttribute('aria-pressed', 'false');
        btn.setAttribute('title', 'Ganti ke Tema Biru');
        if (label) label.textContent = 'Tema Biru';
        if (dot) {
          dot.style.backgroundColor = '#0F4799';
          dot.style.borderColor = '#93C5FD';
        }
      }
    });
  }

  // Apply theme right away before DOM paint
  applyTheme(getSavedTheme());

  function getPageKey() {
    const path = window.location.pathname.split('/').pop() || 'index.html';
    const base = path === '' ? 'index.html' : path;
    if (base === 'artikel-detail.html') {
      const slug = new URLSearchParams(window.location.search).get('slug') || 'default';
      return `${base}#${slug}`;
    }
    return base;
  }

  function loadAllOverrides() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
    } catch (_) {
      return {};
    }
  }

  function saveAllOverrides(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.warn('Gagal menyimpan perubahan CMS (kemungkinan kapasitas penyimpanan browser penuh):', err);
    }
  }

  function isEditableTextNode(el) {
    if (!el || el.closest('script, style, noscript, svg, [data-no-cms]')) return false;
    const tag = el.tagName;
    if (['H1', 'H2', 'H3', 'H4', 'P', 'FIGCAPTION', 'BLOCKQUOTE', 'LABEL', 'BUTTON', 'A', 'LI'].includes(tag)) {
      // Skip wrapper links/buttons that contain block children or images only
      if ((tag === 'A' || tag === 'BUTTON') && el.querySelector('img, h1, h2, h3, p, div')) {
        return false;
      }
      if (tag === 'LI' && el.querySelector('a, p, h3')) {
        return false;
      }
      const txt = (el.textContent || '').trim();
      return txt.length > 0;
    }
    if (tag === 'SPAN') {
      if (el.children.length > 0) return false;
      if (el.closest('button, a, p, h1, h2, h3, li')) return false;
      const txt = (el.textContent || '').trim();
      return txt.length > 1;
    }
    return false;
  }

  function tagEditableElements() {
    const pageKey = getPageKey();
    const candidates = document.querySelectorAll(
      'header img, main img, footer img, main h1, main h2, main h3, main h4, main p, main span, main li, main a, main button, main figcaption, main blockquote, main label, footer p, footer a, header nav a'
    );

    let textIdx = 0;
    let imgIdx = 0;

    candidates.forEach((el) => {
      if (el.closest('[data-no-cms]')) return;

      if (el.tagName === 'IMG') {
        imgIdx += 1;
        const id = el.getAttribute('data-cms-id') || `${pageKey}::img-${imgIdx}`;
        el.setAttribute('data-cms-id', id);
        el.setAttribute('data-cms-editable', 'image');
        if (!el.hasAttribute('data-cms-orig-src')) {
          el.setAttribute('data-cms-orig-src', el.getAttribute('src') || '');
          el.setAttribute('data-cms-orig-alt', el.getAttribute('alt') || '');
        }
        return;
      }

      if (isEditableTextNode(el)) {
        textIdx += 1;
        const id = el.getAttribute('data-cms-id') || `${pageKey}::txt-${textIdx}`;
        el.setAttribute('data-cms-id', id);
        el.setAttribute('data-cms-editable', 'text');
        if (!el.hasAttribute('data-cms-orig-html')) {
          el.setAttribute('data-cms-orig-html', el.innerHTML);
          if (el.tagName === 'A') {
            el.setAttribute('data-cms-orig-href', el.getAttribute('href') || '');
          }
        }
      }
    });
  }

  function applyOverridesToDOM() {
    const all = loadAllOverrides();
    const pageKey = getPageKey();
    const pageOverrides = all[pageKey] || {};
    const globalOverrides = all['__global__'] || {};

    document.querySelectorAll('[data-cms-editable]').forEach((el) => {
      const id = el.getAttribute('data-cms-id');
      const override = pageOverrides[id] || globalOverrides[id];
      const type = el.getAttribute('data-cms-editable');

      if (!override) {
        if (type === 'image') {
          if (el.hasAttribute('data-cms-orig-src')) {
            el.setAttribute('src', el.getAttribute('data-cms-orig-src'));
            el.setAttribute('alt', el.getAttribute('data-cms-orig-alt') || '');
            el.style.display = '';
          }
        } else if (type === 'text') {
          if (el.hasAttribute('data-cms-orig-html')) {
            el.innerHTML = el.getAttribute('data-cms-orig-html');
            if (el.tagName === 'A' && el.hasAttribute('data-cms-orig-href')) {
              el.setAttribute('href', el.getAttribute('data-cms-orig-href'));
            }
          }
        }
        return;
      }

      if (type === 'image') {
        if (override.hidden) {
          el.style.display = 'none';
        } else {
          el.style.display = '';
          if (override.src) el.setAttribute('src', override.src);
          if (typeof override.alt === 'string') el.setAttribute('alt', override.alt);
        }
      } else if (type === 'text') {
        if (typeof override.text === 'string') {
          el.textContent = override.text;
        }
        if (el.tagName === 'A' && typeof override.href === 'string') {
          el.setAttribute('href', override.href);
        }
      }
    });
  }

  // Expose helper so main.js can re-sync after dynamic rendering (articles)
  window.RBI_CMS = {
    applyTheme,
    getSavedTheme,
    sync: function () {
      tagEditableElements();
      applyOverridesToDOM();
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    // Wire theme toggle buttons
    updateThemeButtons(getSavedTheme());
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'blue' ? 'light' : 'blue';
        applyTheme(next);
        if (window.self !== window.top) {
          window.parent.postMessage({ source: 'rbi-preview', type: 'theme-changed', theme: next }, '*');
        }
      });
    });

    // Initial CMS tag & apply (runs slightly after main.js dynamic renders as well)
    window.RBI_CMS.sync();
    setTimeout(() => window.RBI_CMS.sync(), 80);

    // Activate Visual Editor Mode when opened inside /admin iframe
    const params = new URLSearchParams(window.location.search);
    const inEditor = params.get('cms_edit') === '1' && window.self !== window.top;

    if (inEditor) {
      document.body.classList.add('cms-edit-active');
      let selectedEl = null;

      document.addEventListener(
        'click',
        (e) => {
          const target = e.target.closest('[data-cms-editable]');
          if (!target) return;
          e.preventDefault();
          e.stopPropagation();

          if (selectedEl) selectedEl.classList.remove('cms-selected');
          selectedEl = target;
          selectedEl.classList.add('cms-selected');

          const type = target.getAttribute('data-cms-editable');
          const id = target.getAttribute('data-cms-id');
          const pageKey = getPageKey();

          window.parent.postMessage(
            {
              source: 'rbi-preview',
              type: 'select-element',
              payload: {
                pageKey,
                id,
                kind: type,
                tagName: target.tagName,
                text: type === 'text' ? (target.textContent || '').trim() : '',
                href: target.tagName === 'A' ? target.getAttribute('href') || '' : null,
                src: type === 'image' ? target.getAttribute('src') || '' : '',
                alt: type === 'image' ? target.getAttribute('alt') || '' : '',
                hidden: target.style.display === 'none'
              }
            },
            '*'
          );
        },
        true
      );

      // Listen for live commands from /admin right sidebar
      window.addEventListener('message', (event) => {
        const msg = event.data;
        if (!msg || msg.source !== 'rbi-admin') return;

        if (msg.type === 'set-theme') {
          applyTheme(msg.theme);
          return;
        }

        if (msg.type === 'clear-selection') {
          if (selectedEl) selectedEl.classList.remove('cms-selected');
          selectedEl = null;
          return;
        }

        if (msg.type === 'update-element') {
          const { pageKey, id, data } = msg.payload || {};
          const all = loadAllOverrides();
          if (!all[pageKey]) all[pageKey] = {};
          all[pageKey][id] = Object.assign({}, all[pageKey][id] || {}, data);
          saveAllOverrides(all);
          applyOverridesToDOM();
          return;
        }

        if (msg.type === 'reset-element') {
          const { pageKey, id } = msg.payload || {};
          const all = loadAllOverrides();
          if (all[pageKey] && all[pageKey][id]) {
            delete all[pageKey][id];
            saveAllOverrides(all);
          }
          applyOverridesToDOM();
          return;
        }

        if (msg.type === 'reload-overrides') {
          applyOverridesToDOM();
        }
      });

      window.parent.postMessage(
        { source: 'rbi-preview', type: 'preview-ready', pageKey: getPageKey(), theme: getSavedTheme() },
        '*'
      );
    }
  });
})();
