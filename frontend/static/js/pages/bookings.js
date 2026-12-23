/**
 * HomeMaade Customer Bookings List (bookings.html)
 */
(function () {
  'use strict';

  const API = window.HomeMaadeAPI;
  const UI = window.HomeMaadeUI;

  const state = {
    status: 'all',
    q: ''
  };

  let allBookings = [];
  let tbodyEl;
  let tableWrapEl;
  let stateWrapEl;
  let filterBarEl;
  let searchEl;
  let countEl;

  function renderFilterChips() {
    if (!filterBarEl) return;
    const counts = {
      all: allBookings.length,
      pending: allBookings.filter((b) => b.status === 'pending').length,
      confirmed: allBookings.filter((b) => b.status === 'confirmed').length,
      in_progress: allBookings.filter((b) => b.status === 'in_progress').length,
      completed: allBookings.filter((b) => b.status === 'completed').length,
      cancelled: allBookings.filter((b) => b.status === 'cancelled').length
    };

    const tabs = [
      { id: 'all', label: 'All' },
      { id: 'pending', label: 'Pending' },
      { id: 'confirmed', label: 'Confirmed' },
      { id: 'in_progress', label: 'In progress' },
      { id: 'completed', label: 'Completed' },
      { id: 'cancelled', label: 'Cancelled' }
    ];

    filterBarEl.innerHTML = tabs.map((t) => `
      <button type="button" class="hm-chip ${state.status === t.id ? 'active' : ''}" data-status="${t.id}">
        <span>${t.label}</span>
        <span class="hm-chip-count">${counts[t.id] || 0}</span>
      </button>
    `).join('');

    filterBarEl.querySelectorAll('.hm-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.status = btn.dataset.status;
        const url = new URL(window.location.href);
        if (state.status !== 'all') url.searchParams.set('status', state.status);
        else url.searchParams.delete('status');
        window.history.replaceState({}, '', url);
        renderFilterChips();
        renderRows();
      });
    });
  }

  function renderRows() {
    let items = allBookings.slice();
    if (state.status !== 'all') {
      items = items.filter((b) => b.status === state.status);
    }
    if (state.q.trim()) {
      const needle = state.q.trim().toLowerCase();
      items = items.filter((b) =>
        [b.id, b.serviceName, b.address, b.status].join(' ').toLowerCase().includes(needle)
      );
    }

    if (countEl) {
      countEl.textContent = `${items.length} ${items.length === 1 ? 'booking' : 'bookings'}`;
    }

    if (!items.length) {
      if (tableWrapEl) tableWrapEl.classList.add('d-none');
      if (stateWrapEl) {
        stateWrapEl.classList.remove('d-none');
        UI.renderEmptyState(stateWrapEl, {
          icon: 'bi-calendar-x',
          title: state.q || state.status !== 'all' ? 'No bookings match this filter' : 'No bookings yet',
          message: state.q || state.status !== 'all'
            ? 'Try selecting a different status tab or clearing your search.'
            : 'When you request cleaning, cooking, childcare, or elderly care, your bookings will appear here.',
          actionHtml: state.q || state.status !== 'all'
            ? '<button type="button" class="btn btn-hm-outline" id="resetBookingsFilterBtn">Show all bookings</button>'
            : '<a href="services.html" class="btn btn-hm-primary">Explore services</a>'
        });
        const btn = document.getElementById('resetBookingsFilterBtn');
        if (btn) {
          btn.addEventListener('click', () => {
            state.status = 'all';
            state.q = '';
            if (searchEl) searchEl.value = '';
            renderFilterChips();
            renderRows();
          });
        }
      }
      return;
    }

    if (stateWrapEl) stateWrapEl.classList.add('d-none');
    if (tableWrapEl) tableWrapEl.classList.remove('d-none');

    tbodyEl.innerHTML = items.map((b) => `
      <tr>
        <td>
          <a href="booking-details.html?id=${encodeURIComponent(b.id)}" class="hm-mono text-decoration-none fw-medium" style="color:var(--hm-primary);">${UI.esc(b.id)}</a>
        </td>
        <td>
          <div class="fw-medium">${UI.esc(b.serviceName)}</div>
          <div class="text-muted" style="font-size:12px;">${UI.esc(UI.categoryLabel(b.category))}</div>
        </td>
        <td class="hm-num">${UI.esc(UI.formatDate(b.date))}</td>
        <td class="hm-num">
          <div>${UI.esc(UI.formatTime(b.time))}</div>
          <div class="text-muted" style="font-size:12px;">${b.duration} hrs</div>
        </td>
        <td>${UI.statusBadge(b.status)}</td>
        <td class="text-end">${UI.renderBookingRowActions(b)}</td>
      </tr>
    `).join('');

    tbodyEl.querySelectorAll('.js-cancel-booking').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.bookingId;
        const name = btn.dataset.serviceName;
        const res = await UI.confirmDialog({
          title: 'Cancel booking',
          message: `Are you sure you want to cancel "${name}" (${id})?`,
          confirmText: 'Cancel booking',
          cancelText: 'Keep booking',
          variant: 'danger',
          reasonInput: true,
          reasonLabel: 'Cancellation reason (optional)',
          reasonPlaceholder: 'Let us know if plans changed'
        });
        if (!res.confirmed) return;
        try {
          await API.bookings.cancel(id, res.reason);
          UI.toast(`Booking ${id} has been cancelled.`, 'info');
          await loadBookings();
        } catch (err) {
          UI.toast(err.message || 'Could not cancel booking.', 'error');
        }
      });
    });
  }

  async function loadBookings() {
    if (stateWrapEl) stateWrapEl.classList.add('d-none');
    if (tableWrapEl) tableWrapEl.classList.remove('d-none');
    UI.renderTableSkeleton(tbodyEl, 6, 4);

    try {
      allBookings = await API.bookings.list();
      renderFilterChips();
      renderRows();
    } catch (err) {
      if (tableWrapEl) tableWrapEl.classList.add('d-none');
      if (stateWrapEl) {
        stateWrapEl.classList.remove('d-none');
        UI.renderErrorState(stateWrapEl, {
          title: 'Unable to load your bookings',
          message: err.message || 'Please try again.',
          onRetry: loadBookings
        });
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    tbodyEl = document.getElementById('bookingsTableBody');
    tableWrapEl = document.getElementById('bookingsTableWrap');
    stateWrapEl = document.getElementById('bookingsStateWrap');
    filterBarEl = document.getElementById('bookingsStatusFilter');
    searchEl = document.getElementById('bookingsSearchInput');
    countEl = document.getElementById('bookingsCountLabel');

    if (!tbodyEl) return;
    const session = API.auth.getSessionSync();
    if (!session || session.role !== 'customer') return;

    const initialStatus = UI.getQueryParam('status');
    if (initialStatus && ['all', 'pending', 'confirmed', 'in_progress', 'completed', 'cancelled'].includes(initialStatus)) {
      state.status = initialStatus;
    }

    if (searchEl) {
      searchEl.addEventListener('input', () => {
        state.q = searchEl.value;
        renderRows();
      });
    }

    loadBookings();
  });
})();
