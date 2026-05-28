/* ═══════════════════════════════════════════════
   Nexora — Contact Management Suite
   Frontend Application
   ═══════════════════════════════════════════════ */

const API_BASE = '/api';

// ── State ──
const state = {
  currentView: 'dashboard',
  contacts: [],
  pagination: { page: 1, limit: 12, total: 0, totalPages: 0 },
  filters: { search: '', category: 'All', favorites: false, letter: '', sort: 'name_asc' },
  editingId: null,
  deletingId: null,
  searchTimeout: null,
  formTags: [],
  pin: '',
};

// ── DOM ──
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const dom = {
  viewDashboard: $('#view-dashboard'),
  viewContacts: $('#view-contacts'),
  viewBin: $('#view-bin'),
  navItems: $$('.nav-item'),
  sidebar: $('#sidebar'),
  menuToggle: $('#menu-toggle'),
  searchInput: $('#search-input'),
  statTotal: $('#stat-total'),
  statFavorites: $('#stat-favorites'),
  statRecent: $('#stat-recent'),
  categoryBars: $('#category-bars'),
  recentContactsGrid: $('#recent-contacts-grid'),
  contactsGrid: $('#contacts-grid'),
  emptyState: $('#empty-state'),
  loadingSkeleton: $('#loading-skeleton'),
  filterBar: $('#filter-bar'),
  sortDropdown: $('#sort-dropdown'),
  azBar: $('#az-bar'),
  pagination: $('#pagination'),
  contactsViewTitle: $('#contacts-view-title'),
  contactsViewSubtitle: $('#contacts-view-subtitle'),
  modalOverlay: $('#modal-overlay'),
  contactForm: $('#contact-form'),
  modalTitle: $('#modal-title'),
  formId: $('#form-id'),
  formFirstName: $('#form-first-name'),
  formLastName: $('#form-last-name'),
  formPhone: $('#form-phone'),
  formEmail: $('#form-email'),
  formCategory: $('#form-category'),
  formCompany: $('#form-company'),
  formCity: $('#form-city'),
  formAddress: $('#form-address'),
  formNotes: $('#form-notes'),
  formBirthday: $('#form-birthday'),
  formLinkedin: $('#form-linkedin'),
  formTwitter: $('#form-twitter'),
  formProfilePic: $('#form-profile-pic'),
  formPhotoInput: $('#form-photo-input'),
  photoCircle: $('#photo-circle'),
  photoPreview: $('#photo-preview'),
  photoPlaceholder: $('#photo-placeholder'),
  photoRemoveBtn: $('#photo-remove-btn'),
  birthdayWidget: $('#birthday-widget'),
  btnSubmitText: $('#btn-submit-text'),
  deleteOverlay: $('#delete-overlay'),
  deleteMessage: $('#delete-message'),
  detailOverlay: $('#detail-overlay'),
  detailContent: $('#detail-content'),
  toastContainer: $('#toast-container'),
  binGrid: $('#bin-grid'),
  binEmpty: $('#bin-empty'),
  binBadge: $('#bin-badge'),
  themeToggle: $('#theme-toggle'),
  // Security & Sharing
  pinScreen: $('#pin-screen'),
  pinDots: $('#pin-dots'),
  backupBanner: $('#backup-banner'),
  qrOverlay: $('#qr-overlay'),
  qrCanvas: $('#qr-canvas'),
  qrName: $('#qr-contact-name'),
  qrPhone: $('#qr-contact-phone'),
};

// ═══════════════════════════════════════════════
// STARFIELD BACKGROUND
// ═══════════════════════════════════════════════

function initStarfield() {
  const canvas = $('#starfield');
  const ctx = canvas.getContext('2d');
  let stars = [];
  const STAR_COUNT = 200;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function createStars() {
    stars = [];
    for (let i = 0; i < STAR_COUNT; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 0.5,
        speed: Math.random() * 0.5 + 0.1,
        opacity: Math.random() * 0.7 + 0.3,
        pulse: Math.random() * Math.PI * 2,
      });
    }
  }

  function isDark() {
    return document.body.classList.contains('dark-mode');
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const dark = isDark();

    // Nebula glow
    if (dark) {
      const g1 = ctx.createRadialGradient(canvas.width * 0.2, canvas.height * 0.3, 0, canvas.width * 0.2, canvas.height * 0.3, 300);
      g1.addColorStop(0, 'rgba(124, 106, 247, 0.04)');
      g1.addColorStop(1, 'transparent');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const g2 = ctx.createRadialGradient(canvas.width * 0.8, canvas.height * 0.7, 0, canvas.width * 0.8, canvas.height * 0.7, 250);
      g2.addColorStop(0, 'rgba(0, 210, 160, 0.03)');
      g2.addColorStop(1, 'transparent');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    for (const star of stars) {
      star.y -= star.speed;
      star.pulse += 0.02;
      if (star.y < -5) {
        star.y = canvas.height + 5;
        star.x = Math.random() * canvas.width;
      }

      const twinkle = star.opacity + Math.sin(star.pulse) * 0.2;
      const alpha = Math.max(0, Math.min(1, twinkle));

      if (dark) {
        ctx.fillStyle = `rgba(200, 210, 255, ${alpha})`;
      } else {
        ctx.fillStyle = `rgba(100, 76, 220, ${alpha * 0.15})`;
      }

      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size * (dark ? 1 : 0.6), 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', () => { resize(); createStars(); });
  resize();
  createStars();
  draw();
}

// ═══════════════════════════════════════════════
// THEME TOGGLE
// ═══════════════════════════════════════════════

function initTheme() {
  const saved = localStorage.getItem('nexora-theme') || 'dark';
  document.body.className = saved === 'light' ? 'light-mode' : 'dark-mode';
}

function toggleTheme() {
  const isLight = document.body.classList.contains('light-mode');
  document.body.className = isLight ? 'dark-mode' : 'light-mode';
  localStorage.setItem('nexora-theme', isLight ? 'dark' : 'light');
  showToast(`${isLight ? '🌙 Dark' : '☀️ Light'} mode activated`, 'info');
}

// ═══════════════════════════════════════════════
// A-Z INDEX BAR
// ═══════════════════════════════════════════════

function buildAZBar() {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  let html = '<button class="az-btn active" data-letter="All">All</button>';
  for (const l of letters) {
    html += `<button class="az-btn" data-letter="${l}">${l}</button>`;
  }
  dom.azBar.innerHTML = html;

  dom.azBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.az-btn');
    if (!btn) return;
    $$('.az-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.filters.letter = btn.dataset.letter === 'All' ? '' : btn.dataset.letter;
    state.pagination.page = 1;
    loadContacts();
  });
}

// ═══════════════════════════════════════════════
// API CLIENT
// ═══════════════════════════════════════════════

async function api(endpoint, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Something went wrong');
    return data;
  } catch (err) {
    if (err.message === 'Failed to fetch') throw new Error('Cannot connect to server');
    throw err;
  }
}

