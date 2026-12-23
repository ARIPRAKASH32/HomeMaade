/**
 * HomeMaade Customer Dashboard (dashboard.html)
 */
(function () {
  'use strict';

  const API = window.HomeMaadeAPI;
  const UI = window.HomeMaadeUI;

  function ensureUpcomingTableBody() {
    const upcomingWrap = document.getElementById('upcomingBookingsWrap');
    if (!upcomingWrap) return null;
    let body = document.getElementById('upcomingBookingsBody');
    if (!body) {
      upcomingWrap.innerHTML = `
        <div class="hm-table-wrap">
          <div class="table-responsive">
            <table class="table hm-table">
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Service</th>
                  <th>Date &amp; time</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody id="upcomingBookingsBody"></tbody>
            </table>
          </div>
        </div>
      `;
      body = document.getElementById('upcomingBookingsBody');
    }
    return body;
  }

  async function init() {
    const kpiRow = document.getElementById('dashboardKpis');
    const quickBookEl = document.getElementById('quickBookingServices');
    const titleEl = document.getElementById('dashboardTitle');
    const metaEl = document.getElementById('dashboardSubtitle');
    const errWrap = document.getElementById('dashboardErrorWrap');

    if (!kpiRow) return;
    const session = API.auth.getSessionSync();
    if (!session || session.role !== 'customer') return;

    if (errWrap) errWrap.innerHTML = '';
    const upcomingEl = ensureUpcomingTableBody();
    UI.renderTableSkeleton(upcomingEl, 5, 3);

    try {
      const [summary, services] = await Promise.all([
        API.dashboard.getCustomerSummary(),
        API.services.list({ featured: true })
      ]);

      const session = API.auth.getSessionSync();
      const displayName = (session && session.name) || (summary.profile && summary.profile.name) || 'Customer';
      if (titleEl) titleEl.textContent = 'Customer dashboard';
      if (metaEl) metaEl.textContent = `Household overview for ${displayName}`;

      // Render KPI figures
      const c = summary.counts;
      kpiRow.innerHTML = `
        <div class="col-6 col-lg-3">
          <div class="hm-stat-card">
            <div class="hm-stat-label">Total bookings</div>
            <div class="hm-stat-value">${c.total}</div>
            <div class="hm-stat-note">All household requests</div>
          </div>
        </div>
        <div class="col-6 col-lg-3">
          <div class="hm-stat-card">
            <div class="hm-stat-label">Pending bookings</div>
            <div class="hm-stat-value">${c.pending}</div>
            <div class="hm-stat-note">Awaiting confirmation</div>
          </div>
        </div>
        <div class="col-6 col-lg-3">
          <div class="hm-stat-card">
            <div class="hm-stat-label">Confirmed bookings</div>
            <div class="hm-stat-value">${c.confirmed}</div>
            <div class="hm-stat-note">Scheduled &amp; in progress</div>
          </div>
        </div>
        <div class="col-6 col-lg-3">
          <div class="hm-stat-card">
            <div class="hm-stat-label">Completed bookings</div>
            <div class="hm-stat-value">${c.completed}</div>
            <div class="hm-stat-note">Finished home visits</div>
          </div>
        </div>
      `;

      // Render upcoming bookings
      const upcomingWrap = document.getElementById('upcomingBookingsWrap');
      if (!summary.upcoming.length) {
        if (upcomingWrap) {
          UI.renderEmptyState(upcomingWrap, {
            icon: 'bi-calendar2',
            title: 'No upcoming visits scheduled',
            message: 'Request cleaning, cooking, childcare, or elderly care assistance when your household needs a hand.',
            actionHtml: '<a href="services.html" class="btn btn-hm-primary">Browse services</a>'
          });
        }
      } else {
        upcomingEl.innerHTML = summary.upcoming.slice(0, 5).map((b) => `
          <tr>
            <td><span class="hm-mono text-nowrap">${UI.esc(b.id)}</span></td>
            <td>
              <div class="fw-medium">${UI.esc(b.serviceName)}</div>
              <div class="text-muted" style="font-size:12px;">${UI.esc(UI.categoryLabel(b.category))}</div>
            </td>
            <td class="hm-num">
              <div>${UI.esc(UI.formatDate(b.date))}</div>
              <div class="text-muted" style="font-size:12px;">${UI.esc(UI.formatTime(b.time))} · ${b.duration} hrs</div>
            </td>
            <td>${UI.statusBadge(b.status)}</td>
            <td class="text-end">
              ${UI.renderBookingRowActions(b)}
            </td>
          </tr>
        `).join('');

        upcomingEl.querySelectorAll('.js-cancel-booking').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.dataset.bookingId;
            const svcName = btn.dataset.serviceName;
            const res = await UI.confirmDialog({
              title: 'Cancel booking request',
              message: `Cancel your ${svcName} booking (${id})? You can always place a new request later.`,
              confirmText: 'Cancel booking',
              cancelText: 'Keep booking',
              variant: 'danger',
              reasonInput: true,
              reasonLabel: 'Cancellation reason (optional)',
              reasonPlaceholder: 'Schedule change, no longer needed, etc.'
            });
            if (!res.confirmed) return;
            try {
              await API.bookings.cancel(id, res.reason);
              UI.toast(`Booking ${id} cancelled.`, 'info');
              init();
            } catch (err) {
              UI.toast(err.message || 'Could not cancel booking.', 'error');
            }
          });
        });
      }

      // Quick service booking list
      if (quickBookEl) {
        const list = services.slice(0, 4);
        quickBookEl.innerHTML = list.map((s) => `
          <a href="service-details.html?id=${encodeURIComponent(s.id)}" class="d-flex align-items-center gap-3 p-3 border rounded-3 text-decoration-none text-reset hm-card--interactive overflow-hidden" style="background:var(--hm-surface);border-color:var(--hm-border)!important;">
            <img src="${UI.esc(s.image)}" alt="" style="width:56px;height:56px;border-radius:8px;object-fit:cover;flex-shrink:0;">
            <div class="flex-grow-1 min-w-0">
              <div class="fw-medium text-truncate" style="font-size:14px;">${UI.esc(s.name)}</div>
              <div class="text-muted text-truncate" style="font-size:12px;">${UI.formatCurrency(s.price)} ${UI.esc(s.unit)}</div>
            </div>
            <i class="bi bi-chevron-right text-muted flex-shrink-0"></i>
          </a>
        `).join('');
      }

      // Default address preview
      const addrBox = document.getElementById('dashboardDefaultAddress');
      if (addrBox) {
        if (summary.defaultAddress) {
          const a = summary.defaultAddress;
          addrBox.innerHTML = `
            <div class="fw-medium mb-1">${UI.esc(a.label)}</div>
            <div style="font-size:13px;color:var(--hm-text-secondary);">${UI.esc(a.line1)}${a.line2 ? ', ' + UI.esc(a.line2) : ''}<br>${UI.esc(a.city)}${a.pincode ? ' – ' + UI.esc(a.pincode) : ''}</div>
          `;
        } else {
          addrBox.innerHTML = `<div style="font-size:13px;color:var(--hm-text-muted);">No saved address yet. Add one in your profile for faster booking.</div>`;
        }
      }
    } catch (err) {
      const container = document.getElementById('dashboardErrorWrap');
      if (container) {
        UI.renderErrorState(container, {
          title: 'Dashboard could not load',
          message: err.message || 'Please retry in a moment.',
          onRetry: init
        });
      }
      if (upcomingEl) upcomingEl.innerHTML = '';
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
