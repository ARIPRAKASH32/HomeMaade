/**
 * HomeMaade Service Details & Booking Form (service-details.html)
 */
(function () {
  'use strict';

  const API = window.HomeMaadeAPI;
  const UI = window.HomeMaadeUI;
  const V = window.HomeMaadeValidate;

  let currentService = null;
  let currentCategory = null;
  let savedAddresses = [];

  function populateServiceSwitcher(services, selectedId) {
    const sel = document.getElementById('bookingServiceSelect');
    if (!sel) return;
    sel.innerHTML = services.map((s) => `
      <option value="${UI.esc(s.id)}" ${s.id === selectedId ? 'selected' : ''}>
        ${UI.esc(s.name)} — ${UI.formatCurrency(s.price)} ${UI.esc(s.unit)}
      </option>
    `).join('');

    sel.addEventListener('change', () => {
      const nextId = sel.value;
      if (nextId && nextId !== (currentService && currentService.id)) {
        window.location.href = `service-details.html?id=${encodeURIComponent(nextId)}`;
      }
    });
  }

  function formatAddressLine(addr) {
    return [addr.line1, addr.line2, addr.city, addr.pincode].filter(Boolean).join(', ');
  }

  function renderPriceEstimate() {
    const durEl = document.getElementById('bookingDuration');
    const estEl = document.getElementById('bookingEstimatedTotal');
    const breakEl = document.getElementById('bookingEstimateNote');
    if (!currentService || !estEl) return;
    const duration = Number(durEl?.value || currentService.defaultDuration);
    const total = API.bookings.estimateTotal(currentService, duration);
    estEl.textContent = UI.formatCurrency(total);
    if (breakEl) {
      if (currentService.unit === 'per hour') {
        breakEl.textContent = `${UI.formatCurrency(currentService.price)} × ${duration} ${duration === 1 ? 'hour' : 'hours'}`;
      } else {
        breakEl.textContent = duration <= currentService.defaultDuration
          ? `Base session (${currentService.defaultDuration} hrs included)`
          : `Base session + extended time (${duration} hrs total)`;
      }
    }
  }

  function renderServiceDetail(service, category) {
    document.title = `${service.name} — HomeMaade`;
    const bcName = document.getElementById('breadcrumbServiceName');
    const bcCat = document.getElementById('breadcrumbCategory');
    if (bcName) bcName.textContent = service.name;
    if (bcCat && category) {
      bcCat.textContent = category.name;
      bcCat.href = `services.html?category=${encodeURIComponent(category.id)}`;
    }

    const detailWrap = document.getElementById('serviceDetailContent');
    if (!detailWrap) return;

    const verificationBanner = service.requiresVerification
      ? `<div class="hm-notice mb-4">
           <i class="bi bi-shield-check"></i>
           <div>
             <strong>Verification and non-medical care notice.</strong>
             ${UI.esc((category && category.verificationNotice) || 'This service requires additional verification before confirmation and is not a substitute for professional medical care.')}
           </div>
         </div>`
      : '';

    const includedItems = (service.included || []).map((item) => `
      <li class="d-flex align-items-start gap-2">
        <i class="bi bi-check2 text-success mt-1"></i>
        <span>${UI.esc(item)}</span>
      </li>
    `).join('');

    const excludedItems = (service.notIncluded || []).map((item) => `
      <li class="d-flex align-items-start gap-2">
        <i class="bi bi-dash text-muted mt-1"></i>
        <span>${UI.esc(item)}</span>
      </li>
    `).join('');

    detailWrap.innerHTML = `
      <div class="hm-card p-0 overflow-hidden mb-4">
        <div style="aspect-ratio:16/9;background:var(--hm-surface-subtle);overflow:hidden;">
          <img src="${UI.esc(service.image)}" alt="${UI.esc(service.name)}" style="width:100%;height:100%;object-fit:cover;display:block;">
        </div>
        <div class="p-4 p-md-4">
          <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
            <span class="hm-cat-tag">${UI.esc(category ? category.name : UI.categoryLabel(service.category))}</span>
            ${service.requiresVerification ? '<span class="hm-notice-inline"><i class="bi bi-shield-check"></i>Verification required</span>' : ''}
          </div>
          <h1 class="hm-page-title mb-2">${UI.esc(service.name)}</h1>
          <p class="mb-4" style="font-size:16px;max-width:62ch;">${UI.esc(service.description)}</p>
          <div class="row g-3 pt-3 border-top">
            <div class="col-sm-4">
              <div class="hm-detail-label">Starting rate</div>
              <div class="hm-detail-value hm-num">${UI.formatCurrency(service.price)} <span class="text-muted fw-normal" style="font-size:13px;">${UI.esc(service.unit)}</span></div>
            </div>
            <div class="col-sm-4">
              <div class="hm-detail-label">Typical duration</div>
              <div class="hm-detail-value hm-num">${UI.esc(service.defaultDuration)} hours</div>
            </div>
            <div class="col-sm-4">
              <div class="hm-detail-label">Availability</div>
              <div class="hm-detail-value" style="font-size:14px;">${UI.esc(service.availability)}</div>
            </div>
          </div>
        </div>
      </div>

      ${verificationBanner}

      <div class="row g-4">
        <div class="col-md-6">
          <div class="hm-card h-100">
            <h2 class="h5 mb-3" style="font-family:var(--hm-font-sans);font-weight:600;">What is included</h2>
            <ul class="list-unstyled d-flex flex-column gap-2 mb-0" style="font-size:14px;color:var(--hm-text-secondary);">
              ${includedItems}
            </ul>
          </div>
        </div>
        <div class="col-md-6">
          <div class="hm-card h-100">
            <h2 class="h5 mb-3" style="font-family:var(--hm-font-sans);font-weight:600;">What is not included</h2>
            <ul class="list-unstyled d-flex flex-column gap-2 mb-3" style="font-size:14px;color:var(--hm-text-secondary);">
              ${excludedItems}
            </ul>
            <div class="pt-3 border-top" style="font-size:13px;color:var(--hm-text-muted);">
              <i class="bi bi-info-circle me-1"></i>${UI.esc(service.prepNote)}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function configureCareFields(service) {
    const careSection = document.getElementById('careExtraFields');
    const ackWrap = document.getElementById('careAcknowledgementWrap');
    const labelReq = document.getElementById('careRequirementLabel');
    const placeholderEl = document.getElementById('careRequirementsInput');

    if (!careSection || !ackWrap) return;

    if (service.requiresVerification) {
      careSection.classList.remove('d-none');
      ackWrap.classList.remove('d-none');
      if (service.category === 'childcare') {
        labelReq.textContent = 'Childcare requirements (age group, routines, snacks, allergies)';
        placeholderEl.placeholder = 'Example: One child aged 7, quiet reading and drawing after school, no peanuts.';
      } else {
        labelReq.textContent = 'Elderly care preferences (language, mobility notes, daily routine)';
        placeholderEl.placeholder = 'Example: Grandfather (78), walks slowly indoors, prefers Kannada conversation and warm water.';
      }
    } else {
      careSection.classList.add('d-none');
      ackWrap.classList.add('d-none');
    }
  }

  function populateDurationOptions(service) {
    const durEl = document.getElementById('bookingDuration');
    if (!durEl) return;
    const opts = service.durationOptions && service.durationOptions.length
      ? service.durationOptions
      : [2, 3, 4];
    durEl.innerHTML = opts.map((hrs) => `
      <option value="${hrs}" ${Number(hrs) === Number(service.defaultDuration) ? 'selected' : ''}>
        ${hrs} ${Number(hrs) === 1 ? 'hour' : 'hours'}
      </option>
    `).join('');
  }

  function bindBookingForm() {
    const form = document.getElementById('bookingForm');
    if (!form) return;

    const nameEl = document.getElementById('bookingName');
    const phoneEl = document.getElementById('bookingPhone');
    const dateEl = document.getElementById('bookingDate');
    const timeEl = document.getElementById('bookingTime');
    const durEl = document.getElementById('bookingDuration');
    const addrSelectEl = document.getElementById('savedAddressSelect');
    const addrEl = document.getElementById('bookingAddress');
    const instrEl = document.getElementById('bookingInstructions');
    const careReqEl = document.getElementById('careRequirementsInput');
    const emergencyEl = document.getElementById('careEmergencyContact');
    const ackEl = document.getElementById('careAcknowledgement');
    const alertEl = document.getElementById('bookingAlert');
    const submitBtn = document.getElementById('bookingSubmitBtn');

    // Minimum date = today, default = tomorrow
    const today = V.todayLocalIso();
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrow = `${tomorrowDate.getFullYear()}-${String(tomorrowDate.getMonth() + 1).padStart(2, '0')}-${String(tomorrowDate.getDate()).padStart(2, '0')}`;
    if (dateEl) {
      dateEl.min = today;
      if (!dateEl.value) dateEl.value = tomorrow;
    }

    if (durEl) {
      durEl.addEventListener('change', renderPriceEstimate);
    }

    if (addrSelectEl && savedAddresses.length) {
      addrSelectEl.innerHTML =
        '<option value="">Choose a saved address...</option>' +
        savedAddresses.map((a) => `
          <option value="${UI.esc(a.id)}" ${a.isDefault ? 'selected' : ''}>
            ${UI.esc(a.label)} — ${UI.esc(a.city || a.line1)}
          </option>
        `).join('');

      const def = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
      if (def && !addrEl.value) {
        addrEl.value = formatAddressLine(def);
      }

      addrSelectEl.addEventListener('change', () => {
        const picked = savedAddresses.find((a) => a.id === addrSelectEl.value);
        if (picked) {
          addrEl.value = formatAddressLine(picked);
          V.clearFieldError(addrEl);
        }
      });
    } else if (addrSelectEl) {
      addrSelectEl.closest('.mb-3')?.classList.add('d-none');
    }

    V.bindLiveClear(form);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      V.clearFormErrors(form);
      if (alertEl) {
        alertEl.classList.add('d-none');
        alertEl.textContent = '';
      }

      let valid = true;

      if (!nameEl.value.trim() || nameEl.value.trim().length < 2) {
        V.setFieldError(nameEl, 'Enter the customer name for this booking.');
        valid = false;
      }

      if (!phoneEl.value.trim()) {
        V.setFieldError(phoneEl, 'Enter a contact phone number.');
        valid = false;
      } else if (!V.isValidPhone(phoneEl.value)) {
        V.setFieldError(phoneEl, 'Enter a valid 10-digit phone number.');
        valid = false;
      }

      if (!dateEl.value) {
        V.setFieldError(dateEl, 'Select a service date.');
        valid = false;
      } else if (!V.isFutureOrTodayDate(dateEl.value)) {
        V.setFieldError(dateEl, 'Choose today or an upcoming date.');
        valid = false;
      }

      if (!timeEl.value) {
        V.setFieldError(timeEl, 'Select a preferred start time.');
        valid = false;
      } else if (V.isFutureOrTodayDate(dateEl.value) && !V.isValidTimeForDate(dateEl.value, timeEl.value)) {
        V.setFieldError(timeEl, 'For same-day requests, choose a time at least 2 hours from now.');
        valid = false;
      }

      if (!durEl.value) {
        V.setFieldError(durEl, 'Select the expected duration.');
        valid = false;
      }

      if (!addrEl.value.trim() || addrEl.value.trim().length < 10) {
        V.setFieldError(addrEl, 'Enter the complete street address including apartment or house number.');
        valid = false;
      }

      if (currentService && currentService.requiresVerification) {
        if (!ackEl.checked) {
          V.setFieldError(ackEl, 'Please acknowledge verification and non-medical care terms to continue.');
          valid = false;
        }
      }

      if (!valid) {
        const firstInvalid = form.querySelector('.is-invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const fullInstructions = [
        instrEl.value.trim(),
        currentService.requiresVerification && careReqEl?.value.trim()
          ? `Care notes: ${careReqEl.value.trim()}`
          : '',
        currentService.requiresVerification && emergencyEl?.value.trim()
          ? `Emergency contact: ${emergencyEl.value.trim()}`
          : ''
      ].filter(Boolean).join('\n');

      UI.setButtonLoading(submitBtn, true, 'Submitting request');
      try {
        const created = await API.bookings.create({
          serviceId: currentService.id,
          customerName: nameEl.value.trim(),
          phone: phoneEl.value.trim(),
          date: dateEl.value,
          time: timeEl.value,
          duration: Number(durEl.value),
          address: addrEl.value.trim(),
          instructions: fullInstructions,
          careRequirements: currentService.requiresVerification ? {
            notes: careReqEl?.value.trim() || '',
            emergencyContact: emergencyEl?.value.trim() || ''
          } : null,
          careAcknowledgement: Boolean(currentService.requiresVerification && ackEl.checked)
        });

        UI.toast(`Booking request ${created.id} submitted.`, 'success');

        const formWrap = document.getElementById('bookingCardBody');
        if (formWrap) {
          formWrap.innerHTML = `
            <div class="text-center py-3">
              <div class="hm-state-icon mx-auto" style="background:var(--hm-primary-soft);color:var(--hm-primary);">
                <i class="bi bi-check-lg"></i>
              </div>
              <h3 class="h4 mb-2" style="font-family:var(--hm-font-display);">Request received</h3>
              <p class="mb-3" style="font-size:14px;">
                Your booking ID is <span class="hm-mono fw-semibold text-dark">${UI.esc(created.id)}</span>.
                ${created.requiresVerification
                  ? 'Because this request involves childcare or elderly care, our coordinator will verify details before confirming.'
                  : 'We will confirm helper assignment shortly.'}
              </p>
              <div class="d-grid gap-2">
                <a href="booking-details.html?id=${encodeURIComponent(created.id)}" class="btn btn-hm-primary">View booking details</a>
                <a href="bookings.html" class="btn btn-hm-outline">Go to my bookings</a>
              </div>
            </div>
          `;
        }
      } catch (err) {
        if (alertEl) {
          alertEl.textContent = err.message || 'Could not submit your booking. Please try again.';
          alertEl.classList.remove('d-none');
        }
        UI.setButtonLoading(submitBtn, false);
      }
    });
  }

  async function init() {
    const layoutEl = document.getElementById('serviceDetailLayout');
    const stateEl = document.getElementById('serviceDetailState');
    if (!layoutEl) return;

    const requestedId = UI.getQueryParam('id') || UI.getQueryParam('slug') || 'svc-room-cleaning';
    const session = API.auth.getSessionSync();
    const isCustomer = Boolean(session && session.role === 'customer');
    const isAdmin = Boolean(session && session.role === 'admin');

    try {
      const [detailRes, allServices, profileRes] = await Promise.all([
        API.services.getById(requestedId),
        API.services.list(),
        isCustomer ? API.profile.get().catch(() => ({ profile: null, addresses: [] })) : Promise.resolve({ profile: null, addresses: [] })
      ]);

      currentService = detailRes.service;
      currentCategory = detailRes.category;
      savedAddresses = profileRes.addresses || [];

      if (stateEl) stateEl.classList.add('d-none');
      layoutEl.classList.remove('d-none');

      renderServiceDetail(currentService, currentCategory);

      if (!session) {
        const bookingBody = document.getElementById('bookingCardBody');
        if (bookingBody) {
          const nextUrl = encodeURIComponent(`service-details.html?id=${currentService.id}`);
          bookingBody.innerHTML = `
            <div class="text-center py-3">
              <div class="hm-state-icon mx-auto" style="background:var(--hm-primary-soft);color:var(--hm-primary);">
                <i class="bi bi-lock"></i>
              </div>
              <h2 class="h4 mb-2">Sign in to book this service</h2>
              <p class="mb-4" style="font-size:14px;">
                Browse pricing and service details freely. Create a customer account or log in to request a booking and track status.
              </p>
              <div class="p-3 rounded-3 mb-4 text-start" style="background:var(--hm-surface-subtle);border:1px solid var(--hm-border);">
                <div class="d-flex justify-content-between align-items-baseline mb-1">
                  <span style="font-size:13px;color:var(--hm-text-secondary);">Starting rate</span>
                  <span class="hm-num fw-semibold" style="font-size:18px;color:var(--hm-text);">${UI.formatCurrency(currentService.price)}</span>
                </div>
                <div class="d-flex justify-content-between" style="font-size:12px;color:var(--hm-text-muted);">
                  <span>Billing unit</span>
                  <span>${UI.esc(currentService.unit)} · ${UI.esc(currentService.defaultDuration)} hrs typical</span>
                </div>
              </div>
              <div class="d-grid gap-2">
                <a href="login.html?next=${nextUrl}" class="btn btn-hm-primary btn-lg">Log in to book</a>
                <a href="register.html" class="btn btn-hm-outline">Create customer account</a>
              </div>
            </div>
          `;
        }
        return;
      }

      if (isAdmin) {
        const bookingBody = document.getElementById('bookingCardBody');
        if (bookingBody) {
          bookingBody.innerHTML = `
            <div class="text-center py-3">
              <div class="hm-state-icon mx-auto" style="background:var(--hm-surface-subtle);color:var(--hm-text);">
                <i class="bi bi-eye"></i>
              </div>
              <h2 class="h4 mb-2">Admin preview mode</h2>
              <p class="mb-4" style="font-size:14px;">
                You are signed in as an administrator. Customer booking requests are restricted to customer accounts.
              </p>
              <div class="d-grid gap-2">
                <a href="admin.html" class="btn btn-hm-primary">Return to admin console</a>
                <a href="services.html" class="btn btn-hm-outline">Back to catalog</a>
              </div>
            </div>
          `;
        }
        return;
      }

      if (currentService.active === false && !isAdmin) {
        const bookingBody = document.getElementById('bookingCardBody');
        if (bookingBody) {
          bookingBody.innerHTML = `
            <div class="text-center py-3">
              <div class="hm-state-icon mx-auto" style="background:var(--hm-warm-soft);color:var(--hm-warm);">
                <i class="bi bi-pause-circle"></i>
              </div>
              <h2 class="h4 mb-2">Service temporarily paused</h2>
              <p class="mb-4" style="font-size:14px;">
                This service is not accepting new requests right now. Browse other available household services.
              </p>
              <a href="services.html" class="btn btn-hm-primary w-100">Browse active services</a>
            </div>
          `;
        }
        return;
      }

      populateServiceSwitcher(allServices, currentService.id);
      populateDurationOptions(currentService);
      configureCareFields(currentService);

      // Prefill customer name, phone, and default entry instructions from profile/session
      const prof = profileRes.profile;
      const nameEl = document.getElementById('bookingName');
      const phoneEl = document.getElementById('bookingPhone');
      const instrEl = document.getElementById('bookingInstructions');
      if (nameEl && !nameEl.value) nameEl.value = (session && session.name) || (prof && prof.name) || '';
      if (phoneEl && !phoneEl.value) phoneEl.value = (session && session.phone) || (prof && prof.phone) || '';
      if (instrEl && !instrEl.value && prof && prof.defaultInstructions) {
        instrEl.value = prof.defaultInstructions;
      }

      renderPriceEstimate();
      bindBookingForm();
    } catch (err) {
      layoutEl.classList.add('d-none');
      if (stateEl) {
        stateEl.classList.remove('d-none');
        UI.renderErrorState(stateEl, {
          title: err.status === 404 ? 'Service not found' : 'Could not load service details',
          message: err.message || 'Please return to the services directory and choose an available service.',
          onRetry: init
        });
        const backWrap = document.createElement('div');
        backWrap.className = 'mt-3 text-center';
        backWrap.innerHTML = '<a href="services.html" class="btn btn-hm-primary">Browse all services</a>';
        stateEl.appendChild(backWrap);
      }
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
