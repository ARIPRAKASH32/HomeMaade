/**
 * HomeMaade Admin Console (admin.html)
 * Separate sidebar workspace for booking status management,
 * service CRUD management, customer overview, and summary metrics.
 */
(function () {
  'use strict';

  const API = window.HomeMaadeAPI;
  const UI = window.HomeMaadeUI;
  const V = window.HomeMaadeValidate;

  let state = {
    tab: 'overview',
    overview: null,
    bookingFilterStatus: 'all',
    bookingFilterCategory: 'all',
    bookingSearch: '',
    serviceSearch: '',
    customerSearch: ''
  };

  let serviceModal;
  let statusModal;

  const TAB_TITLES = {
    overview: 'Booking overview',
    bookings: 'Manage bookings',
    services: 'Service catalog',
    customers: 'Customers'
  };

  function toggleSidebar(open) {
    const sidebar = document.getElementById('adminSidebar');
    const backdrop = document.getElementById('adminBackdrop');
    if (!sidebar || !backdrop) return;
    sidebar.classList.toggle('open', open);
    backdrop.classList.toggle('show', open);
  }

  function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll('.hm-admin-nav-link[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.querySelectorAll('.js-admin-pane').forEach((pane) => {
      pane.classList.toggle('d-none', pane.dataset.pane !== tab);
    });
    const titleEl = document.getElementById('adminTopbarTitle');
    if (titleEl) titleEl.textContent = TAB_TITLES[tab] || 'Admin console';
    toggleSidebar(false);
  }

  function updateSidebarCounts() {
    if (!state.overview) return;
    const c = state.overview.counts;
    const pendingBadge = document.getElementById('navPendingCount');
    const svcBadge = document.getElementById('navServicesCount');
    const custBadge = document.getElementById('navCustomersCount');
    if (pendingBadge) pendingBadge.textContent = c.pending;
    if (svcBadge) svcBadge.textContent = c.activeServices;
    if (custBadge) custBadge.textContent = c.customers;
  }

  function renderOverview() {
    const d = state.overview;
    if (!d) return;
    const c = d.counts;

    const kpiEl = document.getElementById('adminKpis');
    if (kpiEl) {
      kpiEl.innerHTML = `
        <div class="col-6 col-xl-3">
          <div class="hm-stat-card">
            <div class="hm-stat-label">Total bookings</div>
            <div class="hm-stat-value">${c.totalBookings}</div>
            <div class="hm-stat-note">${c.pending} awaiting confirmation</div>
          </div>
        </div>
        <div class="col-6 col-xl-3">
          <div class="hm-stat-card">
            <div class="hm-stat-label">Registered customers</div>
            <div class="hm-stat-value">${c.customers}</div>
            <div class="hm-stat-note">Active household accounts</div>
          </div>
        </div>
        <div class="col-6 col-xl-3">
          <div class="hm-stat-card">
            <div class="hm-stat-label">Active services</div>
            <div class="hm-stat-value">${c.activeServices}</div>
            <div class="hm-stat-note">Across 4 categories</div>
          </div>
        </div>
        <div class="col-6 col-xl-3">
          <div class="hm-stat-card">
            <div class="hm-stat-label">Projected booking value</div>
            <div class="hm-stat-value">${UI.formatCurrency(d.estimatedValue)}</div>
            <div class="hm-stat-note">Excluding cancelled visits</div>
          </div>
        </div>
      `;
    }

    // Category demand bar chart
    const barsEl = document.getElementById('adminCategoryBars');
    if (barsEl) {
      const maxVal = Math.max(1, ...d.categoryBreakdown.map((b) => b.count));
      barsEl.innerHTML = d.categoryBreakdown.map((item) => {
        const pct = Math.round((item.count / maxVal) * 100);
        const fillClass = item.id === 'childcare' || item.id === 'elderly' ? 'hm-bar-fill--warm' : '';
        return `
          <div class="hm-bar-row">
            <div class="hm-bar-meta">
              <span>${UI.esc(item.name)}</span>
              <strong>${item.count}</strong>
            </div>
            <div class="hm-bar-track">
              <div class="hm-bar-fill ${fillClass}" style="width:${pct}%;"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    // Status distribution summary
    const statusSumEl = document.getElementById('adminStatusSummary');
    if (statusSumEl) {
      const items = [
        { key: 'pending', label: 'Pending', count: c.pending },
        { key: 'confirmed', label: 'Confirmed', count: c.confirmed },
        { key: 'in_progress', label: 'In progress', count: c.inProgress },
        { key: 'completed', label: 'Completed', count: c.completed },
        { key: 'cancelled', label: 'Cancelled', count: c.cancelled }
      ];
      statusSumEl.innerHTML = items.map((s) => `
        <div class="d-flex align-items-center justify-content-between py-2 border-bottom">
          ${UI.statusBadge(s.key)}
          <span class="hm-num fw-semibold">${s.count}</span>
        </div>
      `).join('');
    }

    // Recent bookings needing attention
    const recentBody = document.getElementById('adminRecentBookingsBody');
    if (recentBody) {
      const recent = d.bookings.slice(0, 6);
      if (!recent.length) {
        recentBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">No bookings logged yet.</td></tr>';
      } else {
        recentBody.innerHTML = recent.map((b) => `
          <tr>
            <td><span class="hm-mono">${UI.esc(b.id)}</span></td>
            <td>
              <div class="fw-medium">${UI.esc(b.customerName)}</div>
              <div class="text-muted" style="font-size:12px;">${UI.esc(b.serviceName)}</div>
            </td>
            <td class="hm-num">${UI.esc(UI.formatDate(b.date))}</td>
            <td>${UI.statusBadge(b.status)}</td>
            <td class="text-end">
              <button type="button" class="btn btn-sm btn-hm-outline js-manage-booking" data-id="${UI.esc(b.id)}">Manage</button>
            </td>
          </tr>
        `).join('');
        bindManageButtons(recentBody);
      }
    }
  }

  function renderBookingsTable() {
    const tbody = document.getElementById('adminBookingsBody');
    if (!tbody || !state.overview) return;

    let rows = state.overview.bookings.slice();
    if (state.bookingFilterStatus !== 'all') {
      rows = rows.filter((b) => b.status === state.bookingFilterStatus);
    }
    if (state.bookingFilterCategory !== 'all') {
      rows = rows.filter((b) => b.category === state.bookingFilterCategory);
    }
    if (state.bookingSearch.trim()) {
      const needle = state.bookingSearch.trim().toLowerCase();
      rows = rows.filter((b) =>
        [b.id, b.customerName, b.serviceName, b.phone, b.assignedHelper].join(' ').toLowerCase().includes(needle)
      );
    }

    const countEl = document.getElementById('adminBookingResultCount');
    if (countEl) countEl.textContent = `${rows.length} ${rows.length === 1 ? 'booking' : 'bookings'}`;

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-5">No bookings match the selected filters.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows.map((b) => `
      <tr>
        <td>
          <span class="hm-mono fw-medium">${UI.esc(b.id)}</span>
          ${b.requiresVerification ? '<div class="text-muted" style="font-size:11px;color:var(--hm-warm)!important;">Verification req.</div>' : ''}
        </td>
        <td>
          <div class="fw-medium">${UI.esc(b.customerName)}</div>
          <div class="text-muted hm-num" style="font-size:12px;">${UI.esc(b.phone)}</div>
        </td>
        <td>
          <div class="fw-medium">${UI.esc(b.serviceName)}</div>
          <div class="text-muted" style="font-size:12px;">${UI.esc(UI.categoryLabel(b.category))}</div>
        </td>
        <td class="hm-num">
          <div>${UI.esc(UI.formatDate(b.date))}</div>
          <div class="text-muted" style="font-size:12px;">${UI.esc(UI.formatTime(b.time))} · ${b.duration} hrs</div>
        </td>
        <td style="font-size:13px;color:var(--hm-text-secondary);">${UI.esc(b.assignedHelper || 'Unassigned')}</td>
        <td>
          <select class="form-select hm-status-select js-inline-status" data-id="${UI.esc(b.id)}" aria-label="Status for ${UI.esc(b.id)}">
            ${['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'].map((s) => `
              <option value="${s}" ${b.status === s ? 'selected' : ''}>${UI.STATUS_META[s].label}</option>
            `).join('')}
          </select>
        </td>
        <td class="text-end">
          <div class="d-flex justify-content-end gap-2">
            <button type="button" class="btn btn-sm btn-hm-outline js-manage-booking" data-id="${UI.esc(b.id)}">Details</button>
          </div>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.js-inline-status').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const id = sel.dataset.id;
        const nextStatus = sel.value;
        try {
          await API.bookings.updateStatus(id, nextStatus, `Status updated to ${UI.STATUS_META[nextStatus].label} by admin.`);
          UI.toast(`${id} updated to ${UI.STATUS_META[nextStatus].label}.`, 'success');
          await refreshAll();
        } catch (err) {
          UI.toast(err.message || 'Could not update status.', 'error');
        }
      });
    });

    bindManageButtons(tbody);
  }

  function bindManageButtons(scope) {
    scope.querySelectorAll('.js-manage-booking').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = state.overview.bookings.find((item) => item.id === btn.dataset.id);
        if (!b) return;
        document.getElementById('statusModalBookingId').value = b.id;
        document.getElementById('statusModalTitle').textContent = `Manage ${b.id}`;
        document.getElementById('statusModalMeta').innerHTML = `
          <div class="mb-2"><strong>${UI.esc(b.serviceName)}</strong> for ${UI.esc(b.customerName)}</div>
          <div class="text-muted" style="font-size:13px;">${UI.esc(UI.formatDate(b.date))} at ${UI.esc(UI.formatTime(b.time))} · ${b.duration} hrs · ${UI.formatCurrency(b.estimatedTotal)}</div>
          <div class="text-muted mt-1" style="font-size:13px;">${UI.esc(b.address)}</div>
          ${b.instructions ? `<div class="mt-2 p-2 rounded border" style="font-size:13px;background:var(--hm-surface-subtle);">Note: ${UI.esc(b.instructions)}</div>` : ''}
        `;
        document.getElementById('statusSelect').value = b.status;
        document.getElementById('statusHelperInput').value = b.assignedHelper || '';
        document.getElementById('statusNoteInput').value = '';
        statusModal.show();
      });
    });
  }

  function renderServicesTable() {
    const tbody = document.getElementById('adminServicesBody');
    if (!tbody || !state.overview) return;

    let rows = state.overview.services.slice();
    if (state.serviceSearch.trim()) {
      const needle = state.serviceSearch.trim().toLowerCase();
      rows = rows.filter((s) =>
        [s.name, s.category, s.shortDescription].join(' ').toLowerCase().includes(needle)
      );
    }

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">No services found.</td></tr>';
      return;
    }

    tbody.innerHTML = rows.map((s) => `
      <tr>
        <td>
          <div class="d-flex align-items-center gap-3">
            <img src="${UI.esc(s.image)}" alt="" style="width:44px;height:44px;border-radius:8px;object-fit:cover;">
            <div>
              <div class="fw-medium">${UI.esc(s.name)}</div>
              <div class="text-muted text-truncate" style="font-size:12px;max-width:300px;">${UI.esc(s.shortDescription)}</div>
            </div>
          </div>
        </td>
        <td><span class="hm-cat-tag">${UI.esc(UI.categoryLabel(s.category))}</span></td>
        <td class="hm-num">
          <span class="fw-medium">${UI.formatCurrency(s.price)}</span>
          <div class="text-muted" style="font-size:12px;">${UI.esc(s.unit)}</div>
        </td>
        <td>${s.requiresVerification ? '<span class="hm-notice-inline"><i class="bi bi-shield-check"></i>Required</span>' : '<span class="text-muted" style="font-size:13px;">Standard</span>'}</td>
        <td>
          <span class="hm-status ${s.active !== false ? 'hm-status--confirmed' : 'hm-status--completed'}">
            ${s.active !== false ? 'Active' : 'Paused'}
          </span>
        </td>
        <td class="text-end">
          <div class="d-flex justify-content-end gap-2">
            <button type="button" class="btn btn-sm btn-hm-outline js-edit-service" data-id="${UI.esc(s.id)}">Edit</button>
            <button type="button" class="btn btn-sm btn-hm-soft js-toggle-service" data-id="${UI.esc(s.id)}">${s.active !== false ? 'Pause' : 'Activate'}</button>
          </div>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.js-edit-service').forEach((btn) => {
      btn.addEventListener('click', () => {
        const svc = state.overview.services.find((item) => item.id === btn.dataset.id);
        if (svc) openServiceModal(svc);
      });
    });

    tbody.querySelectorAll('.js-toggle-service').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const svc = state.overview.services.find((item) => item.id === btn.dataset.id);
        if (!svc) return;
        try {
          await API.services.update(svc.id, { active: svc.active === false });
          UI.toast(`${svc.name} ${svc.active === false ? 'activated' : 'paused'}.`, 'info');
          await refreshAll();
        } catch (err) {
          UI.toast(err.message || 'Could not update service.', 'error');
        }
      });
    });
  }

  function renderCustomersTable() {
    const tbody = document.getElementById('adminCustomersBody');
    if (!tbody || !state.overview) return;

    let rows = state.overview.customers.map((c) => ({
      ...c,
      bookingCount: state.overview.bookings.filter((b) => b.customerId === c.id).length
    }));

    if (state.customerSearch.trim()) {
      const needle = state.customerSearch.trim().toLowerCase();
      rows = rows.filter((c) =>
        [c.name, c.email, c.phone, c.city].join(' ').toLowerCase().includes(needle)
      );
    }

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">No matching customers found.</td></tr>';
      return;
    }

    tbody.innerHTML = rows.map((c) => `
      <tr>
        <td>
          <div class="fw-medium">${UI.esc(c.name)}</div>
          <div class="text-muted" style="font-size:12px;">${UI.esc(c.email)}</div>
        </td>
        <td class="hm-num">${UI.esc(c.phone)}</td>
        <td>${UI.esc(c.city)}</td>
        <td class="hm-num">${UI.esc(UI.formatDate(c.joinedDate))}</td>
        <td class="text-end hm-num fw-medium">${c.bookingCount}</td>
      </tr>
    `).join('');
  }

  function openServiceModal(svc) {
    const form = document.getElementById('serviceForm');
    if (!form) return;
    V.clearFormErrors(form);
    form.reset();

    document.getElementById('svcModalTitle').textContent = svc ? `Edit ${svc.name}` : 'Add new service';
    document.getElementById('svcId').value = svc ? svc.id : '';
    document.getElementById('svcName').value = svc ? svc.name : '';
    document.getElementById('svcCategory').value = svc ? svc.category : 'cleaning';
    document.getElementById('svcPrice').value = svc ? svc.price : 450;
    document.getElementById('svcUnit').value = svc ? svc.unit : 'per hour';
    document.getElementById('svcDuration').value = svc ? svc.defaultDuration : 2;
    document.getElementById('svcAvailability').value = svc ? svc.availability : 'Daily, 8:00 AM – 7:00 PM';
    document.getElementById('svcShortDesc').value = svc ? svc.shortDescription : '';
    document.getElementById('svcVerification').checked = svc ? Boolean(svc.requiresVerification) : false;
    document.getElementById('svcActive').checked = svc ? svc.active !== false : true;

    serviceModal.show();
  }

  async function refreshAll() {
    const errWrap = document.getElementById('adminErrorWrap');
    if (errWrap) errWrap.innerHTML = '';

    try {
      state.overview = await API.admin.getOverview();
      updateSidebarCounts();
      renderOverview();
      renderBookingsTable();
      renderServicesTable();
      renderCustomersTable();
    } catch (err) {
      if (errWrap) {
        UI.renderErrorState(errWrap, {
          title: 'Could not load admin workspace',
          message: err.message || 'Please try again.',
          onRetry: refreshAll
        });
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const session = API.auth.getSessionSync();
    if (!session || session.role !== 'admin') return;

    const adminNameEl = document.getElementById('adminTopbarUser');
    const adminInitEl = document.getElementById('adminTopbarInitials');
    if (adminNameEl) adminNameEl.textContent = `${session.name} · Coordinator`;
    if (adminInitEl) adminInitEl.textContent = UI.getInitials(session.name);

    serviceModal = new bootstrap.Modal(document.getElementById('serviceModal'));
    statusModal = new bootstrap.Modal(document.getElementById('bookingStatusModal'));

    // Sidebar navigation
    document.querySelectorAll('.hm-admin-nav-link[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.getElementById('adminMenuToggle')?.addEventListener('click', () => toggleSidebar(true));
    document.getElementById('adminBackdrop')?.addEventListener('click', () => toggleSidebar(false));
    document.getElementById('adminCloseSidebar')?.addEventListener('click', () => toggleSidebar(false));

    // Jump links from overview
    document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.jumpTab));
    });

    // Filters
    document.getElementById('adminBookingStatusFilter')?.addEventListener('change', (e) => {
      state.bookingFilterStatus = e.target.value;
      renderBookingsTable();
    });
    document.getElementById('adminBookingCatFilter')?.addEventListener('change', (e) => {
      state.bookingFilterCategory = e.target.value;
      renderBookingsTable();
    });
    document.getElementById('adminBookingSearch')?.addEventListener('input', (e) => {
      state.bookingSearch = e.target.value;
      renderBookingsTable();
    });
    document.getElementById('adminServiceSearch')?.addEventListener('input', (e) => {
      state.serviceSearch = e.target.value;
      renderServicesTable();
    });
    document.getElementById('adminCustomerSearch')?.addEventListener('input', (e) => {
      state.customerSearch = e.target.value;
      renderCustomersTable();
    });

    // Add service trigger
    document.getElementById('adminAddServiceBtn')?.addEventListener('click', () => openServiceModal(null));

    // Reset demo data trigger
    document.getElementById('adminResetDemoBtn')?.addEventListener('click', async () => {
      const res = await UI.confirmDialog({
        title: 'Reset sample data',
        message: 'Restore the default HomeMaade sample services, bookings, and customer profiles?',
        confirmText: 'Reset data',
        cancelText: 'Cancel'
      });
      if (!res.confirmed) return;
      API.admin.resetDemoData();
      UI.toast('Sample data restored.', 'info');
      await refreshAll();
    });

    // Admin logout
    document.getElementById('adminSignOutBtn')?.addEventListener('click', async () => {
      await API.auth.logout();
      window.location.href = 'index.html';
    });

    // Status update form
    document.getElementById('bookingStatusForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('statusModalBookingId').value;
      const nextStatus = document.getElementById('statusSelect').value;
      const helper = document.getElementById('statusHelperInput').value;
      const note = document.getElementById('statusNoteInput').value;
      const btn = document.getElementById('saveStatusBtn');

      UI.setButtonLoading(btn, true, 'Updating');
      try {
        await API.bookings.updateStatus(id, nextStatus, note, helper);
        statusModal.hide();
        UI.toast(`Booking ${id} updated.`, 'success');
        await refreshAll();
      } catch (err) {
        UI.toast(err.message || 'Unable to update booking.', 'error');
      } finally {
        UI.setButtonLoading(btn, false);
      }
    });

    // Service CRUD form
    const serviceForm = document.getElementById('serviceForm');
    if (serviceForm) {
      V.bindLiveClear(serviceForm);
      serviceForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        V.clearFormErrors(serviceForm);

        const id = document.getElementById('svcId').value;
        const nameEl = document.getElementById('svcName');
        const priceEl = document.getElementById('svcPrice');
        const descEl = document.getElementById('svcShortDesc');
        const btn = document.getElementById('saveServiceBtn');

        let valid = true;
        if (!nameEl.value.trim()) { V.setFieldError(nameEl, 'Service name is required.'); valid = false; }
        if (!Number(priceEl.value) || Number(priceEl.value) < 50) { V.setFieldError(priceEl, 'Enter a valid rate (minimum ₹50).'); valid = false; }
        if (!descEl.value.trim() || descEl.value.trim().length < 10) { V.setFieldError(descEl, 'Provide a clear short description.'); valid = false; }
        if (!valid) return;

        const payload = {
          name: nameEl.value.trim(),
          category: document.getElementById('svcCategory').value,
          price: Number(priceEl.value),
          unit: document.getElementById('svcUnit').value,
          defaultDuration: Number(document.getElementById('svcDuration').value) || 2,
          availability: document.getElementById('svcAvailability').value.trim(),
          shortDescription: descEl.value.trim(),
          requiresVerification: document.getElementById('svcVerification').checked,
          active: document.getElementById('svcActive').checked
        };

        UI.setButtonLoading(btn, true, 'Saving');
        try {
          if (id) {
            await API.services.update(id, payload);
            UI.toast('Service updated.', 'success');
          } else {
            await API.services.create(payload);
            UI.toast('New service added to catalog.', 'success');
          }
          serviceModal.hide();
          await refreshAll();
        } catch (err) {
          UI.toast(err.message || 'Could not save service.', 'error');
        } finally {
          UI.setButtonLoading(btn, false);
        }
      });
    }

    refreshAll();
  });
})();