// ═══════════════════════════════════════════════
// TOAST
// ═══════════════════════════════════════════════

function showToast(message, type = 'info') {
  const icons = {
    success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>',
    error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span>${message}</span>`;
  dom.toastContainer.appendChild(toast);
  setTimeout(() => { toast.classList.add('removing'); toast.addEventListener('animationend', () => toast.remove()); }, 3500);
}

// ═══════════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════════

function switchView(view) {
  state.currentView = view;
  dom.navItems.forEach(item => item.classList.toggle('active', item.dataset.view === view));
  $$('.view').forEach(v => v.classList.remove('active'));

  if (view === 'dashboard') {
    dom.viewDashboard.classList.add('active');
    loadDashboard();
  } else if (view === 'contacts') {
    dom.viewContacts.classList.add('active');
    state.filters.favorites = false;
    dom.contactsViewTitle.textContent = 'All Contacts';
    dom.contactsViewSubtitle.textContent = 'Manage your Nexora directory';
    loadContacts();
  } else if (view === 'favorites') {
    dom.viewContacts.classList.add('active');
    state.filters.favorites = true;
    dom.contactsViewTitle.textContent = 'Favorite Contacts';
    dom.contactsViewSubtitle.textContent = 'Your starred contacts';
    loadContacts();
  } else if (view === 'bin') {
    dom.viewBin.classList.add('active');
    loadBin();
  }

  dom.sidebar.classList.remove('open');
}

// ═══════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════

async function loadDashboard() {
  try {
    const stats = await api('/stats');
    animateCounter(dom.statTotal, stats.total);
    animateCounter(dom.statFavorites, stats.favorites);
    animateCounter(dom.statRecent, stats.recent);
    renderCategoryBars(stats.categories, stats.total);
    updateBinBadge(stats.binCount);

    const data = await api('/contacts?limit=6&sort=created_at&order=DESC');
    renderRecentContacts(data.contacts);
    loadBirthdayWidget();
  } catch (err) { showToast(err.message, 'error'); }
}

function animateCounter(el, target) {
  const duration = 600;
  const start = parseInt(el.textContent) || 0;
  const startTime = performance.now();
  function update(t) {
    const p = Math.min((t - startTime) / duration, 1);
    el.textContent = Math.round(start + (target - start) * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

function updateBinBadge(count) {
  if (count > 0) {
    dom.binBadge.textContent = count;
    dom.binBadge.classList.remove('hidden');
  } else {
    dom.binBadge.classList.add('hidden');
  }
}

const categoryColors = { Personal: '#6C5CE7', Work: '#0984E3', Family: '#00B894', Friends: '#E17055', Other: '#636E72' };

function renderCategoryBars(categories, total) {
  if (!categories || categories.length === 0) {
    dom.categoryBars.innerHTML = '<p style="color:var(--text-tertiary);font-size:0.85rem">No data yet</p>';
    return;
  }
  dom.categoryBars.innerHTML = categories.map(cat => {
    const pct = total > 0 ? (cat.count / total) * 100 : 0;
    const color = categoryColors[cat.category] || '#636E72';
    return `<div class="category-bar-item"><span class="category-bar-label">${cat.category}</span><div class="category-bar-track"><div class="category-bar-fill" style="width:${pct}%;background:${color}"></div></div><span class="category-bar-count">${cat.count}</span></div>`;
  }).join('');
}

function renderRecentContacts(contacts) {
  if (contacts.length === 0) {
    dom.recentContactsGrid.innerHTML = '<p style="color:var(--text-tertiary);font-size:0.85rem">No contacts yet. Add your first contact!</p>';
    return;
  }
  dom.recentContactsGrid.innerHTML = contacts.map(c => {
    const avatarHtml = c.profile_pic
      ? `<div class="avatar avatar-sm avatar-photo" style="color:${c.avatar_color}"><img src="${c.profile_pic}" alt=""></div>`
      : `<div class="avatar avatar-sm" style="background:${c.avatar_color}">${getInitials(c.first_name, c.last_name)}</div>`;
    return `
      <div class="contact-mini-card" onclick="openDetail(${c.id})">
        ${avatarHtml}
        <div style="min-width:0"><div class="contact-name">${esc(c.first_name)} ${esc(c.last_name)}</div><div style="font-size:0.75rem;color:var(--text-tertiary)">${esc(c.phone)}</div></div>
      </div>`;
  }).join('');
}

// ═══════════════════════════════════════════════
// CONTACTS LIST
// ═══════════════════════════════════════════════

async function loadContacts() {
  const { search, category, favorites, letter, sort } = state.filters;
  const { page, limit } = state.pagination;

  dom.contactsGrid.innerHTML = '';
  dom.emptyState.classList.add('hidden');
  dom.loadingSkeleton.classList.remove('hidden');

  try {
    let url = `/contacts?page=${page}&limit=${limit}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (category && category !== 'All') url += `&category=${encodeURIComponent(category)}`;
    if (favorites) url += `&favorites=true`;
    if (letter) url += `&letter=${letter}`;

    if (sort) url += `&sort=${sort}`;

    const data = await api(url);
    state.contacts = data.contacts;
    state.pagination = { ...state.pagination, ...data.pagination };
    dom.loadingSkeleton.classList.add('hidden');

    if (data.contacts.length === 0) {
      dom.emptyState.classList.remove('hidden');
      dom.pagination.innerHTML = '';
    } else {
      renderContactCards(data.contacts);
      renderPagination(data.pagination);
    }
  } catch (err) {
    dom.loadingSkeleton.classList.add('hidden');
    showToast(err.message, 'error');
  }
}

