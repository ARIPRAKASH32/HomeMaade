/**
 * HomeMaade Shared UI Helpers
 * Reusable formatting, status badges, loading/empty/error states,
 * confirmation modals, toast notifications, and navigation hydration.
 */
(function (global) {
  'use strict';

  const cfg = global.HOMEMAADE_CONFIG || { CURRENCY_SYMBOL: '₹' };

  const STATUS_META = {
    pending: { label: 'Pending', css: 'hm-status--pending', icon: 'bi-clock' },
    confirmed: { label: 'Confirmed', css: 'hm-status--confirmed', icon: 'bi-check-lg' },
    in_progress: { label: 'In progress', css: 'hm-status--in_progress', icon: 'bi-arrow-repeat' },
    completed: { label: 'Completed', css: 'hm-status--completed', icon: 'bi-check2-all' },
    cancelled: { label: 'Cancelled', css: 'hm-status--cancelled', icon: 'bi-x-lg' }
  };

  const CATEGORY_LABELS = {
    cleaning: 'Home Cleaning',
    cooking: 'Cooking Assistance',
    childcare: 'Childcare Assistance',
    elderly: 'Elderly Care Assistance'
  };

  function esc(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCurrency(amount) {
    const num = Math.round(Number(amount) || 0);
    return (cfg.CURRENCY_SYMBOL || '₹') + num.toLocaleString('en-IN');
  }

  function formatDate(isoDate) {
    if (!isoDate) return '—';
    const parts = String(isoDate).split('-');
    if (parts.length !== 3) return isoDate;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  function formatDateTime(isoDateTime) {
    if (!isoDateTime) return '—';
    const d = new Date(isoDateTime);
    if (isNaN(d.getTime())) return isoDateTime;
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  function formatTime(time24) {
    if (!time24 || !String(time24).includes(':')) return time24 || '—';
    const [hStr, mStr] = String(time24).split(':');
    let h = Number(hStr);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${mStr} ${ampm}`;
  }

  function statusBadge(status) {
    const meta = STATUS_META[status] || { label: status || 'Unknown', css: 'hm-status--completed', icon: 'bi-dash' };
    return `<span class="hm-status ${meta.css}"><span class="hm-status-icon" aria-hidden="true"><i class="bi ${meta.icon}"></i></span><span>${esc(meta.label)}</span></span>`;
  }

  function categoryLabel(catId) {
    return CATEGORY_LABELS[catId] || catId || 'Household Service';
  }

  function getInitials(name) {
    const parts = String(name || 'HM').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getQueryParam(key) {
    return new URLSearchParams(global.location.search).get(key);
  }

  /* ------------------------------------------------------------------------
     Uiverse.io Animated Pill Button Enhancement
     From Uiverse.io by Creatlydev - https://uiverse.io/Creatlydev/silly-cat-86
     MIT License, Copyright (c) Creatlydev (Samir Yangua Ruiz)
     ------------------------------------------------------------------------ */
  const UIV_BTN_SELECTOR = '.btn-hm-primary, .btn-hm-soft, .btn-hm-outline, .btn-hm-danger-outline, .btn-hm-danger';
  const UIV_ICON_HTML = `
    <span class="hm-uiv-btn__icon-wrapper" aria-hidden="true">
      <svg viewBox="0 0 14 15" fill="none" xmlns="http://www.w3.org/2000/svg" class="hm-uiv-btn__icon-svg" width="9">
        <path d="M13.376 11.552l-.264-10.44-10.44-.24.024 2.28 6.96-.048L.2 12.56l1.488 1.488 9.432-9.432-.048 6.912 2.304.024z" fill="currentColor"></path>
      </svg>
      <svg viewBox="0 0 14 15" fill="none" xmlns="http://www.w3.org/2000/svg" class="hm-uiv-btn__icon-svg hm-uiv-btn__icon-svg--copy" width="9">
        <path d="M13.376 11.552l-.264-10.44-10.44-.24.024 2.28 6.96-.048L.2 12.56l1.488 1.488 9.432-9.432-.048 6.912 2.304.024z" fill="currentColor"></path>
      </svg>
    </span>
  `;

  // Apply the animated Uiverse arrow badge only where directional navigation/CTAs make sense.
  // Simple action/utility/destructive buttons (Cancel, Save, Edit, Pause, Delete, Print, Close, Reset, etc.) stay clean pills without arrows.
  const UIV_ARROW_INCLUDE_RE = /^(browse|explore|view\s|view\s*&|new\s+booking|request\s|book\s+this|go\s+to|open\s+admin|create\s+account|create\s+customer|log\s+in\s+to\s+book|manage\s+all|review\s+my|return\s+to|back\s+to|see\s+all)/i;
  const UIV_ARROW_EXCLUDE_RE = /^(cancel|delete|remove|pause|activate|edit|save|update|close|reset|keep|print|send\s+reset|sign\s+in|customer\s+demo|admin\s+demo|add\s+|set\s+as|details|manage$)/i;

  function shouldAddArrowBadge(btn) {
    if (btn.dataset.uivArrow === 'true') return true;
    if (btn.dataset.uivArrow === 'false') return false;
    const text = (btn.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) return false;
    if (UIV_ARROW_EXCLUDE_RE.test(text)) return false;
    return UIV_ARROW_INCLUDE_RE.test(text);
  }

  function enhanceButtons(root = document) {
    if (!root || !root.querySelectorAll) return;
    const candidates = root.matches && root.matches(UIV_BTN_SELECTOR)
      ? [root]
      : Array.from(root.querySelectorAll(UIV_BTN_SELECTOR));

    candidates.forEach((btn) => {
      if (btn.classList.contains('hm-uiv-btn')) return;
      if (btn.closest('.input-group')) return;
      if (btn.id === 'adminMenuToggle') return;
      if (!btn.textContent || !btn.textContent.trim()) return;
      if (!shouldAddArrowBadge(btn)) return;

      // Remove redundant arrow or plus icons so only the animated arrow badge shows
      btn.querySelectorAll('i.bi-arrow-right, i.bi-plus-lg').forEach((icon) => icon.remove());

      btn.classList.add('hm-uiv-btn');
      btn.insertAdjacentHTML('afterbegin', UIV_ICON_HTML);
    });
  }

  let buttonObserver = null;
  function startButtonObserver() {
    if (buttonObserver || !global.MutationObserver) return;
    buttonObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType === 1) {
            enhanceButtons(node);
          }
        }
      }
    });
    buttonObserver.observe(document.body, { childList: true, subtree: true });
  }

  function setButtonLoading(btn, isLoading, loadingText) {
    if (!btn) return;
    if (isLoading) {
      if (!btn.dataset.originalHtml) {
        btn.dataset.originalHtml = btn.innerHTML;
      }
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span><span>${esc(loadingText || 'Please wait')}</span>`;
    } else {
      btn.disabled = false;
      if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
        delete btn.dataset.originalHtml;
        enhanceButtons(btn);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Toasts
     ------------------------------------------------------------------------ */
  function ensureToastContainer() {
    let container = document.getElementById('hmToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'hmToastContainer';
      container.className = 'hm-toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    return container;
  }

  function toast(message, type = 'success') {
    const container = ensureToastContainer();
    const icons = {
      success: 'bi-check-circle-fill',
      error: 'bi-exclamation-circle-fill',
      info: 'bi-info-circle-fill'
    };
    const el = document.createElement('div');
    el.className = `hm-toast hm-toast--${type}`;
    el.setAttribute('role', 'status');
    el.innerHTML = `
      <i class="bi ${icons[type] || icons.info} mt-1"></i>
      <div class="flex-grow-1">${esc(message)}</div>
      <button type="button" class="btn-close btn-sm ms-2" aria-label="Close" style="font-size:10px;opacity:0.65;"></button>
    `;
    const closeBtn = el.querySelector('button');
    const remove = () => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 150ms ease';
      setTimeout(() => el.remove(), 160);
    };
    closeBtn.addEventListener('click', remove);
    container.appendChild(el);
    setTimeout(remove, 4200);
  }

  /* ------------------------------------------------------------------------
     Reusable Confirmation Modal
     ------------------------------------------------------------------------ */
  function confirmDialog(options = {}) {
    return new Promise((resolve) => {
      const existing = document.getElementById('hmConfirmModal');
      if (existing) existing.remove();

      const modalEl = document.createElement('div');
      modalEl.className = 'modal fade';
      modalEl.id = 'hmConfirmModal';
      modalEl.tabIndex = -1;
      modalEl.setAttribute('aria-labelledby', 'hmConfirmTitle');
      modalEl.setAttribute('aria-hidden', 'true');

      const confirmClass = options.variant === 'danger' ? 'btn-hm-danger' : 'btn-hm-primary';
      const inputHtml = options.reasonInput
        ? `<div class="mt-3">
             <label for="hmConfirmReason" class="form-label">${esc(options.reasonLabel || 'Reason (optional)')}</label>
             <textarea id="hmConfirmReason" class="form-control" rows="2" placeholder="${esc(options.reasonPlaceholder || 'Share a brief reason')}"></textarea>
           </div>`
        : '';

      modalEl.innerHTML = `
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title" id="hmConfirmTitle">${esc(options.title || 'Please confirm')}</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
              <p class="mb-0">${esc(options.message || 'Are you sure you want to continue?')}</p>
              ${inputHtml}
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-hm-outline" data-bs-dismiss="modal">${esc(options.cancelText || 'Keep as is')}</button>
              <button type="button" class="btn ${confirmClass}" id="hmConfirmAcceptBtn">${esc(options.confirmText || 'Confirm')}</button>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(modalEl);
      const bsModal = new bootstrap.Modal(modalEl);
      let resolved = false;

      modalEl.querySelector('#hmConfirmAcceptBtn').addEventListener('click', () => {
        resolved = true;
        const reasonEl = modalEl.querySelector('#hmConfirmReason');
        bsModal.hide();
        resolve({ confirmed: true, reason: reasonEl ? reasonEl.value.trim() : '' });
      });

      modalEl.addEventListener('hidden.bs.modal', () => {
        modalEl.remove();
        if (!resolved) resolve({ confirmed: false, reason: '' });
      });

      bsModal.show();
    });
  }

  /* ------------------------------------------------------------------------
     Loading / Empty / Error State Renderers
     ------------------------------------------------------------------------ */
  function renderCardSkeletons(container, count = 6) {
    if (!container) return;
    let html = '';
    for (let i = 0; i < count; i++) {
      html += `
        <div class="col-md-6 col-lg-4">
          <div class="hm-service-card">
            <div class="hm-skeleton" style="aspect-ratio:16/10;border-radius:0;"></div>
            <div class="hm-service-body">
              <div class="hm-skeleton mb-2" style="height:18px;width:40%;"></div>
              <div class="hm-skeleton mb-2" style="height:22px;width:72%;"></div>
              <div class="hm-skeleton mb-3" style="height:14px;width:95%;"></div>
              <div class="hm-skeleton mt-auto" style="height:36px;width:100%;"></div>
            </div>
          </div>
        </div>
      `;
    }
    container.innerHTML = html;
  }

  function renderTableSkeleton(tbody, cols = 6, rows = 4) {
    if (!tbody) return;
    let html = '';
    for (let r = 0; r < rows; r++) {
      html += '<tr>';
      for (let c = 0; c < cols; c++) {
        html += `<td><div class="hm-skeleton" style="height:16px;width:${c === 0 ? 70 : 85}%;"></div></td>`;
      }
      html += '</tr>';
    }
    tbody.innerHTML = html;
  }

  function renderEmptyState(container, { icon = 'bi-inbox', title = 'Nothing here yet', message = '', actionHtml = '' } = {}) {
    if (!container) return;
    container.innerHTML = `
      <div class="hm-state-box">
        <div class="hm-state-icon"><i class="bi ${esc(icon)}"></i></div>
        <h4 class="h5 mb-2">${esc(title)}</h4>
        ${message ? `<p class="mb-3 mx-auto" style="max-width:44ch;">${esc(message)}</p>` : ''}
        ${actionHtml || ''}
      </div>
    `;
  }

  function renderErrorState(container, { title = 'Unable to load content', message = 'Something went wrong while fetching your data. Please try again.', onRetry = null } = {}) {
    if (!container) return;
    const btnId = 'hmRetryBtn_' + Math.random().toString(36).slice(2, 7);
    container.innerHTML = `
      <div class="hm-state-box hm-state-box--error" role="alert">
        <div class="hm-state-icon"><i class="bi bi-exclamation-triangle"></i></div>
        <h4 class="h5 mb-2">${esc(title)}</h4>
        <p class="mb-3 mx-auto" style="max-width:44ch;">${esc(message)}</p>
        ${onRetry ? `<button type="button" class="btn btn-hm-outline" id="${btnId}"><i class="bi bi-arrow-clockwise"></i><span>Try again</span></button>` : ''}
      </div>
    `;
    if (onRetry) {
      const btn = container.querySelector('#' + btnId);
      if (btn) btn.addEventListener('click', onRetry);
    }
  }

  /* ------------------------------------------------------------------------
     Role-Based Access Control (Route Guard)
     ------------------------------------------------------------------------ */
  const NOTICE_MESSAGES = {
    login_required: 'Please sign in to access your customer area.',
    admin_required: 'Please sign in with an administrator account to open the admin console.',
    admin_denied: 'The admin console is restricted to administrator accounts.',
    customer_only: 'Customer dashboard pages are for customer accounts. Returned to admin console.'
  };

  function currentPageWithQuery() {
    const file = (global.location.pathname.split('/').pop() || 'index.html');
    return file + (global.location.search || '');
  }

  function enforcePageAccess() {
    const body = document.body;
    if (!body || !global.HomeMaadeAPI) return true;
    const access = body.dataset.access || 'public';
    const session = global.HomeMaadeAPI.auth.getSessionSync();

    if (access === 'guest-only' && session) {
      global.location.replace(session.role === 'admin' ? 'admin.html' : 'dashboard.html');
      return false;
    }

    if (access === 'customer') {
      if (!session) {
        global.location.replace(`login.html?next=${encodeURIComponent(currentPageWithQuery())}&notice=login_required`);
        return false;
      }
      if (session.role === 'admin') {
        global.location.replace('admin.html?notice=customer_only');
        return false;
      }
    }

    if (access === 'admin') {
      if (!session) {
        global.location.replace('login.html?next=admin.html&notice=admin_required');
        return false;
      }
      if (session.role !== 'admin') {
        global.location.replace('dashboard.html?notice=admin_denied');
        return false;
      }
    }

    document.documentElement.classList.remove('hm-auth-checking');
    return true;
  }

  function showPendingNotice() {
    const noticeKey = getQueryParam('notice');
    if (noticeKey && NOTICE_MESSAGES[noticeKey]) {
      toast(NOTICE_MESSAGES[noticeKey], 'info');
      const url = new URL(global.location.href);
      url.searchParams.delete('notice');
      global.history.replaceState({}, '', url);
    }
  }

  /* ------------------------------------------------------------------------
     Shared Navbar & Footer Hydration (strictly role-based visibility)
     ------------------------------------------------------------------------ */
  function hydrateNavbar() {
    const navList = document.getElementById('hmNavLinks');
    const authSlot = document.getElementById('hmNavAuth');
    const footerAccountCol = document.getElementById('hmFooterRoleCol');
    const footerCtaBtn = document.getElementById('hmLandingSecondaryCta');
    const session = global.HomeMaadeAPI ? global.HomeMaadeAPI.auth.getSessionSync() : null;
    const isIndex = (global.location.pathname.split('/').pop() || 'index.html').toLowerCase() === 'index.html';

    if (navList) {
      let links = [];
      if (!session) {
        // Strictly public links only
        links = [
          { href: 'index.html', label: 'Home' },
          { href: 'services.html', label: 'Services' },
          { href: isIndex ? '#how-it-works' : 'index.html#how-it-works', label: 'How it works' },
          { href: isIndex ? '#safety' : 'index.html#safety', label: 'Safety' }
        ];
      } else if (session.role === 'admin') {
        // Admin previewing storefront sees only storefront + link back to console
        links = [
          { href: 'index.html', label: 'Home' },
          { href: 'services.html', label: 'Services' }
        ];
      } else {
        // Logged-in customer links
        links = [
          { href: 'index.html', label: 'Home' },
          { href: 'services.html', label: 'Services' },
          { href: 'dashboard.html', label: 'Dashboard' },
          { href: 'bookings.html', label: 'My bookings' },
          { href: 'profile.html', label: 'Profile' }
        ];
      }

      navList.innerHTML = links.map((l) => `
        <li class="nav-item"><a class="nav-link" href="${esc(l.href)}">${esc(l.label)}</a></li>
      `).join('');
    }

    if (footerAccountCol) {
      if (!session) {
        footerAccountCol.innerHTML = `
          <div class="hm-footer-heading">Account</div>
          <ul class="hm-footer-links">
            <li><a href="login.html">Log in</a></li>
            <li><a href="register.html">Create account</a></li>
            <li><a href="services.html">Browse services</a></li>
          </ul>
        `;
      } else if (session.role === 'admin') {
        footerAccountCol.innerHTML = `
          <div class="hm-footer-heading">Workspace</div>
          <ul class="hm-footer-links">
            <li><a href="admin.html">Admin console</a></li>
            <li><a href="services.html">Preview catalog</a></li>
          </ul>
        `;
      } else {
        footerAccountCol.innerHTML = `
          <div class="hm-footer-heading">Customer</div>
          <ul class="hm-footer-links">
            <li><a href="dashboard.html">Dashboard</a></li>
            <li><a href="bookings.html">My bookings</a></li>
            <li><a href="profile.html">Profile &amp; addresses</a></li>
          </ul>
        `;
      }
    }

    if (footerCtaBtn && session) {
      if (session.role === 'admin') {
        footerCtaBtn.href = 'admin.html';
        footerCtaBtn.textContent = 'Open admin console';
      } else {
        footerCtaBtn.href = 'dashboard.html';
        footerCtaBtn.textContent = 'Go to dashboard';
      }
    }

    if (authSlot && global.HomeMaadeAPI) {
      if (session) {
        const isAdmin = session.role === 'admin';
        const initials = getInitials(session.name);
        authSlot.innerHTML = `
          ${isAdmin ? '<a href="admin.html" class="btn btn-sm btn-hm-soft"><i class="bi bi-sliders"></i><span>Admin console</span></a>' : ''}
          <div class="dropdown">
            <button class="hm-avatar-btn dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
              <span class="hm-avatar-initials">${esc(initials)}</span>
              <span class="d-none d-xl-inline">${esc(session.name.split(' ')[0])}</span>
            </button>
            <ul class="dropdown-menu dropdown-menu-end mt-2">
              <li class="px-3 py-2 border-bottom mb-1">
                <div class="fw-semibold" style="font-size:14px;">${esc(session.name)}</div>
                <div class="text-muted" style="font-size:12px;">${esc(session.email)} · ${isAdmin ? 'Admin' : 'Customer'}</div>
              </li>
              ${isAdmin
                ? `<li><a class="dropdown-item" href="admin.html"><i class="bi bi-sliders"></i>Admin console</a></li>`
                : `<li><a class="dropdown-item" href="dashboard.html"><i class="bi bi-grid"></i>Dashboard</a></li>
                   <li><a class="dropdown-item" href="bookings.html"><i class="bi bi-calendar2-check"></i>My bookings</a></li>
                   <li><a class="dropdown-item" href="profile.html"><i class="bi bi-person"></i>Profile &amp; addresses</a></li>`}
              <li><hr class="dropdown-divider my-1"></li>
              <li><button type="button" class="dropdown-item text-danger" id="hmLogoutBtn"><i class="bi bi-box-arrow-right"></i>Sign out</button></li>
            </ul>
          </div>
        `;
        const logoutBtn = authSlot.querySelector('#hmLogoutBtn');
        if (logoutBtn) {
          logoutBtn.addEventListener('click', async () => {
            await global.HomeMaadeAPI.auth.logout();
            toast('You have been signed out.', 'info');
            setTimeout(() => {
              global.location.href = 'index.html';
            }, 350);
          });
        }
      } else {
        authSlot.innerHTML = `
          <a href="login.html" class="btn btn-hm-ghost">Log in</a>
          <a href="register.html" class="btn btn-hm-primary">Create account</a>
        `;
      }
    }

    // Active nav highlight based on current filename
    const current = (global.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('.hm-navbar .nav-link').forEach((link) => {
      const rawHref = (link.getAttribute('href') || '');
      if (rawHref.includes('#')) return;
      const href = rawHref.split('?')[0].toLowerCase();
      if (href === current || (current === 'service-details.html' && href === 'services.html') || (current === 'booking-details.html' && href === 'bookings.html')) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      }
    });
  }

  function renderBookingRowActions(booking) {
    const canCancel = (cfg.CANCELLATION_ALLOWED_STATUSES || ['pending', 'confirmed']).includes(booking.status);
    return `
      <div class="d-flex align-items-center justify-content-end gap-2 flex-nowrap">
        <a href="booking-details.html?id=${encodeURIComponent(booking.id)}" class="btn btn-sm btn-hm-outline text-nowrap">View details</a>
        ${canCancel ? `<button type="button" class="btn btn-sm btn-hm-danger-outline text-nowrap js-cancel-booking" data-booking-id="${esc(booking.id)}" data-service-name="${esc(booking.serviceName)}">Cancel</button>` : ''}
      </div>
    `;
  }

  function initBackToTop() {
    const access = document.body ? document.body.dataset.access : '';
    if (access === 'guest-only') return;
    if (document.getElementById('hmBackToTop')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'hmBackToTop';
    btn.className = 'hm-back-to-top';
    btn.setAttribute('aria-label', 'Back to top');
    btn.setAttribute('title', 'Back to top');
    btn.innerHTML = '<i class="bi bi-arrow-up"></i>';
    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.body.appendChild(btn);
    window.addEventListener('scroll', () => {
      btn.classList.toggle('show', window.scrollY > 420);
    }, { passive: true });
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!enforcePageAccess()) return;
    hydrateNavbar();
    enhanceButtons(document);
    startButtonObserver();
    initBackToTop();
    showPendingNotice();
    const yearEl = document.getElementById('hmYear');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  });

  global.HomeMaadeUI = {
    STATUS_META,
    CATEGORY_LABELS,
    esc,
    formatCurrency,
    formatDate,
    formatDateTime,
    formatTime,
    statusBadge,
    categoryLabel,
    getInitials,
    getQueryParam,
    enhanceButtons,
    setButtonLoading,
    toast,
    confirmDialog,
    renderCardSkeletons,
    renderTableSkeleton,
    renderEmptyState,
    renderErrorState,
    enforcePageAccess,
    hydrateNavbar,
    renderBookingRowActions
  };
})(window);
