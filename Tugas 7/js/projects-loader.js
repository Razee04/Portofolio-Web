/**
 * PROJECTS LOADER - Renders dynamic projects with Bento-Grid cards & README.md-style Modal
 */

(function () {
  'use strict';

  let projectsData = [];
  let currentCategory = 'ALL';

  const container = document.getElementById('projectsGrid');
  const filterButtons = document.querySelectorAll('.project-filter-btn');
  const modal = document.getElementById('projectModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalBody = document.getElementById('modalBody');

  async function loadProjects() {
    try {
      const res = await fetch('./data/projects.json');
      if (!res.ok) throw new Error('Fetch failed: ' + res.status);
      projectsData = await res.json();
    } catch (err) {
      console.error('Gagal memuat projects.json:', err);
      projectsData = [];
    }
    renderProjects();
  }

  function renderProjects() {
    if (!container) return;

    const filtered = currentCategory === 'ALL'
      ? projectsData
      : projectsData.filter(p => p.category.toLowerCase().includes(currentCategory.toLowerCase()));

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="projects-empty-state">
          <div class="empty-icon">📁</div>
          <p>Belum ada proyek untuk kategori ini.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map((proj, idx) => {
      const isWip = Boolean(proj.inProgress);

      const tagsHtml = (proj.tags || []).slice(0, 3).map(tag => `
        <span class="pixel-tag">${tag}</span>
      `).join('');

      const directPageNotice = (!isWip && proj.link) ? `
        <span class="direct-link-notice">
          <i class="fas fa-file-alt"></i> Dokumentasi
        </span>
      ` : '';

      const repoLink = proj.repoUrl || 'https://github.com/Razee04';

      // Tampilan Thumbnail: jika WIP tampilkan layar retro Under Development
      const thumbHtml = isWip
        ? `
          <div style="width:100%; height:100%; min-height:175px; background:#E0F2FE; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; color:#1E3A5F; padding:16px; text-align:center;">
            <span style="font-size:26px;">🚧</span>
            <span style="font-family:'Silkscreen',cursive; font-size:11px; font-weight:700; letter-spacing:0.5px;">UNDER DEVELOPMENT</span>
            <span style="font-size:11px; color:#475569;">Dokumentasi sedang disiapkan</span>
          </div>
        `
        : `<img src="${proj.image}" alt="${proj.title}" class="project-thumb-img" onerror="this.src='Foto/contoh.png'">`;

      // Tampilan Tombol Bawah: jika WIP kunci tombolnya
      const footerButtonsHtml = isWip
        ? `
          <button type="button" class="retro-btn btn-sm" disabled style="width:100%; justify-content:center; background:#FEF3C7; color:#92400E; border-color:#1E3A5F; box-shadow:none; cursor:not-allowed;">
            <i class="fas fa-hammer"></i> SEDANG PROSES PEMBUATAN
          </button>
        `
        : `
          <button class="retro-btn btn-sm btn-primary btn-open-project" data-id="${proj.id}" title="Buka ringkasan dokumentasi README.md">
            <i class="fas fa-book-open"></i> BUKA PROJECT
          </button>
          <a href="${repoLink}" target="_blank" class="retro-btn btn-sm btn-ghost" title="Buka repositori GitHub" onclick="event.stopPropagation()">
            <i class="fab fa-github"></i> GITHUB
          </a>
        `;

      return `
        <article class="bento-card project-card" data-id="${proj.id}" data-wip="${isWip}" style="${isWip ? 'cursor: default;' : ''}">
          <!-- Window Header ala Retro OS -->
          <div class="card-window-header">
            <div class="window-title-left">
              <span class="window-folder-icon">📂</span>
              <span class="window-filename">PRJ_${String(idx + 1).padStart(2, '0')}.EXE</span>
            </div>
            <div class="window-actions">
              <span class="window-ctrl-dot">_</span>
              <span class="window-ctrl-dot">□</span>
              <span class="window-ctrl-dot">×</span>
            </div>
          </div>

          <!-- Card Thumbnail -->
          <div class="project-thumb-frame">
            ${thumbHtml}
            <div class="project-badge-pill" style="${isWip ? 'background:#FBBF24; color:#0F172A;' : ''}">
              ${isWip ? 'IN PROGRESS' : (proj.badge || proj.category)}
            </div>
            ${directPageNotice}
          </div>

          <!-- Project Details -->
          <div class="project-card-body">
            <div class="project-meta-row">
              <span class="project-category-tag">${proj.category}</span>
              <span class="project-year-tag">${proj.year}</span>
            </div>

            <h3 class="project-title">${proj.title}</h3>
            <p class="project-summary">${proj.summary}</p>

            <div class="project-tags-wrap">
              ${tagsHtml}
            </div>

            <div class="project-card-footer">
              ${footerButtonsHtml}
            </div>
          </div>
        </article>
      `;
    }).join('');

    // Hanya aktifkan klik modal untuk project yang sudah selesai (bukan WIP)
    container.querySelectorAll('.btn-open-project').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        openProjectModal(id);
      });
    });

    container.querySelectorAll('.project-card').forEach(card => {
      if (card.getAttribute('data-wip') === 'true') return;
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-id');
        openProjectModal(id);
      });
    });
  }

  function openProjectModal(id) {
    const proj = projectsData.find(p => p.id === id);
    if (!proj || proj.inProgress || !modal || !modalBody) return;

    const highlightsHtml = (proj.highlights || []).map(h => `
      <li>
        <span class="readme-list-bullet">-</span>
        <span>${h}</span>
      </li>
    `).join('');

    const allTagsHtml = (proj.tags || []).map(t => `
      <span class="pixel-tag"><i class="fas fa-cube"></i> ${t}</span>
    `).join('');

    const repoLink = proj.repoUrl || 'https://github.com/Razee04';

    modalBody.innerHTML = `
      <div class="readme-doc-banner">
        <div class="readme-header-line">
          <i class="fas fa-book-bookmark" style="color: #2563EB;"></i>
          <span class="readme-doc-name">README.md</span>
          <span class="readme-doc-path">/ projects / ${proj.id} / README.md</span>
        </div>
        <div class="readme-badges-row">
          <span class="badge-amber">${proj.category}</span>
          <span class="pixel-tag">YEAR: ${proj.year}</span>
          <span class="pixel-tag" style="background: #DCFCE7; color: #166534; border-color: #86EFAC;">STATUS: COMPLETED</span>
        </div>
      </div>

      <div class="readme-markdown-body">
        <div class="readme-section-block">
          <h1 class="readme-h1"># ${proj.title}</h1>
          <blockquote class="readme-blockquote">
            ${proj.summary}
          </blockquote>
        </div>

        <div class="modal-hero-image-wrap">
          <img src="${proj.image}" alt="${proj.title}" class="modal-hero-img">
        </div>

        <div class="readme-section-block">
          <h2 class="readme-h2">## 📌 Ringkasan Project</h2>
          <p class="readme-p">${proj.description}</p>
        </div>

        <div class="readme-section-block">
          <h2 class="readme-h2">## ⚡ Fitur Utama</h2>
          <ul class="readme-ul">
            ${highlightsHtml}
          </ul>
        </div>

        <div class="readme-section-block">
          <h2 class="readme-h2">## 🛠️ Tech Stack yang Digunakan</h2>
          <div class="modal-tags-list">
            ${allTagsHtml}
          </div>
        </div>
      </div>

      <div class="modal-actions-footer">
        <a href="${repoLink}" target="_blank" class="retro-btn btn-primary btn-cta-github" style="font-size: 13px; padding: 12px 20px;">
          <i class="fab fa-github"></i> Lihat Kode di GitHub &rarr;
        </a>
        ${proj.link ? `
          <a href="${proj.link}" class="retro-btn btn-secondary">
            <i class="fas fa-file-alt"></i> Buka Halaman Dokumentasi &rarr;
          </a>
        ` : ''}
        <button class="retro-btn btn-ghost" id="modalDismissBtn" style="margin-left: auto;">
          <i class="fas fa-times"></i> Tutup
        </button>
      </div>
    `;

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';

    const dismissBtn = document.getElementById('modalDismissBtn');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', closeModal);
    }
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }

  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.getAttribute('data-filter') || 'ALL';
      renderProjects();
    });
  });

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeModal);
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('active')) {
      closeModal();
    }
  });

  loadProjects();

  window.ProjectsLoader = {
    loadProjects,
    openProjectModal,
    closeModal
  };
})();