function renderContactCards(contacts) {
  dom.contactsGrid.innerHTML = contacts.map(c => {
    const catClass = `badge-${c.category.toLowerCase()}`;
    const avatarHtml = c.profile_pic
      ? `<div class="avatar avatar-photo" style="color:${c.avatar_color}"><img src="${c.profile_pic}" alt=""></div>`
      : `<div class="avatar" style="background:${c.avatar_color}">${getInitials(c.first_name, c.last_name)}</div>`;
    const tagsHtml = c.tags
      ? c.tags.split(',').filter(t => t.trim()).map(t => `<span class="tag-badge">${esc(t.trim())}</span>`).join('')
      : '';
    return `
      <div class="contact-card" data-id="${c.id}" onmousemove="trackMouse(event,this)">
        <div class="contact-card-top">
          <div class="contact-card-info" onclick="openDetail(${c.id})">
            ${avatarHtml}
            <div style="min-width:0">
              <div class="contact-name">${esc(c.first_name)} ${esc(c.last_name)}</div>
              <span class="contact-category-badge ${catClass}">${c.category}</span>
            </div>
          </div>
          <div class="contact-card-actions">
            <button class="favorite-btn ${c.is_favorite?'active':''}" onclick="toggleFavorite(event,${c.id})" title="Favorite">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="${c.is_favorite?'currentColor':'none'}" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            </button>
            <button class="btn-icon" onclick="openEditModal(event,${c.id})" title="Edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
            <button class="btn-icon" onclick="confirmDelete(event,${c.id},'${esc(c.first_name)} ${esc(c.last_name)}')" title="Delete" style="color:var(--danger)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
          </div>
        </div>
        <div class="contact-card-details" onclick="openDetail(${c.id})">
          <div class="contact-detail-row"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72"/></svg><span>${esc(c.phone)}</span></div>
          ${c.email ? `<div class="contact-detail-row"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg><span>${esc(c.email)}</span></div>` : ''}
          ${c.company ? `<div class="contact-detail-row"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg><span>${esc(c.company)}</span></div>` : ''}
          ${tagsHtml ? `<div class="card-tags">${tagsHtml}</div>` : ''}
        </div>
      </div>`;
  }).join('');
}

function renderPagination(p) {
  const { page, totalPages, total } = p;
  if (totalPages <= 1) { dom.pagination.innerHTML = `<span class="page-info">${total} contact${total!==1?'s':''}</span>`; return; }
  let html = `<button class="page-btn" onclick="goToPage(${page-1})" ${page<=1?'disabled':''}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg></button>`;
  getPageRange(page, totalPages).forEach(pg => {
    html += pg === '...' ? '<span class="page-info">…</span>' : `<button class="page-btn ${pg===page?'active':''}" onclick="goToPage(${pg})">${pg}</button>`;
  });
  html += `<button class="page-btn" onclick="goToPage(${page+1})" ${page>=totalPages?'disabled':''}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg></button><span class="page-info">${total} total</span>`;
  dom.pagination.innerHTML = html;
}

function getPageRange(c, t) {
  if (t <= 7) return Array.from({length:t},(_,i)=>i+1);
  if (c <= 3) return [1,2,3,4,'...',t];
  if (c >= t-2) return [1,'...',t-3,t-2,t-1,t];
  return [1,'...',c-1,c,c+1,'...',t];
}

function goToPage(p) {
  if (p<1||p>state.pagination.totalPages) return;
  state.pagination.page = p;
  loadContacts();
  window.scrollTo({top:0,behavior:'smooth'});
}

// ═══════════════════════════════════════════════
// RECYCLE BIN
// ═══════════════════════════════════════════════

