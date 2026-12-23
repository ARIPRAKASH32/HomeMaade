/**
 * HomeMaade Booking Details (booking-details.html)
 */
(function () {
  'use strict';

  const API = window.HomeMaadeAPI;
  const UI = window.HomeMaadeUI;
  const cfg = window.HOMEMAADE_CONFIG;

  function renderTimeline(booking) {
    const steps = [
      { status: 'pending', label: 'Request submitted', desc: 'Your booking request has been logged.' },
      { status: 'confirmed', label: 'Confirmed & helper assigned', desc: booking.requiresVerification ? 'Verification completed and helper matched.' : 'Helper confirmed for your slot.' },
      { status: 'in_progress', label: 'Service in progress', desc: 'Helper has arrived and started the visit.' },
      { status: 'completed', label: 'Completed', desc: 'Household visit finished.' }
    ];

    if (booking.status === 'cancelled') {
      const cancelEntry = (booking.history || []).find((h) => h.status === 'cancelled');
      return `
        <ul class="hm-timeline">
          <li class="hm-timeline-item is-done">
            <span class="hm-timeline-dot"><i class="bi bi-check"></i></span>
            <div class="fw-medium" style="font-size:14px;">Request submitted</div>
            <div class="text-muted" style="font-size:12px;">${UI.esc(UI.formatDateTime(booking.createdAt))}</div>
          </li>
          <li class="hm-timeline-item is-cancelled">
            <span class="hm-timeline-dot"><i class="bi bi-x"></i></span>
            <div class="fw-medium" style="font-size:14px;color:var(--hm-status-cancelled);">Cancelled</div>
            <div class="text-muted" style="font-size:12px;">${cancelEntry ? UI.esc(UI.formatDateTime(cancelEntry.timestamp)) : ''}</div>
            ${cancelEntry && cancelEntry.note ? `<div style="font-size:13px;color:var(--hm-text-secondary);" class="mt-1">${UI.esc(cancelEntry.note)}</div>` : ''}
          </li>
        </ul>
      `;
    }

    const order = ['pending', 'confirmed', 'in_progress', 'completed'];
    const activeIdx = order.indexOf(booking.status);

    return `
      <ul class="hm-timeline">
        ${steps.map((step, i) => {
          const hist = (booking.history || []).find((h) => h.status === step.status);
          const stateClass = i < activeIdx ? 'is-done' : i === activeIdx ? 'is-current' : '';
          const icon = i < activeIdx ? 'bi-check' : i === activeIdx ? 'bi-dot' : '';
          return `
            <li class="hm-timeline-item ${stateClass}">
              <span class="hm-timeline-dot">${icon ? `<i class="bi ${icon}"></i>` : ''}</span>
              <div class="fw-medium" style="font-size:14px;">${UI.esc(step.label)}</div>
              <div style="font-size:13px;color:var(--hm-text-secondary);">${hist && hist.note ? UI.esc(hist.note) : UI.esc(step.desc)}</div>
              ${hist ? `<div class="text-muted mt-1" style="font-size:12px;">${UI.esc(UI.formatDateTime(hist.timestamp))}</div>` : ''}
            </li>
          `;
        }).join('')}
      </ul>
    `;
  }

  async function loadBooking() {
    const session = API.auth.getSessionSync();
    if (!session || session.role !== 'customer') return;
    const layoutEl = document.getElementById('bookingDetailLayout');
    const stateEl = document.getElementById('bookingDetailState');
    const id = UI.getQueryParam('id') || 'HM-2026-1048';

    try {
      const { booking, service, category } = await API.bookings.getById(id);
      document.title = `Booking ${booking.id} — HomeMaade`;

      const bcId = document.getElementById('breadcrumbBookingId');
      if (bcId) bcId.textContent = booking.id;

      if (stateEl) stateEl.classList.add('d-none');
      if (layoutEl) layoutEl.classList.remove('d-none');

      const canCancel = (cfg.CANCELLATION_ALLOWED_STATUSES || ['pending', 'confirmed']).includes(booking.status);

      const headerCard = document.getElementById('bookingHeaderCard');
      if (headerCard) {
        headerCard.innerHTML = `
          <div class="d-flex flex-wrap align-items-start justify-content-between gap-3">
            <div>
              <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
                <span class="hm-mono text-muted">${UI.esc(booking.id)}</span>
                <button type="button" class="btn btn-sm btn-hm-ghost py-0 px-2 no-print" id="copyBookingIdBtn" title="Copy booking ID">
                  <i class="bi bi-copy"></i>
                </button>
                ${UI.statusBadge(booking.status)}
              </div>
              <h1 class="hm-page-title mb-1">${UI.esc(booking.serviceName)}</h1>
              <div style="font-size:14px;color:var(--hm-text-secondary);">
                ${UI.esc(category ? category.name : UI.categoryLabel(booking.category))} · Requested on ${UI.esc(UI.formatDateTime(booking.createdAt))}
              </div>
            </div>
            <div class="d-flex flex-wrap gap-2 no-print">
              <button type="button" class="btn btn-hm-outline" onclick="window.print()">
                <i class="bi bi-printer"></i><span>Print</span>
              </button>
              ${canCancel ? `<button type="button" class="btn btn-hm-danger-outline" id="cancelDetailBtn"><i class="bi bi-x-circle"></i><span>Cancel booking</span></button>` : ''}
            </div>
          </div>
        `;

        document.getElementById('copyBookingIdBtn')?.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(booking.id);
            UI.toast('Booking ID copied.', 'info');
          } catch (_) {
            UI.toast(`Booking ID: ${booking.id}`, 'info');
          }
        });

        document.getElementById('cancelDetailBtn')?.addEventListener('click', async () => {
          const res = await UI.confirmDialog({
            title: 'Cancel this booking',
            message: `Cancel ${booking.serviceName} (${booking.id}) scheduled for ${UI.formatDate(booking.date)}?`,
            confirmText: 'Cancel booking',
            cancelText: 'Keep booking',
            variant: 'danger',
            reasonInput: true,
            reasonLabel: 'Reason for cancellation (optional)',
            reasonPlaceholder: 'Share why you are cancelling'
          });
          if (!res.confirmed) return;
          try {
            await API.bookings.cancel(booking.id, res.reason);
            UI.toast('Booking cancelled.', 'info');
            loadBooking();
          } catch (err) {
            UI.toast(err.message || 'Unable to cancel booking.', 'error');
          }
        });
      }

      const detailsBody = document.getElementById('bookingInfoCard');
      if (detailsBody) {
        detailsBody.innerHTML = `
          ${booking.requiresVerification ? `
            <div class="hm-notice mb-4">
              <i class="bi bi-shield-check"></i>
              <div>
                <strong>Verification &amp; non-medical care notice.</strong>
                This request requires pre-visit verification. HomeMaade childcare and elderly care helpers provide non-medical household support only and are not substitutes for professional medical care.
              </div>
            </div>` : ''}
          <h2 class="h5 mb-3" style="font-family:var(--hm-font-sans);font-weight:600;">Visit details</h2>
          <div class="hm-detail-grid mb-4">
            <div>
              <div class="hm-detail-label">Service date</div>
              <div class="hm-detail-value hm-num">${UI.esc(UI.formatDate(booking.date))}</div>
            </div>
            <div>
              <div class="hm-detail-label">Preferred time &amp; duration</div>
              <div class="hm-detail-value hm-num">${UI.esc(UI.formatTime(booking.time))} · ${booking.duration} hrs</div>
            </div>
            <div>
              <div class="hm-detail-label">Customer name</div>
              <div class="hm-detail-value">${UI.esc(booking.customerName)}</div>
            </div>
            <div>
              <div class="hm-detail-label">Phone number</div>
              <div class="hm-detail-value hm-num">${UI.esc(booking.phone)}</div>
            </div>
            <div>
              <div class="hm-detail-label">Assigned helper</div>
              <div class="hm-detail-value">${UI.esc(booking.assignedHelper || 'Pending assignment')}</div>
            </div>
            <div>
              <div class="hm-detail-label">Estimated charge</div>
              <div class="hm-detail-value hm-num">${UI.formatCurrency(booking.estimatedTotal)}</div>
            </div>
          </div>

          <div class="pt-3 border-top mb-3">
            <div class="hm-detail-label">Service address</div>
            <div style="font-size:15px;color:var(--hm-text);">${UI.esc(booking.address)}</div>
          </div>

          <div class="pt-3 border-top">
            <div class="hm-detail-label">Special instructions</div>
            <div style="font-size:14px;color:var(--hm-text-secondary);white-space:pre-line;">${booking.instructions ? UI.esc(booking.instructions) : 'No additional instructions provided.'}</div>
          </div>
        `;
      }

      const timelineCard = document.getElementById('bookingTimelineCard');
      if (timelineCard) {
        timelineCard.innerHTML = `
          <h2 class="h5 mb-3" style="font-family:var(--hm-font-sans);font-weight:600;">Status timeline</h2>
          ${renderTimeline(booking)}
        `;
      }

      const summaryAside = document.getElementById('bookingSummaryAside');
      if (summaryAside) {
        summaryAside.innerHTML = `
          <h2 class="h6 mb-3">Booking summary</h2>
          ${service ? `
            <div class="d-flex align-items-center gap-3 pb-3 mb-3 border-bottom">
              <img src="${UI.esc(service.image)}" alt="" style="width:60px;height:60px;border-radius:8px;object-fit:cover;">
              <div>
                <div class="fw-medium" style="font-size:14px;">${UI.esc(service.name)}</div>
                <div class="text-muted" style="font-size:12px;">${UI.formatCurrency(booking.unitPrice || service.price)} ${UI.esc(service.unit)}</div>
              </div>
            </div>` : ''}
          <div class="d-flex justify-content-between mb-2" style="font-size:14px;">
            <span class="text-muted">Duration</span>
            <span class="hm-num">${booking.duration} hrs</span>
          </div>
          <div class="d-flex justify-content-between mb-3 pb-3 border-bottom" style="font-size:14px;">
            <span class="text-muted">Visit fee</span>
            <span class="hm-num">${UI.formatCurrency(booking.estimatedTotal)}</span>
          </div>
          <div class="d-flex justify-content-between align-items-baseline mb-3">
            <span class="fw-medium">Estimated total</span>
            <span class="hm-num fw-semibold" style="font-size:20px;">${UI.formatCurrency(booking.estimatedTotal)}</span>
          </div>
          <p class="text-muted mb-3" style="font-size:12px;">Payment is confirmed directly after service completion.</p>
          <div class="d-grid gap-2 no-print">
            <a href="service-details.html?id=${encodeURIComponent(booking.serviceId)}" class="btn btn-hm-soft">Book this service again</a>
            <a href="bookings.html" class="btn btn-hm-outline">Back to my bookings</a>
          </div>
        `;
      }
    } catch (err) {
      if (layoutEl) layoutEl.classList.add('d-none');
      if (stateEl) {
        stateEl.classList.remove('d-none');
        UI.renderErrorState(stateEl, {
          title: err.status === 403 ? 'Access restricted' : (err.status === 404 ? 'Booking not found' : 'Could not load booking'),
          message: err.message || 'Check the booking ID and try again.',
          onRetry: err.status === 403 || err.status === 404 ? null : loadBooking
        });
        const back = document.createElement('div');
        back.className = 'text-center mt-3';
        back.innerHTML = '<a href="bookings.html" class="btn btn-hm-primary">View my bookings</a>';
        stateEl.appendChild(back);
      }
    }
  }

  document.addEventListener('DOMContentLoaded', loadBooking);
})();
