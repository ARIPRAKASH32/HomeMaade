/**
 * HomeMaade Authentication Pages (login.html & register.html)
 */
(function () {
  'use strict';

  const API = window.HomeMaadeAPI;
  const UI = window.HomeMaadeUI;
  const V = window.HomeMaadeValidate;

  function showFormAlert(el, message) {
    if (!el) return;
    if (!message) {
      el.classList.add('d-none');
      el.textContent = '';
      return;
    }
    el.textContent = message;
    el.classList.remove('d-none');
  }

  function setupPasswordToggles() {
    document.querySelectorAll('.js-toggle-password').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.target);
        if (!target) return;
        const icon = btn.querySelector('i');
        const showing = target.type === 'text';
        target.type = showing ? 'password' : 'text';
        btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
        if (icon) {
          icon.classList.toggle('bi-eye', showing);
          icon.classList.toggle('bi-eye-slash', !showing);
        }
      });
    });
  }

  function initLogin() {
    const form = document.getElementById('loginForm');
    if (!form) return;

    const alertEl = document.getElementById('loginAlert');
    const submitBtn = document.getElementById('loginSubmitBtn');
    const emailInput = document.getElementById('loginEmail');
    const passInput = document.getElementById('loginPassword');

    V.bindLiveClear(form);

    // Quick fill demo credentials buttons
    document.querySelectorAll('.js-fill-demo').forEach((btn) => {
      btn.addEventListener('click', () => {
        emailInput.value = btn.dataset.email || '';
        passInput.value = btn.dataset.password || '';
        V.clearFormErrors(form);
        showFormAlert(alertEl, '');
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      V.clearFormErrors(form);
      showFormAlert(alertEl, '');

      let valid = true;
      const email = emailInput.value.trim();
      const password = passInput.value;

      if (!email) {
        V.setFieldError(emailInput, 'Enter your email address.');
        valid = false;
      } else if (!V.isValidEmail(email)) {
        V.setFieldError(emailInput, 'Enter a valid email address (for example, name@example.com).');
        valid = false;
      }

      if (!password) {
        V.setFieldError(passInput, 'Enter your password.');
        valid = false;
      } else if (password.length < 6) {
        V.setFieldError(passInput, 'Password must be at least 6 characters.');
        valid = false;
      }

      if (!valid) return;

      UI.setButtonLoading(submitBtn, true, 'Signing in');
      try {
        const res = await API.auth.login({
          email,
          password,
          remember: Boolean(document.getElementById('rememberMe')?.checked)
        });
        UI.toast(`Signed in as ${res.user.name}.`, 'success');

        const nextParam = UI.getQueryParam('next');
        let destination = res.user.role === 'admin' ? 'admin.html' : 'dashboard.html';
        if (nextParam && /^[a-z0-9\-_.]+\.html(\?.*)?$/i.test(nextParam)) {
          const targetFile = nextParam.split('?')[0].toLowerCase();
          const customerAllowed = ['index.html', 'services.html', 'service-details.html', 'dashboard.html', 'bookings.html', 'booking-details.html', 'profile.html'];
          const adminAllowed = ['admin.html', 'index.html', 'services.html', 'service-details.html'];
          if (res.user.role === 'admin' && adminAllowed.includes(targetFile)) {
            destination = nextParam;
          } else if (res.user.role === 'customer' && customerAllowed.includes(targetFile)) {
            destination = nextParam;
          }
        }
        setTimeout(() => {
          window.location.href = destination;
        }, 350);
      } catch (err) {
        showFormAlert(alertEl, err.message || 'Unable to sign in. Check your details and try again.');
        UI.setButtonLoading(submitBtn, false);
      }
    });
  }

  function initRegister() {
    const form = document.getElementById('registerForm');
    if (!form) return;

    const alertEl = document.getElementById('registerAlert');
    const submitBtn = document.getElementById('registerSubmitBtn');

    V.bindLiveClear(form);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      V.clearFormErrors(form);
      showFormAlert(alertEl, '');

      const nameEl = document.getElementById('regName');
      const emailEl = document.getElementById('regEmail');
      const phoneEl = document.getElementById('regPhone');
      const cityEl = document.getElementById('regCity');
      const addrEl = document.getElementById('regAddress');
      const passEl = document.getElementById('regPassword');
      const confirmEl = document.getElementById('regConfirmPassword');
      const termsEl = document.getElementById('regTerms');

      let valid = true;

      if (!nameEl.value.trim() || nameEl.value.trim().length < 2) {
        V.setFieldError(nameEl, 'Enter your full name.');
        valid = false;
      }

      if (!emailEl.value.trim()) {
        V.setFieldError(emailEl, 'Enter your email address.');
        valid = false;
      } else if (!V.isValidEmail(emailEl.value)) {
        V.setFieldError(emailEl, 'Enter a valid email address.');
        valid = false;
      }

      if (!phoneEl.value.trim()) {
        V.setFieldError(phoneEl, 'Enter a reachable phone number.');
        valid = false;
      } else if (!V.isValidPhone(phoneEl.value)) {
        V.setFieldError(phoneEl, 'Enter a valid 10-digit phone number.');
        valid = false;
      }

      if (!passEl.value || passEl.value.length < 8) {
        V.setFieldError(passEl, 'Choose a password of at least 8 characters.');
        valid = false;
      }

      if (confirmEl.value !== passEl.value) {
        V.setFieldError(confirmEl, 'Passwords do not match.');
        valid = false;
      }

      if (!termsEl.checked) {
        V.setFieldError(termsEl, 'Please confirm the household service terms before creating an account.');
        valid = false;
      }

      if (!valid) return;

      UI.setButtonLoading(submitBtn, true, 'Creating account');
      try {
        await API.auth.register({
          name: nameEl.value.trim(),
          email: emailEl.value.trim(),
          phone: phoneEl.value.trim(),
          city: cityEl.value.trim(),
          address: addrEl.value.trim(),
          password: passEl.value
        });
        UI.toast('Account created. Welcome to HomeMaade.', 'success');
        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 400);
      } catch (err) {
        if (err.fields && err.fields.email) {
          V.setFieldError(emailEl, err.fields.email);
        }
        showFormAlert(alertEl, err.message || 'Could not create your account right now.');
        UI.setButtonLoading(submitBtn, false);
      }
    });
  }

  function initForgotPassword() {
    const form = document.getElementById('forgotPasswordForm');
    if (!form) return;
    const emailEl = document.getElementById('forgotEmail');
    const modalEl = document.getElementById('forgotPasswordModal');
    V.bindLiveClear(form);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      V.clearFormErrors(form);
      if (!emailEl.value.trim() || !V.isValidEmail(emailEl.value)) {
        V.setFieldError(emailEl, 'Enter a valid email address.');
        return;
      }
      const modal = modalEl ? bootstrap.Modal.getInstance(modalEl) : null;
      if (modal) modal.hide();
      UI.toast('Password reset instructions will be sent once email delivery is connected.', 'info');
      form.reset();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupPasswordToggles();
    initLogin();
    initRegister();
    initForgotPassword();
  });
})();