async function loadBin() {
  try {
    const contacts = await api('/bin');
    if (contacts.length === 0) {
      dom.binGrid.innerHTML = '';
      dom.binEmpty.classList.remove('hidden');
    } else {
      dom.binEmpty.classList.add('hidden');
      dom.binGrid.innerHTML = contacts.map(c => {
        const deletedDate = c.deleted_at ? new Date(c.deleted_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Unknown';
        return `
          <div class="bin-card">
            <div class="bin-card-top">
              <div class="avatar" style="background:${c.avatar_color}">${getInitials(c.first_name, c.last_name)}</div>
              <div style="min-width:0">
                <div class="contact-name">${esc(c.first_name)} ${esc(c.last_name)}</div>
                <div style="font-size:0.8rem;color:var(--text-tertiary)">${esc(c.phone)}</div>
              </div>
            </div>
            <div class="bin-deleted-at">Deleted on ${deletedDate}</div>
            <div class="bin-card-actions">
              <button class="btn btn-success btn-sm" onclick="restoreContact(${c.id})"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg> Restore</button>
              <button class="btn btn-danger btn-sm" onclick="permanentDelete(${c.id},'${esc(c.first_name)} ${esc(c.last_name)}')"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> Delete Forever</button>
            </div>
          </div>`;
      }).join('');
    }
  } catch (err) { showToast(err.message, 'error'); }
}

async function restoreContact(id) {
  try {
    await api(`/bin/${id}/restore`, { method: 'PATCH' });
    showToast('Contact restored!', 'success');
    loadBin();
    refreshBinBadge();
  } catch (err) { showToast(err.message, 'error'); }
}

async function permanentDelete(id, name) {
  if (!confirm(`Permanently delete "${name}"? This cannot be undone.`)) return;
  try {
    await api(`/bin/${id}/permanent`, { method: 'DELETE' });
    showToast('Permanently deleted', 'success');
    loadBin();
    refreshBinBadge();
  } catch (err) { showToast(err.message, 'error'); }
}

async function refreshBinBadge() {
  try {
    const stats = await api('/stats');
    updateBinBadge(stats.binCount);
  } catch (e) {}
}

// ═══════════════════════════════════════════════
// CONTACT DETAIL PANEL
// ═══════════════════════════════════════════════

async function openDetail(id) {
  try {
    const c = await api(`/contacts/${id}`);
    renderDetailPanel(c);
    dom.detailOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  } catch (err) { showToast(err.message, 'error'); }
}

function closeDetail() {
  dom.detailOverlay.classList.remove('active');
  document.body.style.overflow = '';
}

function renderDetailPanel(c) {
  const catClass = `badge-${c.category.toLowerCase()}`;
  const createdDate  = new Date(c.created_at).toLocaleDateString('en-IN', { year:'numeric', month:'long', day:'numeric' });
  const updatedDate  = c.updated_at ? new Date(c.updated_at).toLocaleDateString('en-IN', { year:'numeric', month:'long', day:'numeric' }) : null;
  const birthdayFmt  = c.birthday ? new Date(c.birthday + 'T00:00:00').toLocaleDateString('en-IN', { day:'numeric', month:'long' }) : null;
  const tagsHtml     = c.tags ? c.tags.split(',').filter(t=>t.trim()).map(t=>`<span class="tag-badge">${esc(t.trim())}</span>`).join('') : '';
  const avatarHtml   = c.profile_pic
    ? `<div class="avatar avatar-lg avatar-photo" style="color:${c.avatar_color}"><img src="${c.profile_pic}" alt=""></div>`
    : `<div class="avatar avatar-lg" style="background:${c.avatar_color}">${getInitials(c.first_name, c.last_name)}</div>`;

  dom.detailContent.innerHTML = `
    <div class="detail-header">
      ${avatarHtml}
      <div class="detail-name">${esc(c.first_name)} ${esc(c.last_name)}</div>
      <span class="contact-category-badge ${catClass} detail-category">${c.category}</span>
      ${tagsHtml ? `<div class="card-tags" style="justify-content:center;margin-top:8px">${tagsHtml}</div>` : ''}
    </div>
    <div class="detail-section">
      <div class="detail-section-title">Contact Information</div>
      ${detailField('phone', 'Phone', c.phone)}
      ${c.email   ? detailField('mail',      'Email',   c.email)   : ''}
      ${c.company ? detailField('briefcase', 'Company', c.company) : ''}
      ${c.city    ? detailField('map-pin',   'City',    c.city)    : ''}
      ${c.address ? detailField('home',      'Address', c.address) : ''}
      ${birthdayFmt ? `<div class="detail-field"><div class="detail-field-icon">🎂</div><div class="detail-field-content"><span class="detail-field-label">Birthday</span><span class="detail-field-value">${birthdayFmt}</span></div></div>` : ''}
    </div>
    ${c.linkedin_url || c.twitter_url ? `
    <div class="detail-section">
      <div class="detail-section-title">Social Links</div>
      ${c.linkedin_url ? `<div class="detail-field"><div class="detail-field-icon" style="color:#0a66c2"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg></div><div class="detail-field-content"><span class="detail-field-label">LinkedIn</span><a href="https://${c.linkedin_url.replace(/^https?:\/\//,'')}" target="_blank" style="color:var(--accent);font-size:0.875rem;text-decoration:none">${esc(c.linkedin_url)}</a></div></div>` : ''}
      ${c.twitter_url  ? `<div class="detail-field"><div class="detail-field-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.748l7.73-8.835L2.25 2.25h6.985l4.267 5.643zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></div><div class="detail-field-content"><span class="detail-field-label">Twitter / X</span><a href="https://${c.twitter_url.replace(/^https?:\/\//,'')}" target="_blank" style="color:var(--accent);font-size:0.875rem;text-decoration:none">${esc(c.twitter_url)}</a></div></div>` : ''}
    </div>` : ''}
    ${c.notes ? `<div class="detail-section"><div class="detail-section-title">Notes</div><p style="font-size:0.9rem;color:var(--text-secondary);line-height:1.6">${esc(c.notes)}</p></div>` : ''}
    <div class="detail-section">
      <div class="detail-section-title">Activity Log</div>
      <p style="font-size:0.8rem;color:var(--text-tertiary)">📅 Created on ${createdDate}</p>
      ${updatedDate && updatedDate !== createdDate ? `<p style="font-size:0.8rem;color:var(--text-tertiary);margin-top:4px">✏️ Last edited on ${updatedDate}</p>` : ''}
    </div>
    <div class="detail-actions">
      ${c.address ? `<button class="btn btn-ghost" data-address="${esc(c.address)}" onclick="openMap(this)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>Map</button>` : ''}
      <button class="btn btn-ghost" onclick="openShareQR(${c.id})"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><rect x="7" y="7" width="3" height="3"/><rect x="14" y="7" width="3" height="3"/><rect x="7" y="14" width="3" height="3"/><rect x="14" y="14" width="3" height="3"/></svg>Share</button>
      <button class="btn btn-ghost" onclick="openEditFromDetail(${c.id})"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit</button>
      <button class="btn btn-danger" onclick="confirmDeleteFromDetail(${c.id},'${esc(c.first_name)} ${esc(c.last_name)}')"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>Delete</button>
    </div>`;
}

function detailField(icon, label, value) {
  const icons = {
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    'map-pin': '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  };
  return `<div class="detail-field"><div class="detail-field-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${icons[icon]}</svg></div><div class="detail-field-content"><span class="detail-field-label">${label}</span><span class="detail-field-value">${esc(value)}</span></div></div>`;
}

async function openShareQR(id) {
  try {
    const c = await api(`/contacts/${id}`);
    const vCard = `BEGIN:VCARD\nVERSION:3.0\nFN:${c.first_name} ${c.last_name}\nTEL:${c.phone}\nEMAIL:${c.email||''}\nORG:${c.company||''}\nADR:;;${c.address||''};${c.city||''};;;\nEND:VCARD`;
    
    dom.qrName.textContent = `${c.first_name} ${c.last_name}`;
    dom.qrPhone.textContent = c.phone;
    
    QRCode.toCanvas(dom.qrCanvas, vCard, {
      width: 200,
      margin: 1,
      color: { dark: '#000000', light: '#ffffff' }
    });
    
    dom.qrOverlay.classList.add('active');
  } catch (err) { showToast('QR Generation failed', 'error'); }
}

function closeQR() { dom.qrOverlay.classList.remove('active'); }

function downloadQR() {
  const link = document.createElement('a');
  link.download = `contact_${dom.qrName.textContent.replace(/\s+/g, '_')}.png`;
  link.href = dom.qrCanvas.toDataURL();
  link.click();
}

function openMap(btn) {
  const address = btn.dataset.address;
  if (!address) return;
  window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, '_blank');
}

