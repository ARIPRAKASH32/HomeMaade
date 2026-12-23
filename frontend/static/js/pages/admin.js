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

  function switchTab(tab, updateUrl = true) {
    if (!TAB_TITLES[tab]) tab = 'overview';
    state.tab = tab;
    document.querySelectorAll('.hm-admin-nav-link[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.querySelectorAll('.js-admin-pane').forEach((pane) => {
      pane.classList.toggle('d-none', pane.dataset.pane !== tab);
    });
    const titleEl = document.getElementById('adminTopbarTitle');
    if (titleEl) titleEl.textContent = TAB_TITLES[tab] || 'Admin console';
    if (updateUrl) {
      const url = new URL(window.location.href);
      if (tab === 'overview') url.searchParams.delete('tab');
      else url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url);
    }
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

  /* ------------------------------------------------------------------------
     Interactive 3D / Flat Category Donut (inspired by Bencho Budget Donut)
     Pure SVG + Vanilla JS with smooth tilt morph and slice selection
     ------------------------------------------------------------------------ */
  const DONUT_PALETTE = {
    cleaning:  { top: '#558f74', wall: '#3f7059', short: 'Cleaning' },
    cooking:   { top: '#7db097', wall: '#5c8c75', short: 'Cooking' },
    childcare: { top: '#e0a067', wall: '#b87e4b', short: 'Childcare' },
    elderly:   { top: '#cf7a5b', wall: '#a35b41', short: 'Elderly Care' }
  };

  const donutState = {
    mode: '3d',         // '3d' | 'flat'
    tilt: 1,            // 1 = 3D extruded, 0 = flat 2D
    targetTilt: 1,
    selectedId: null,
    items: [],
    total: 0,
    rafId: null
  };

  function donutPt(cx, cy, rad, angle, sy, dy = 0) {
    return [cx + Math.cos(angle) * rad, cy + Math.sin(angle) * rad * sy + dy];
  }

  function donutArcCmd(rx, ry, large, sweep, x, y) {
    return `A ${rx.toFixed(2)} ${ry.toFixed(2)} 0 ${large ? 1 : 0} ${sweep ? 1 : 0} ${x.toFixed(2)} ${y.toFixed(2)}`;
  }

  function buildTopPath(cx, cy, rOuter, rInner, a0, a1, sy) {
    const large = (a1 - a0) > Math.PI;
    const [ox0, oy0] = donutPt(cx, cy, rOuter, a0, sy);
    const [ox1, oy1] = donutPt(cx, cy, rOuter, a1, sy);
    const [ix1, iy1] = donutPt(cx, cy, rInner, a1, sy);
    const [ix0, iy0] = donutPt(cx, cy, rInner, a0, sy);
    return [
      `M ${ox0.toFixed(2)} ${oy0.toFixed(2)}`,
      donutArcCmd(rOuter, rOuter * sy, large, true, ox1, oy1),
      `L ${ix1.toFixed(2)} ${iy1.toFixed(2)}`,
      donutArcCmd(rInner, rInner * sy, large, false, ix0, iy0),
      'Z'
    ].join(' ');
  }

  function intersectRanges(a0, a1, b0, b1) {
    const out = [];
    for (const shift of [-Math.PI * 2, 0, Math.PI * 2]) {
      const s = Math.max(a0, b0 + shift);
      const e = Math.min(a1, b1 + shift);
      if (e - s > 0.005) out.push([s, e]);
    }
    return out;
  }

  function buildRibbonPath(cx, cy, rad, s, e, sy, depth, sweepTop) {
    const large = (e - s) > Math.PI;
    const [tx0, ty0] = donutPt(cx, cy, rad, s, sy, 0);
    const [tx1, ty1] = donutPt(cx, cy, rad, e, sy, 0);
    const [bx1, by1] = donutPt(cx, cy, rad, e, sy, depth);
    const [bx0, by0] = donutPt(cx, cy, rad, s, sy, depth);
    return [
      `M ${tx0.toFixed(2)} ${ty0.toFixed(2)}`,
      donutArcCmd(rad, rad * sy, large, sweepTop, tx1, ty1),
      `L ${bx1.toFixed(2)} ${by1.toFixed(2)}`,
      donutArcCmd(rad, rad * sy, large, !sweepTop, bx0, by0),
      'Z'
    ].join(' ');
  }

  function buildSideCutPath(cx, cy, rOuter, rInner, angle, sy, depth) {
    const [ox, oy] = donutPt(cx, cy, rOuter, angle, sy, 0);
    const [ix, iy] = donutPt(cx, cy, rInner, angle, sy, 0);
    const [ibx, iby] = donutPt(cx, cy, rInner, angle, sy, depth);
    const [obx, oby] = donutPt(cx, cy, rOuter, angle, sy, depth);
    return `M ${ox.toFixed(2)} ${oy.toFixed(2)} L ${ix.toFixed(2)} ${iy.toFixed(2)} L ${ibx.toFixed(2)} ${iby.toFixed(2)} L ${obx.toFixed(2)} ${oby.toFixed(2)} Z`;
  }

  function renderDonutFrame() {
    const svg = document.getElementById('hmDonutSvg');
    const centerBtn = document.getElementById('hmDonutCenter');
    const centerVal = document.getElementById('hmDonutCenterValue');
    const centerLbl = document.getElementById('hmDonutCenterLabel');
    if (!svg) return;

    const cx = 170;
    const cy = 112;
    const t = donutState.tilt;
    const sy = 1 - 0.34 * t;     // 1.0 (Flat) -> 0.66 (3D ellipse)
    const depth = 18 * t;        // 0px (Flat) -> 18px (3D extrusion)
    const rOuter = 104;
    const rInner = 71;           // ~68% hole ratio matching reference

    if (centerBtn) {
      // Visual center of the clear hole (shifted down by half the back inner wall depth in 3D)
      const visualCy = cy + depth * 0.56;
      centerBtn.style.top = `${(visualCy / 232 * 100).toFixed(1)}%`;
    }

    const active = donutState.items.find((i) => i.id === donutState.selectedId) || null;
    if (centerVal) centerVal.textContent = active ? String(active.count) : String(donutState.total);
    if (centerLbl) {
      centerLbl.textContent = active
        ? `${active.short} · ${active.pct}%`
        : (donutState.total === 1 ? 'Total request' : 'Total requests');
    }

    if (donutState.total === 0) {
      const emptyTop = buildTopPath(cx, cy, rOuter, rInner, -Math.PI / 2, Math.PI * 1.499, sy);
      svg.innerHTML = `<path d="${emptyTop}" fill="#e6e2da" />`;
      return;
    }

    const nonZero = donutState.items.filter((i) => i.count > 0);
    const gapRad = nonZero.length > 1 ? 0.055 : 0; // crisp angular gap between slices
    let cursor = -Math.PI / 2;

    const slices = nonZero.map((item) => {
      const span = (item.count / donutState.total) * Math.PI * 2;
      const a0 = cursor + gapRad / 2;
      const a1 = cursor + span - gapRad / 2;
      cursor += span;
      const mid = (a0 + a1) / 2;
      const isSelected = donutState.selectedId === item.id;
      const isDim = Boolean(donutState.selectedId && !isSelected);
      return { item, a0, a1, mid, isSelected, isDim };
    });

    // Sort back-to-front by vertical screen position for clean 3D layering
    const ordered = slices.slice().sort((a, b) => Math.sin(a.mid) - Math.sin(b.mid));

    const parts = ordered.map(({ item, a0, a1, mid, isSelected, isDim }) => {
      if (a1 <= a0) return '';
      const liftMag = isSelected ? 7 : 0;
      const tx = liftMag * Math.cos(mid) * (1 - 0.7 * t);
      const ty = liftMag * (t > 0.2 ? -1.1 : Math.sin(mid));

      const wallPaths = [];
      if (depth > 0.6) {
        // Inner far wall (sin < 0 => angle in [PI, 2*PI])
        intersectRanges(a0, a1, Math.PI, Math.PI * 2).forEach(([s, e]) => {
          wallPaths.push(`<path d="${buildRibbonPath(cx, cy, rInner, s, e, sy, depth, true)}" fill="${item.wall}" stroke="${item.wall}" stroke-width="2" stroke-linejoin="round"/>`);
        });
        // Radial cut caps
        if (Math.cos(a0) > 0) {
          wallPaths.push(`<path d="${buildSideCutPath(cx, cy, rOuter, rInner, a0, sy, depth)}" fill="${item.wall}"/>`);
        }
        if (Math.cos(a1) < 0) {
          wallPaths.push(`<path d="${buildSideCutPath(cx, cy, rOuter, rInner, a1, sy, depth)}" fill="${item.wall}"/>`);
        }
        // Outer front wall (sin > 0 => angle in [0, PI])
        intersectRanges(a0, a1, 0, Math.PI).forEach(([s, e]) => {
          wallPaths.push(`<path d="${buildRibbonPath(cx, cy, rOuter, s, e, sy, depth, true)}" fill="${item.wall}" stroke="${item.wall}" stroke-width="2" stroke-linejoin="round"/>`);
        });
      }

      const topPath = buildTopPath(cx, cy, rOuter - 1.5, rInner + 1.5, a0, a1, sy);
      return `
        <g class="hm-donut-slice" role="radio" tabindex="0"
           aria-checked="${isSelected ? 'true' : 'false'}"
           aria-label="${UI.esc(item.name)}: ${item.count} (${item.pct}%)"
           data-slice-id="${UI.esc(item.id)}"
           data-dim="${isDim ? 'true' : 'false'}"
           style="transform:translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px);">
          ${wallPaths.join('')}
          <path class="hm-donut-top" d="${topPath}" fill="${item.top}" stroke="${item.top}" stroke-width="3.5" stroke-linejoin="round"/>
        </g>
      `;
    });

    svg.innerHTML = parts.join('');

    svg.querySelectorAll('.hm-donut-slice').forEach((g) => {
      const toggle = () => selectDonutCategory(g.dataset.sliceId);
      g.addEventListener('click', toggle);
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle();
        }
      });
    });
  }

  function selectDonutCategory(id) {
    donutState.selectedId = (id && donutState.selectedId === id) ? null : (id || null);
    syncDonutLegend();
    renderDonutFrame();
  }

  function syncDonutLegend() {
    document.querySelectorAll('.hm-donut-legend-btn').forEach((btn) => {
      const id = btn.dataset.catId;
      const isActive = donutState.selectedId === id;
      const isDim = Boolean(donutState.selectedId && !isActive);
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-checked', isActive ? 'true' : 'false');
      btn.setAttribute('data-dim', isDim ? 'true' : 'false');
    });
  }

  function animateDonutTilt(target) {
    donutState.targetTilt = target;
    if (donutState.rafId) cancelAnimationFrame(donutState.rafId);
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      donutState.tilt = target;
      renderDonutFrame();
      return;
    }
    const startTilt = donutState.tilt;
    const startTime = performance.now();
    const duration = 340;
    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      donutState.tilt = startTilt + (target - startTilt) * eased;
      renderDonutFrame();
      if (progress < 1) {
        donutState.rafId = requestAnimationFrame(tick);
      } else {
        donutState.rafId = null;
      }
    };
    donutState.rafId = requestAnimationFrame(tick);
  }

  function renderCategoryDonut(breakdown) {
    const host = document.getElementById('adminCategoryDonut');
    if (!host) return;

    const total = breakdown.reduce((sum, item) => sum + item.count, 0);
    donutState.total = total;
    donutState.items = breakdown.map((item) => {
      const pal = DONUT_PALETTE[item.id] || { top: '#558f74', wall: '#3f7059', short: item.name };
      const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
      return {
        id: item.id,
        name: item.name,
        short: pal.short,
        count: item.count,
        pct,
        top: pal.top,
        wall: pal.wall
      };
    });

    // Clear stale selection if category count became 0
    if (donutState.selectedId && !donutState.items.some((i) => i.id === donutState.selectedId && i.count > 0)) {
      donutState.selectedId = null;
    }

    host.innerHTML = `
      <div class="hm-donut-stage">
        <svg id="hmDonutSvg" class="hm-donut-svg" viewBox="0 0 340 232" role="radiogroup" aria-label="Booking requests by category"></svg>
        <button type="button" id="hmDonutCenter" class="hm-donut-center" aria-label="Reset category selection">
          <div id="hmDonutCenterValue" class="hm-donut-center-value">${total}</div>
          <div id="hmDonutCenterLabel" class="hm-donut-center-label">${total === 1 ? 'Total request' : 'Total requests'}</div>
        </button>
      </div>
      <div class="hm-donut-legend" role="radiogroup" aria-label="Category legend">
        ${donutState.items.map((item) => `
          <button type="button" class="hm-donut-legend-btn" role="radio" aria-checked="false" data-cat-id="${UI.esc(item.id)}">
            <span class="hm-donut-dot" style="background-color:${item.top};"></span>
            <span>${UI.esc(item.short)}</span>
            <span class="hm-donut-pct">${item.pct}%</span>
          </button>
        `).join('')}
      </div>
      <div class="hm-donut-legend-note">Warm slices indicate categories requiring pre-visit verification.</div>
    `;

    host.querySelector('#hmDonutCenter')?.addEventListener('click', () => {
      if (donutState.selectedId) selectDonutCategory(null);
    });

    host.querySelectorAll('.hm-donut-legend-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectDonutCategory(btn.dataset.catId));
    });

    syncDonutLegend();
    renderDonutFrame();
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

    // Category demand 3D / Flat interactive donut
    renderCategoryDonut(d.categoryBreakdown);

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
        const existing = state.overview.bookings.find((item) => item.id === id);
        let nextHelper;
        if (nextStatus === 'cancelled') {
          nextHelper = 'Not assigned';
        } else if (nextStatus === 'confirmed' && existing && ['Verification in progress', 'Pending assignment', 'Not assigned', ''].includes(existing.assignedHelper || '')) {
          nextHelper = 'Assigned by coordinator';
        }
        try {
          await API.bookings.updateStatus(id, nextStatus, `Status updated to ${UI.STATUS_META[nextStatus].label} by admin.`, nextHelper);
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
            <span class="hm-status-icon" aria-hidden="true"><i class="bi ${s.active !== false ? 'bi-check-lg' : 'bi-pause'}"></i></span>
            <span>${s.active !== false ? 'Active' : 'Paused'}</span>
          </span>
        </td>
        <td class="text-end">
          <div class="d-flex justify-content-end gap-2">
            <button type="button" class="btn btn-sm btn-hm-outline js-edit-service" data-id="${UI.esc(s.id)}">Edit</button>
            <button type="button" class="btn btn-sm btn-hm-soft js-toggle-service" data-id="${UI.esc(s.id)}">${s.active !== false ? 'Pause' : 'Activate'}</button>
            <button type="button" class="btn btn-sm btn-hm-danger-outline js-delete-service" data-id="${UI.esc(s.id)}" data-name="${UI.esc(s.name)}" aria-label="Delete ${UI.esc(s.name)}">Delete</button>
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

    tbody.querySelectorAll('.js-delete-service').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const res = await UI.confirmDialog({
          title: 'Remove service',
          message: `Remove "${btn.dataset.name}" from the service catalog? Existing bookings will keep their record.`,
          confirmText: 'Remove service',
          cancelText: 'Keep service',
          variant: 'danger'
        });
        if (!res.confirmed) return;
        try {
          await API.services.remove(btn.dataset.id);
          UI.toast(`${btn.dataset.name} removed from catalog.`, 'info');
          await refreshAll();
        } catch (err) {
          UI.toast(err.message || 'Could not remove service.', 'error');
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

    // 3D / Flat donut view toggle
    document.querySelectorAll('.hm-donut-toggle-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.donutView;
        if (!view || view === donutState.mode) return;
        donutState.mode = view;
        document.querySelectorAll('.hm-donut-toggle-btn').forEach((b) => {
          const active = b.dataset.donutView === view;
          b.classList.toggle('active', active);
          b.setAttribute('aria-checked', active ? 'true' : 'false');
        });
        animateDonutTilt(view === '3d' ? 1 : 0);
      });
    });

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

    const initialTab = UI.getQueryParam('tab');
    if (initialTab && TAB_TITLES[initialTab]) {
      switchTab(initialTab, false);
    }

    refreshAll();
  });
})();
