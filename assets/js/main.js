document.addEventListener('DOMContentLoaded', () => {
  // 1. Dynamic footer year
  const yearEl = document.getElementById('current-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // 2. Accessible Mobile Drawer
  const menuBtn = document.getElementById('mobile-menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  const backdrop = document.getElementById('mobile-drawer-backdrop');
  const panel = document.getElementById('mobile-drawer-panel');
  const closeBtn = document.getElementById('mobile-drawer-close');

  const openDrawer = () => {
    if (!drawer) return;
    drawer.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    menuBtn?.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => {
      backdrop?.classList.remove('opacity-0');
      panel?.classList.remove('translate-x-full');
    });
  };

  const closeDrawer = () => {
    if (!drawer || drawer.classList.contains('hidden')) return;
    backdrop?.classList.add('opacity-0');
    panel?.classList.add('translate-x-full');
    menuBtn?.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    setTimeout(() => drawer.classList.add('hidden'), 280);
  };

  menuBtn?.addEventListener('click', openDrawer);
  closeBtn?.addEventListener('click', closeDrawer);
  backdrop?.addEventListener('click', closeDrawer);
  document.querySelectorAll('[data-drawer-link]').forEach((link) => {
    link.addEventListener('click', closeDrawer);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDrawer();
  });

  // 3. Subtle Scroll Reveal
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealNodes = document.querySelectorAll('[data-reveal]');
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );
    revealNodes.forEach((el) => observer.observe(el));
  } else {
    revealNodes.forEach((el) => el.classList.add('is-visible'));
  }

  // 4. Hairline Accordion Controller (FAQ)
  document.querySelectorAll('[data-accordion-trigger]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const isExpanded = btn.getAttribute('aria-expanded') === 'true';
      const group = btn.closest('[data-accordion-group]');
      if (group) {
        group.querySelectorAll('[data-accordion-trigger]').forEach((other) => {
          other.setAttribute('aria-expanded', 'false');
          other.nextElementSibling?.classList.add('hidden');
          const icon = other.querySelector('[data-accordion-icon]');
          if (icon) icon.style.transform = 'rotate(0deg)';
        });
      }
      if (!isExpanded) {
        btn.setAttribute('aria-expanded', 'true');
        btn.nextElementSibling?.classList.remove('hidden');
        const icon = btn.querySelector('[data-accordion-icon]');
        if (icon) icon.style.transform = 'rotate(180deg)';
      }
    });
  });

  // 4b. Expandable Numbered Service Accordion (Center-Arch Beranda)
  document.querySelectorAll('[data-service-card-trigger]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const card = trigger.closest('[data-service-card]');
      const group = trigger.closest('[data-service-accordion]');
      if (!card || !group) return;

      const isOpen = card.classList.contains('is-open');
      group.querySelectorAll('[data-service-card]').forEach((item) => {
        item.classList.remove('is-open');
        item.querySelector('[data-service-card-trigger]')?.setAttribute('aria-expanded', 'false');
        item.querySelector('[data-service-panel]')?.classList.add('hidden');
      });

      if (!isOpen) {
        card.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
        card.querySelector('[data-service-panel]')?.classList.remove('hidden');
      }
    });
  });

  // 5. Render Home Latest Articles Preview (index.html)
  const homeArticlesGrid = document.getElementById('home-articles-grid');
  if (homeArticlesGrid && Array.isArray(window.RBI_ARTICLES)) {
    const preview = window.RBI_ARTICLES.slice(0, 3);
    homeArticlesGrid.innerHTML = preview
      .map(
        (item) => `
        <article class="surface-white-card group rounded-[24px] bg-white border border-[var(--border-hairline)] overflow-hidden shadow-[var(--shadow-subtle)] hover:-translate-y-1 hover:shadow-[var(--shadow-float)] transition-all duration-300 flex flex-col justify-between">
          <div>
            <a href="artikel-detail.html?slug=${encodeURIComponent(item.slug)}" class="block aspect-[16/10] overflow-hidden bg-[#F5F9FF]">
              <img src="${item.image}" alt="${item.title}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy" />
            </a>
            <div class="p-6 sm:p-7">
              <div class="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] card-ink-accent text-[#0F4799] mb-3">
                <span>${item.category}</span>
                <span class="text-[#7687A0] font-normal normal-case tracking-normal">${item.date}</span>
              </div>
              <h3 class="font-serif-editorial text-xl leading-[1.28] text-[#0E172A] mb-2.5">
                <a href="artikel-detail.html?slug=${encodeURIComponent(item.slug)}" class="hover:text-[#0F4799] transition-colors">
                  ${item.title}
                </a>
              </h3>
              <p class="text-sm leading-[1.68] text-[#475569]">${item.excerpt}</p>
            </div>
          </div>
          <div class="px-6 sm:px-7 pb-6">
            <a href="artikel-detail.html?slug=${encodeURIComponent(item.slug)}" class="inline-flex items-center gap-1.5 text-xs font-semibold card-ink-accent text-[#0F4799] hover:underline underline-offset-4">
              <span>Baca Artikel</span>
              <span aria-hidden="true">&rarr;</span>
            </a>
          </div>
        </article>`
      )
      .join('');
    window.RBI_CMS?.sync();
  }

  // 6. Articles Listing & Category Filter (artikel.html)
  const articlesGrid = document.getElementById('articles-grid');
  const filterBtns = document.querySelectorAll('[data-category-filter]');
  if (articlesGrid && Array.isArray(window.RBI_ARTICLES)) {
    const renderArticles = (category) => {
      const items =
        category === 'Semua'
          ? window.RBI_ARTICLES
          : window.RBI_ARTICLES.filter((a) => a.category === category);

      if (!items.length) {
        articlesGrid.innerHTML = `<div class="col-span-full rounded-2xl bg-[var(--bg-soft)] p-8 text-center text-sm text-[var(--ink-secondary)]">Belum ada artikel pada kategori ini.</div>`;
        return;
      }

      articlesGrid.innerHTML = items
        .map(
          (item) => `
          <article class="surface-white-card group rounded-[24px] bg-white border border-[var(--border-hairline)] overflow-hidden shadow-[var(--shadow-subtle)] hover:-translate-y-1 hover:shadow-[var(--shadow-float)] transition-all duration-300 flex flex-col justify-between">
            <div>
              <a href="artikel-detail.html?slug=${encodeURIComponent(item.slug)}" class="block aspect-[16/10] overflow-hidden bg-[#F5F9FF]">
                <img src="${item.image}" alt="${item.title}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy" />
              </a>
              <div class="p-6 sm:p-7">
                <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] card-ink-accent text-[#0F4799] mb-3">
                  <span>${item.category}</span>
                  <span class="text-[#7687A0] font-normal normal-case tracking-normal">${item.date} &middot; ${item.readTime}</span>
                </div>
                <h2 class="font-serif-editorial text-[22px] leading-[1.26] text-[#0E172A] mb-2.5">
                  <a href="artikel-detail.html?slug=${encodeURIComponent(item.slug)}" class="hover:text-[#0F4799] transition-colors">
                    ${item.title}
                  </a>
                </h2>
                <p class="text-sm leading-[1.68] text-[#475569]">${item.excerpt}</p>
              </div>
            </div>
            <div class="px-6 sm:px-7 pb-6 pt-2">
              <a href="artikel-detail.html?slug=${encodeURIComponent(item.slug)}" class="inline-flex items-center gap-1.5 text-xs font-semibold card-ink-accent text-[#0F4799] hover:underline underline-offset-4">
                <span>Baca Selengkapnya</span>
                <span aria-hidden="true">&rarr;</span>
              </a>
            </div>
          </article>`
        )
        .join('');
      window.RBI_CMS?.sync();
    };

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const selected = btn.getAttribute('data-category-filter') || 'Semua';
        filterBtns.forEach((b) => {
          b.classList.remove('bg-[var(--surface-authority)]', 'text-white', 'border-[var(--surface-authority)]');
          b.classList.add('bg-white', 'text-[#475569]', 'border-[var(--border-hairline)]');
        });
        btn.classList.remove('bg-white', 'text-[#475569]', 'border-[var(--border-hairline)]');
        btn.classList.add('bg-[var(--surface-authority)]', 'text-white', 'border-[var(--surface-authority)]');
        renderArticles(selected);
      });
    });

    renderArticles('Semua');
  }

  // 7. Article Detail Page Renderer (artikel-detail.html)
  const detailContainer = document.getElementById('article-detail-container');
  const relatedGrid = document.getElementById('related-articles-grid');
  if (detailContainer && Array.isArray(window.RBI_ARTICLES)) {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get('slug');
    const article =
      window.RBI_ARTICLES.find((a) => a.slug === slug) || window.RBI_ARTICLES[0];

    document.title = `${article.title} — RBI LAW FIRM`;

    detailContainer.innerHTML = `
      <div class="mb-6 flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
        <a href="index.html" class="hover:text-[var(--ink-primary)]">Beranda</a>
        <span>/</span>
        <a href="artikel.html" class="hover:text-[var(--ink-primary)]">Artikel</a>
        <span>/</span>
        <span class="text-[var(--surface-vibrant)] font-medium">${article.category}</span>
      </div>

      <div class="flex flex-wrap items-center gap-3 mb-4">
        <span class="pill-adaptive inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-soft)] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--surface-authority)]">
          ${article.category}
        </span>
        <span class="text-xs text-[var(--ink-muted)]">${article.date} &middot; ${article.readTime}</span>
      </div>

      <h1 class="font-serif-editorial text-[clamp(2rem,4vw,3.125rem)] leading-[1.12] tracking-[-0.02em] text-[var(--ink-primary)] mb-6 [text-wrap:balance]">
        ${article.title}
      </h1>

      <p class="text-base sm:text-lg leading-[1.68] text-[var(--ink-secondary)] mb-8 max-w-3xl">
        ${article.excerpt}
      </p>

      <div class="rounded-[24px] lg:rounded-[30px] overflow-hidden bg-[var(--bg-warm)] aspect-[16/9] mb-10 border border-[var(--border-hairline)]">
        <img src="${article.image}" alt="${article.title}" class="w-full h-full object-cover" />
      </div>

      <div class="article-prose max-w-[68ch] mx-auto">
        ${article.content}
      </div>

      <div class="max-w-[68ch] mx-auto mt-12 pt-8 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3.5">
          <img src="assets/images/rubadi-portrait-navy.jpg" alt="Rubadi, S.H." class="w-12 h-12 rounded-full object-cover object-top border border-[var(--border-hairline)]" />
          <div>
            <p class="text-sm font-semibold text-[var(--ink-primary)]">Rubadi, S.H.</p>
            <p class="text-xs text-[var(--ink-muted)]">Managing Partner &mdash; RBI LAW FIRM</p>
          </div>
        </div>
        <a href="kontak.html" class="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--surface-authority)] hover:bg-[var(--surface-authority-hover)] text-white text-xs sm:text-sm font-medium px-5 py-3 min-h-[44px] transition-colors">
          <span>Konsultasikan Persoalan Anda</span>
          <span aria-hidden="true">&rarr;</span>
        </a>
      </div>
    `;

    if (relatedGrid) {
      const related = window.RBI_ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 3);
      relatedGrid.innerHTML = related
        .map(
          (item) => `
          <article class="surface-white-card group rounded-[22px] bg-white border border-[var(--border-hairline)] overflow-hidden hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
            <div>
              <a href="artikel-detail.html?slug=${encodeURIComponent(item.slug)}" class="block aspect-[16/10] overflow-hidden bg-[#F5F9FF]">
                <img src="${item.image}" alt="${item.title}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy" />
              </a>
              <div class="p-5">
                <span class="inline-block text-[11px] font-semibold uppercase tracking-[0.1em] card-ink-accent text-[#0F4799] mb-2">${item.category}</span>
                <h3 class="font-serif-editorial text-lg leading-[1.3] text-[#0E172A] mb-2">
                  <a href="artikel-detail.html?slug=${encodeURIComponent(item.slug)}" class="hover:text-[#0F4799] transition-colors">${item.title}</a>
                </h3>
                <p class="text-xs text-[#7687A0]">${item.date}</p>
              </div>
            </div>
            <div class="px-5 pb-5">
              <a href="artikel-detail.html?slug=${encodeURIComponent(item.slug)}" class="inline-flex items-center gap-1.5 text-xs font-semibold card-ink-accent text-[#0F4799] hover:underline underline-offset-4">
                <span>Baca Artikel</span><span aria-hidden="true">&rarr;</span>
              </a>
            </div>
          </article>`
        )
        .join('');
    }
    window.RBI_CMS?.sync();
  }

  // 8. Contact Form Prefill & WhatsApp Consultation Submission (kontak.html)
  const consultForm = document.getElementById('consult-form');
  if (consultForm) {
    const urlParams = new URLSearchParams(window.location.search);
    const prefillCategory = urlParams.get('layanan');
    const categorySelect = document.getElementById('c-category');
    if (prefillCategory && categorySelect) {
      const match = Array.from(categorySelect.options).find(
        (opt) => opt.value.toLowerCase() === prefillCategory.toLowerCase()
      );
      if (match) categorySelect.value = match.value;
    }

    const statusBox = document.getElementById('consult-status');
    consultForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('c-name')?.value.trim() || '';
      const whatsapp = document.getElementById('c-wa')?.value.trim() || '';
      const email = document.getElementById('c-email')?.value.trim() || '';
      const category = categorySelect?.value || 'Konsultasi Hukum';
      const message = document.getElementById('c-message')?.value.trim() || '';

      if (!name || !whatsapp || !message) return;

      const waText = [
        'Halo RBI LAW FIRM,',
        'Saya ingin mengajukan permintaan konsultasi hukum awal:',
        '',
        `Nama: ${name}`,
        `No. WhatsApp: ${whatsapp}`,
        email ? `Email: ${email}` : null,
        `Kategori: ${category}`,
        `Ringkasan: ${message}`
      ]
        .filter(Boolean)
        .join('\n');

      const waUrl = `https://wa.me/628115449000?text=${encodeURIComponent(waText)}`;

      if (statusBox) {
        statusBox.classList.remove('hidden');
        const link = statusBox.querySelector('a');
        if (link) link.setAttribute('href', waUrl);
      }

      window.open(waUrl, '_blank', 'noopener,noreferrer');
    });
  }
});