function openEditFromDetail(id) { closeDetail(); setTimeout(() => openEditModal(null, id), 300); }
function confirmDeleteFromDetail(id, name) { closeDetail(); setTimeout(() => confirmDelete(null, id, name), 300); }

// ═══════════════════════════════════════════════
// ADD / EDIT MODAL
// ═══════════════════════════════════════════════

// ═══════════════════════════════════════════════
// PHOTO UPLOAD
// ═══════════════════════════════════════════════

function resetPhotoUI() {
  dom.photoPreview.src = '';
  dom.photoPreview.classList.add('hidden');
  dom.photoPlaceholder.classList.remove('hidden');
  dom.photoCircle.classList.remove('has-photo');
  dom.photoRemoveBtn.classList.add('hidden');
  dom.formProfilePic.value = '';
}

function setPhotoUI(base64) {
  dom.photoPreview.src = base64;
  dom.photoPreview.classList.remove('hidden');
  dom.photoPlaceholder.classList.add('hidden');
  dom.photoCircle.classList.add('has-photo');
  dom.photoRemoveBtn.classList.remove('hidden');
  dom.formProfilePic.value = base64;
}

function handlePhotoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';
  const reader = new FileReader();
  reader.onload = (ev) => {
    // Resize to max 200×200 via canvas to keep base64 small
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const MAX = 200;
      let w = img.width, h = img.height;
      if (w > MAX || h > MAX) {
        if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
        else       { w = Math.round(w * MAX / h); h = MAX; }
      }
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      setPhotoUI(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

// ═══════════════════════════════════════════════
// TAG INPUT SYSTEM
// ═══════════════════════════════════════════════

function renderTagChips() {
  const display = $('#tags-display');
  if (!display) return;
  display.innerHTML = state.formTags.map((tag, i) =>
    `<span class="tag-chip-form">${esc(tag)}<button type="button" class="tag-chip-remove" onclick="removeTag(${i})">×</button></span>`
  ).join('');
}

function addTag(raw) {
  const tag = raw.trim().replace(/,/g, '');
  if (!tag || state.formTags.includes(tag) || state.formTags.length >= 8) return;
  state.formTags.push(tag);
  renderTagChips();
}

function removeTag(idx) {
  state.formTags.splice(idx, 1);
  renderTagChips();
}

function initTagInput() {
  const input = $('#form-tag-input');
  if (!input) return;
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(input.value);
      input.value = '';
    }
    if (e.key === 'Backspace' && !input.value && state.formTags.length) {
      state.formTags.pop();
      renderTagChips();
    }
  });
  // Clicking the wrapper focuses the input
  const wrapper = $('#tag-input-wrapper');
  if (wrapper) wrapper.addEventListener('click', () => input.focus());
}

// ═══════════════════════════════════════════════
// BIRTHDAY WIDGET
// ═══════════════════════════════════════════════

