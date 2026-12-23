/**
 * HomeMaade Customer Profile & Saved Addresses (profile.html)
 */
(function () {
  'use strict';

  const API = window.HomeMaadeAPI;
  const UI = window.HomeMaadeUI;
  const V = window.HomeMaadeValidate;

  let addresses = [];
  let addressModal;

  function renderAddresses() {
    const grid = document.getElementById('savedAddressesGrid');
    if (!grid) return;

    if (!addresses.length) {
      grid.innerHTML = `<div class="col-12"></div>`;
      UI.renderEmptyState(grid.firstElementChild, {
        icon: 'bi-geo-alt',
        title: 'No saved addresses yet',
        message: 'Add your home or a family member address for faster household service bookings.',
        actionHtml: '<button type="button" class="btn btn-hm-primary" id="emptyAddAddrBtn"><i class="bi bi-plus-lg"></i><span>Add address</span></button>'
      });
      document.getElementById('emptyAddAddrBtn')?.addEventListener('click', () => openAddressModal(null));
      return;
    }

    grid.innerHTML = addresses.map((a) => `
      <div class="col-md-6">
        <div class="hm-address-card ${a.isDefault ? 'is-default' : ''}">
          <div class="d-flex align-items-start justify-content-between gap-2 mb-2">
            <div class="d-flex align-items-center gap-2">
              <i class="bi bi-geo-alt text-muted"></i>
              <span class="fw-semibold" style="font-size:15px;">${UI.esc(a.label)}</span>
            </div>
            ${a.isDefault ? '<span class="hm-status hm-status--confirmed"><span class="hm-status-icon" aria-hidden="true"><i class="bi bi-check-lg"></i></span><span>Default</span></span>' : ''}
          </div>
          <div style="font-size:14px;color:var(--hm-text);" class="mb-1">${UI.esc(a.recipient)} · <span class="hm-num">${UI.esc(a.phone)}</span></div>
          <div style="font-size:14px;color:var(--hm-text-secondary);" class="mb-3">
            ${UI.esc(a.line1)}${a.line2 ? ', ' + UI.esc(a.line2) : ''}<br>
            ${UI.esc(a.city)}${a.state ? ', ' + UI.esc(a.state) : ''}${a.pincode ? ' – ' + UI.esc(a.pincode) : ''}
            ${a.landmark ? `<br><span class="text-muted" style="font-size:13px;">Landmark: ${UI.esc(a.landmark)}</span>` : ''}
          </div>
          <div class="d-flex flex-wrap gap-2 mt-auto pt-2 border-top">
            <button type="button" class="btn btn-sm btn-hm-outline js-edit-addr" data-id="${UI.esc(a.id)}">Edit</button>
            ${!a.isDefault ? `<button type="button" class="btn btn-sm btn-hm-soft js-default-addr" data-id="${UI.esc(a.id)}">Set as default</button>` : ''}
            <button type="button" class="btn btn-sm btn-hm-danger-outline ms-auto js-delete-addr" data-id="${UI.esc(a.id)}" data-label="${UI.esc(a.label)}">Remove</button>
          </div>
        </div>
      </div>
    `).join('');

    grid.querySelectorAll('.js-edit-addr').forEach((btn) => {
      btn.addEventListener('click', () => {
        const addr = addresses.find((item) => item.id === btn.dataset.id);
        if (addr) openAddressModal(addr);
      });
    });

    grid.querySelectorAll('.js-default-addr').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          addresses = await API.profile.setDefaultAddress(btn.dataset.id);
          renderAddresses();
          UI.toast('Default address updated.', 'success');
        } catch (err) {
          UI.toast(err.message || 'Could not update default address.', 'error');
        }
      });
    });

    grid.querySelectorAll('.js-delete-addr').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const res = await UI.confirmDialog({
          title: 'Remove saved address',
          message: `Remove "${btn.dataset.label}" from your saved addresses?`,
          confirmText: 'Remove address',
          cancelText: 'Keep',
          variant: 'danger'
        });
        if (!res.confirmed) return;
        try {
          await API.profile.removeAddress(btn.dataset.id);
          await refreshProfile();
          UI.toast('Address removed.', 'info');
        } catch (err) {
          UI.toast(err.message || 'Could not remove address.', 'error');
        }
      });
    });
  }

  function openAddressModal(addr) {
    const form = document.getElementById('addressForm');
    const title = document.getElementById('addressModalTitle');
    if (!form) return;
    V.clearFormErrors(form);
    form.reset();

    document.getElementById('addrId').value = addr ? addr.id : '';
    document.getElementById('addrLabel').value = addr ? addr.label : 'Home';
    document.getElementById('addrRecipient').value = addr ? addr.recipient : '';
    document.getElementById('addrPhone').value = addr ? addr.phone : '';
    document.getElementById('addrLine1').value = addr ? addr.line1 : '';
    document.getElementById('addrLine2').value = addr ? addr.line2 : '';
    document.getElementById('addrCity').value = addr ? addr.city : '';
    document.getElementById('addrState').value = addr ? addr.state : '';
    document.getElementById('addrPincode').value = addr ? addr.pincode : '';
    document.getElementById('addrLandmark').value = addr ? addr.landmark : '';
    document.getElementById('addrIsDefault').checked = addr ? Boolean(addr.isDefault) : addresses.length === 0;

    if (title) title.textContent = addr ? 'Edit saved address' : 'Add a new address';
    addressModal.show();
  }

  function populateProfileForm(prof) {
    const avatar = document.getElementById('profileAvatar');
    const headerName = document.getElementById('profileHeaderName');
    const headerMeta = document.getElementById('profileHeaderMeta');

    if (avatar) avatar.textContent = UI.getInitials(prof.name);
    if (headerName) headerName.textContent = prof.name;
    if (headerMeta) headerMeta.textContent = `${prof.email} · Member since ${UI.formatDate(prof.joinedDate)}`;

    document.getElementById('profName').value = prof.name || '';
    document.getElementById('profEmail').value = prof.email || '';
    document.getElementById('profPhone').value = prof.phone || '';
    document.getElementById('profEmergencyName').value = prof.emergencyContactName || '';
    document.getElementById('profEmergencyPhone').value = prof.emergencyContactPhone || '';
    document.getElementById('profHouseholdSize').value = prof.householdSize || '';
    document.getElementById('profLanguage').value = prof.preferredLanguage || 'English';
    document.getElementById('profDefaultInstructions').value = prof.defaultInstructions || '';
  }

  async function refreshProfile() {
    try {
      const data = await API.profile.get();
      addresses = data.addresses || [];
      populateProfileForm(data.profile);
      renderAddresses();
    } catch (err) {
      UI.toast(err.message || 'Could not load profile.', 'error');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const session = API.auth.getSessionSync();
    if (!session || session.role !== 'customer') return;
    const modalEl = document.getElementById('addressModal');
    if (modalEl) {
      addressModal = new bootstrap.Modal(modalEl);
    }

    document.getElementById('addAddressBtn')?.addEventListener('click', () => openAddressModal(null));

    // Profile details form
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
      V.bindLiveClear(profileForm);
      profileForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        V.clearFormErrors(profileForm);

        const nameEl = document.getElementById('profName');
        const emailEl = document.getElementById('profEmail');
        const phoneEl = document.getElementById('profPhone');
        const emergPhoneEl = document.getElementById('profEmergencyPhone');
        const btn = document.getElementById('saveProfileBtn');

        let valid = true;
        if (!nameEl.value.trim()) {
          V.setFieldError(nameEl, 'Full name is required.');
          valid = false;
        }
        if (!V.isValidEmail(emailEl.value)) {
          V.setFieldError(emailEl, 'Enter a valid email address.');
          valid = false;
        }
        if (!V.isValidPhone(phoneEl.value)) {
          V.setFieldError(phoneEl, 'Enter a valid 10-digit phone number.');
          valid = false;
        }
        if (emergPhoneEl.value.trim() && !V.isValidPhone(emergPhoneEl.value)) {
          V.setFieldError(emergPhoneEl, 'Enter a valid emergency contact phone number.');
          valid = false;
        }
        if (!valid) return;

        UI.setButtonLoading(btn, true, 'Saving');
        try {
          const updated = await API.profile.update({
            name: nameEl.value.trim(),
            email: emailEl.value.trim(),
            phone: phoneEl.value.trim(),
            emergencyContactName: document.getElementById('profEmergencyName').value.trim(),
            emergencyContactPhone: emergPhoneEl.value.trim(),
            householdSize: document.getElementById('profHouseholdSize').value.trim(),
            preferredLanguage: document.getElementById('profLanguage').value,
            defaultInstructions: document.getElementById('profDefaultInstructions').value.trim()
          });
          populateProfileForm(updated);
          UI.hydrateNavbar();
          UI.toast('Profile details saved.', 'success');
        } catch (err) {
          UI.toast(err.message || 'Unable to save profile.', 'error');
        } finally {
          UI.setButtonLoading(btn, false);
        }
      });
    }

    // Address modal form
    const addressForm = document.getElementById('addressForm');
    if (addressForm) {
      V.bindLiveClear(addressForm);
      addressForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        V.clearFormErrors(addressForm);

        const id = document.getElementById('addrId').value;
        const labelEl = document.getElementById('addrLabel');
        const recipientEl = document.getElementById('addrRecipient');
        const phoneEl = document.getElementById('addrPhone');
        const line1El = document.getElementById('addrLine1');
        const cityEl = document.getElementById('addrCity');
        const pinEl = document.getElementById('addrPincode');
        const saveBtn = document.getElementById('saveAddressBtn');

        let valid = true;
        if (!labelEl.value.trim()) { V.setFieldError(labelEl, 'Enter a short label (e.g., Home).'); valid = false; }
        if (!recipientEl.value.trim()) { V.setFieldError(recipientEl, 'Enter recipient name.'); valid = false; }
        if (!V.isValidPhone(phoneEl.value)) { V.setFieldError(phoneEl, 'Enter a valid phone number.'); valid = false; }
        if (!line1El.value.trim()) { V.setFieldError(line1El, 'Enter street address.'); valid = false; }
        if (!cityEl.value.trim()) { V.setFieldError(cityEl, 'Enter city.'); valid = false; }
        if (pinEl.value.trim() && !/^\d{5,6}$/.test(pinEl.value.trim())) {
          V.setFieldError(pinEl, 'Enter a valid 6-digit PIN code.');
          valid = false;
        }
        if (!valid) return;

        const payload = {
          label: labelEl.value.trim(),
          recipient: recipientEl.value.trim(),
          phone: phoneEl.value.trim(),
          line1: line1El.value.trim(),
          line2: document.getElementById('addrLine2').value.trim(),
          city: cityEl.value.trim(),
          state: document.getElementById('addrState').value.trim(),
          pincode: pinEl.value.trim(),
          landmark: document.getElementById('addrLandmark').value.trim(),
          isDefault: document.getElementById('addrIsDefault').checked
        };

        UI.setButtonLoading(saveBtn, true, 'Saving');
        try {
          if (id) {
            await API.profile.updateAddress(id, payload);
            UI.toast('Address updated.', 'success');
          } else {
            await API.profile.addAddress(payload);
            UI.toast('New address saved.', 'success');
          }
          addressModal.hide();
          await refreshProfile();
        } catch (err) {
          UI.toast(err.message || 'Could not save address.', 'error');
        } finally {
          UI.setButtonLoading(saveBtn, false);
        }
      });
    }

    // Password change form
    const passForm = document.getElementById('passwordForm');
    if (passForm) {
      V.bindLiveClear(passForm);
      passForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        V.clearFormErrors(passForm);

        const curEl = document.getElementById('currentPassword');
        const newEl = document.getElementById('newPassword');
        const confEl = document.getElementById('confirmNewPassword');
        const btn = document.getElementById('savePasswordBtn');

        let valid = true;
        if (!curEl.value) { V.setFieldError(curEl, 'Enter your current password.'); valid = false; }
        if (!newEl.value || newEl.value.length < 8) { V.setFieldError(newEl, 'New password must be at least 8 characters.'); valid = false; }
        if (confEl.value !== newEl.value) { V.setFieldError(confEl, 'Passwords do not match.'); valid = false; }
        if (!valid) return;

        UI.setButtonLoading(btn, true, 'Updating');
        try {
          await API.profile.changePassword({ currentPassword: curEl.value, newPassword: newEl.value });
          passForm.reset();
          UI.toast('Password updated successfully.', 'success');
        } catch (err) {
          UI.toast(err.message || 'Unable to update password.', 'error');
        } finally {
          UI.setButtonLoading(btn, false);
        }
      });
    }

    refreshProfile();
  });
})();