async function loadBirthdayWidget() {
  if (!dom.birthdayWidget) return;
  try {
    const list = await api('/upcoming-birthdays');
    if (!list.length) {
      dom.birthdayWidget.innerHTML = `<div class="birthday-empty"><span>🎈</span>No birthdays in the next 30 days</div>`;
      return;
    }
    dom.birthdayWidget.innerHTML = list.map(c => {
      const avatarHtml = c.profile_pic
        ? `<div class="birthday-avatar" style="border-color:${c.avatar_color}"><img src="${c.profile_pic}" alt=""></div>`
        : `<div class="birthday-avatar" style="background:${c.avatar_color}">${getInitials(c.first_name, c.last_name)}</div>`;
      const dateStr = new Date(c.nextDate + 'T00:00:00').toLocaleDateString('en-IN', { day:'numeric', month:'short' });
      let badgeClass, badgeText;
      if (c.daysLeft === 0)       { badgeClass = 'today';    badgeText = '🎂 Today!'; }
      else if (c.daysLeft <= 3)   { badgeClass = 'soon';     badgeText = `In ${c.daysLeft}d`; }
      else                        { badgeClass = 'upcoming'; badgeText = `In ${c.daysLeft}d`; }
      return `
        <div class="birthday-item" onclick="openDetail(${c.id})" style="cursor:pointer">
          ${avatarHtml}
          <div class="birthday-info">
            <div class="birthday-name">${esc(c.first_name)} ${esc(c.last_name)}</div>
            <div class="birthday-date">${dateStr}</div>
          </div>
          <span class="days-badge ${badgeClass}">${badgeText}</span>
        </div>`;
    }).join('');
  } catch {
    dom.birthdayWidget.innerHTML = `<div class="birthday-empty"><span>⚠️</span>Could not load birthdays</div>`;
  }
}

// ═══════════════════════════════════════════════
// ADD / EDIT MODAL
// ═══════════════════════════════════════════════

function openAddModal() {
  state.editingId = null;
  state.formTags = [];
  dom.modalTitle.textContent = 'Add New Contact';
  dom.btnSubmitText.textContent = 'Save Contact';
  dom.contactForm.reset();
  dom.formId.value = '';
  resetPhotoUI();
  renderTagChips();
  dom.modalOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';
  setTimeout(() => dom.formFirstName.focus(), 300);
}

async function openEditModal(event, id) {
  if (event) event.stopPropagation();
  try {
    const c = await api(`/contacts/${id}`);
    state.editingId = id;
    state.formTags = c.tags ? c.tags.split(',').map(t=>t.trim()).filter(Boolean) : [];
    dom.modalTitle.textContent = 'Edit Contact';
    dom.btnSubmitText.textContent = 'Update Contact';
    dom.formId.value = c.id;
    dom.formFirstName.value  = c.first_name;
    dom.formLastName.value   = c.last_name;
    dom.formPhone.value      = c.phone;
    dom.formEmail.value      = c.email || '';
    dom.formCategory.value   = c.category;
    dom.formCompany.value    = c.company || '';
    dom.formCity.value       = c.city || '';
    dom.formAddress.value    = c.address || '';
    dom.formNotes.value      = c.notes || '';
    dom.formBirthday.value   = c.birthday || '';
    dom.formLinkedin.value   = c.linkedin_url || '';
    dom.formTwitter.value    = c.twitter_url || '';
    renderTagChips();
    if (c.profile_pic) setPhotoUI(c.profile_pic); else resetPhotoUI();
    dom.modalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  } catch (err) { showToast(err.message, 'error'); }
}

function closeModal() {
  dom.modalOverlay.classList.remove('active');
  document.body.style.overflow = '';
  state.editingId = null;
  state.formTags = [];
  resetPhotoUI();
  renderTagChips();
}

async function handleFormSubmit(e) {
  e.preventDefault();
  const data = {
    first_name:   dom.formFirstName.value.trim(),
    last_name:    dom.formLastName.value.trim(),
    phone:        dom.formPhone.value.trim(),
    email:        dom.formEmail.value.trim(),
    category:     dom.formCategory.value,
    company:      dom.formCompany.value.trim(),
    city:         dom.formCity.value.trim(),
    address:      dom.formAddress.value.trim(),
    notes:        dom.formNotes.value.trim(),
    birthday:     dom.formBirthday.value,
    linkedin_url: dom.formLinkedin.value.trim(),
    twitter_url:  dom.formTwitter.value.trim(),
    profile_pic:  dom.formProfilePic.value,
    tags:         state.formTags.join(','),
  };

  try {
    if (state.editingId) {
      await api(`/contacts/${state.editingId}`, { method: 'PUT', body: JSON.stringify(data) });
      showToast('Contact updated!', 'success');
    } else {
      await api('/contacts', { method: 'POST', body: JSON.stringify(data) });
      showToast('Contact added!', 'success');
    }
    closeModal();
    refreshCurrentView();
  } catch (err) { showToast(err.message, 'error'); }
}

// ═══════════════════════════════════════════════
// DELETE (SOFT)
// ═══════════════════════════════════════════════

function confirmDelete(event, id, name) {
  if (event) event.stopPropagation();
  state.deletingId = id;
  dom.deleteMessage.textContent = `"${name}" will be moved to the Recycle Bin.`;
  dom.deleteOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeDeleteModal() {
  dom.deleteOverlay.classList.remove('active');
  document.body.style.overflow = '';
  state.deletingId = null;
}

async function handleDelete() {
  if (!state.deletingId) return;
  try {
    await api(`/contacts/${state.deletingId}`, { method: 'DELETE' });
    showToast('Moved to Recycle Bin', 'success');
    closeDeleteModal();
    refreshCurrentView();
    refreshBinBadge();
  } catch (err) { showToast(err.message, 'error'); }
}

// ═══════════════════════════════════════════════
// FAVORITES
// ═══════════════════════════════════════════════

async function toggleFavorite(event, id) {
  event.stopPropagation();
  try {
    const updated = await api(`/contacts/${id}/favorite`, { method: 'PATCH' });
    showToast(`Contact ${updated.is_favorite ? 'added to' : 'removed from'} favorites`, 'success');
    refreshCurrentView();
  } catch (err) { showToast(err.message, 'error'); }
}

// ═══════════════════════════════════════════════
// IMPORT / EXPORT
// ═══════════════════════════════════════════════

async function exportCSV() {
  showToast('⏳ Preparing export…', 'info');
  try {
    const contacts = await api('/contacts/export');
    if (contacts.length === 0) { showToast('No contacts to export', 'info'); return; }

    const headers = ['First Name', 'Last Name', 'Phone', 'Email', 'Category', 'Company', 'City', 'Address', 'Notes'];
    const rows = contacts.map(c =>
      [c.first_name, c.last_name, c.phone, c.email || '', c.category, c.company || '', c.city || '', c.address || '', c.notes || '']
      .map(v => `"${(v || '').replace(/"/g, '""')}"`).join(',')
    );
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n'); // BOM for Excel UTF-8

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Nexora_Contacts_Backup_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`✅ Exported ${contacts.length} contacts`, 'success');
  } catch (err) { showToast(err.message, 'error'); }
}

function handleImport(e) {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = ''; // reset so same file can be re-imported

  if (!window.Papa) {
    showToast('CSV parser not loaded. Check your internet connection.', 'error');
    return;
  }

  showToast('⏳ Processing file…', 'info');

  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    transformHeader: h => h.trim().toLowerCase().replace(/\s+/g, '_'),
    complete: async (results) => {
      const raw = results.data;
      if (!raw || raw.length === 0) {
        showToast('CSV file is empty or unreadable', 'error');
        return;
      }

      // Map flexible column names → our schema
      const contacts = [];
      let rejected = 0;

      for (const r of raw) {
        const first_name = (r['first_name'] || r['first name'] || r['firstname'] || r['name'] || '').trim();
        const last_name  = (r['last_name']  || r['last name']  || r['lastname']  || '').trim();
        const phone      = (r['phone'] || r['telephone'] || r['mobile'] || '').trim();

        // Must have at least a name and phone
        if (!first_name || !phone) { rejected++; continue; }

        contacts.push({
          first_name,
          last_name,
          phone,
          email    : (r['email'] || r['e-mail'] || '').trim(),
          category : r['category'] || 'Personal',
          company  : (r['company'] || r['organization'] || '').trim(),
          city     : (r['city'] || '').trim(),
          address  : (r['address'] || '').trim(),
          notes    : (r['notes'] || '').trim(),
        });
      }

      if (contacts.length === 0) {
        showToast(`No valid contacts found (${rejected} rows missing name or phone)`, 'error');
        return;
      }

      try {
        const result = await api('/contacts/bulk-import', {
          method: 'POST',
          body: JSON.stringify({ contacts }),
        });
        const msg = `✅ Successfully imported ${result.imported} contact${result.imported !== 1 ? 's' : ''}` +
          (result.skipped > 0 ? ` (${result.skipped} skipped — duplicates or invalid)` : '');
        showToast(msg, 'success');
        refreshCurrentView();
      } catch (err) {
        showToast('Import failed: ' + err.message, 'error');
      }
    },
    error: (err) => {
      showToast('Failed to parse CSV: ' + err.message, 'error');
    },
  });
}

// ═══════════════════════════════════════════════
// SEARCH & FILTER
// ═══════════════════════════════════════════════

function handleSearch(e) {
  clearTimeout(state.searchTimeout);
  state.searchTimeout = setTimeout(() => {
    state.filters.search = e.target.value;
    state.pagination.page = 1;
    if (state.currentView === 'dashboard') switchView('contacts');
    else loadContacts();
  }, 300);
}

function handleCategoryFilter(e) {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  $$('.chip').forEach(c => c.classList.remove('active'));
  chip.classList.add('active');
  state.filters.category = chip.dataset.category;
  state.pagination.page = 1;
  showToast(`Filtered by ${chip.dataset.category}`, 'info');
  loadContacts();
}

function handleSortChange(e) {
  state.filters.sort = e.target.value;
  state.pagination.page = 1;
  loadContacts();
}

// ═══════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════

function getInitials(f, l) { return (f.charAt(0) + l.charAt(0)).toUpperCase(); }
function esc(str) { if (!str) return ''; const d = document.createElement('div'); d.textContent = str; return d.innerHTML; }
function trackMouse(e, el) { const r = el.getBoundingClientRect(); el.style.setProperty('--mouse-x', `${e.clientX-r.left}px`); el.style.setProperty('--mouse-y', `${e.clientY-r.top}px`); }
function refreshCurrentView() { if (state.currentView==='dashboard') loadDashboard(); else if (state.currentView==='bin') loadBin(); else loadContacts(); }

// ═══════════════════════════════════════════════
// KEYBOARD SHORTCUTS
// ═══════════════════════════════════════════════

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey||e.metaKey) && e.key==='k') { e.preventDefault(); dom.searchInput.focus(); }
  if (e.key==='Escape') {
    if (dom.modalOverlay.classList.contains('active')) closeModal();
    else if (dom.deleteOverlay.classList.contains('active')) closeDeleteModal();
    else if (dom.detailOverlay.classList.contains('active')) closeDetail();
    else if (dom.qrOverlay.classList.contains('active')) closeQR();
  }
});

// ═══════════════════════════════════════════════
// SECURITY — PIN LOGIC
// ═══════════════════════════════════════════════

function initPinLock() {
  const isUnlocked = sessionStorage.getItem('nexora_unlocked') === 'true';
  if (!isUnlocked) {
    dom.pinScreen.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  $$('.num-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.val;
      if (val !== undefined) handlePinInput(val);
    });
  });

  $('#pin-delete').addEventListener('click', () => {
    state.pin = state.pin.slice(0, -1);
    updatePinDots();
  });
}

function handlePinInput(digit) {
  if (state.pin.length >= 4) return;
  state.pin += digit;
  updatePinDots();

  if (state.pin.length === 4) {
    const correctPin = localStorage.getItem('nexora_pin') || '1234';
    if (state.pin === correctPin) {
      unlockApp();
    } else {
      dom.pinDots.classList.add('shake');
      setTimeout(() => {
        dom.pinDots.classList.remove('shake');
        state.pin = '';
        updatePinDots();
      }, 500);
    }
  }
}

function updatePinDots() {
  const dots = $$('.pin-dot');
  dots.forEach((dot, i) => {
    dot.classList.toggle('filled', i < state.pin.length);
  });
}

function unlockApp() {
  sessionStorage.setItem('nexora_unlocked', 'true');
  dom.pinScreen.classList.remove('active');
  document.body.style.overflow = '';
  showToast('Nexora Unlocked', 'success');
}

// ═══════════════════════════════════════════════
// DATA — BACKUP & RESTORE
// ═══════════════════════════════════════════════

async function downloadBackup() {
  try {
    const res = await api('/backup');
    const blob = new Blob([JSON.stringify(res, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexora_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    localStorage.setItem('nexora_last_backup', Date.now());
    updateBackupReminder();
    showToast('Backup downloaded', 'success');
  } catch (err) { showToast('Backup failed', 'error'); }
}

async function handleRestore(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    if (!data.contacts) throw new Error('Invalid backup file');

    const result = await api('/restore', {
      method: 'POST',
      body: JSON.stringify({ contacts: data.contacts })
    });
    
    showToast(result.message, 'success');
    refreshCurrentView();
  } catch (err) {
    showToast('Restore failed: ' + err.message, 'error');
  } finally {
    e.target.value = '';
  }
}

function updateBackupReminder() {
  const last = localStorage.getItem('nexora_last_backup');
  const now = Date.now();
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  
  if (!last || (now - last) > weekMs) {
    dom.backupBanner.classList.remove('hidden');
    $('#backup-banner-text').textContent = last 
      ? `⚠️ No backup in ${Math.floor((now-last)/86400000)} days. Protect your data.` 
      : '⚠️ You have never backed up Nexora. Do it now.';
  } else {
    dom.backupBanner.classList.add('hidden');
  }
}

// ═══════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  // Theme & visuals
  initTheme();
  initStarfield();
  buildAZBar();
  initTagInput();

  // Nav
  dom.navItems.forEach(item => item.addEventListener('click', () => switchView(item.dataset.view)));
  dom.menuToggle.addEventListener('click', () => dom.sidebar.classList.toggle('open'));

  // Search
  dom.searchInput.addEventListener('input', handleSearch);

  // Filter & Sort
  if (dom.filterBar)    dom.filterBar.addEventListener('click', handleCategoryFilter);
  if (dom.sortDropdown) dom.sortDropdown.addEventListener('change', handleSortChange);

  // Buttons
  $('#btn-add-contact').addEventListener('click', openAddModal);
  $('#btn-view-all').addEventListener('click', () => switchView('contacts'));
  dom.themeToggle.addEventListener('click', toggleTheme);

  // Export / Import
  $('#btn-export').addEventListener('click', exportCSV);
  $('#file-import').addEventListener('change', handleImport);

  // Photo upload
  dom.photoCircle.addEventListener('click', () => dom.formPhotoInput.click());
  dom.formPhotoInput.addEventListener('change', handlePhotoUpload);
  dom.photoRemoveBtn.addEventListener('click', (e) => { e.stopPropagation(); resetPhotoUI(); });

  // Form
  dom.contactForm.addEventListener('submit', handleFormSubmit);
  $('#modal-close').addEventListener('click', closeModal);
  $('#btn-cancel-form').addEventListener('click', closeModal);
  dom.modalOverlay.addEventListener('click', (e) => { if (e.target === dom.modalOverlay) closeModal(); });

  // Delete
  $('#btn-cancel-delete').addEventListener('click', closeDeleteModal);
  $('#btn-confirm-delete').addEventListener('click', handleDelete);
  dom.deleteOverlay.addEventListener('click', (e) => { if (e.target === dom.deleteOverlay) closeDeleteModal(); });

  // Detail
  $('#detail-close').addEventListener('click', closeDetail);
  dom.detailOverlay.addEventListener('click', (e) => { if (e.target === dom.detailOverlay) closeDetail(); });

  // Security & Sharing
  initPinLock();
  $('#qr-close').addEventListener('click', closeQR);
  dom.qrOverlay.addEventListener('click', (e) => { if (e.target === dom.qrOverlay) closeQR(); });
  $('#btn-download-qr').addEventListener('click', downloadQR);
  
  // Backup Logic
  $('#btn-banner-backup').addEventListener('click', downloadBackup);
  $('#btn-export').addEventListener('click', downloadBackup); // Add JSON backup to the export button too
  // Note: CSV export is still available via another button if needed, 
  // but for "Professional" we'll favor the full JSON backup.

  // Initial load
  updateBackupReminder();
  loadDashboard();
});

