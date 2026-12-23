/**
 * HomeMaade Reusable Form Validation Helpers
 * Uses native Bootstrap 5 validation classes (.is-invalid / .invalid-feedback)
 */
(function (global) {
  'use strict';

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_DIGITS_RE = /^\d{10,15}$/;

  function todayLocalIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function setFieldError(input, message) {
    if (!input) return;
    input.classList.add('is-invalid');
    input.setAttribute('aria-invalid', 'true');

    const group = input.closest('.mb-3, .col-12, .col-md-6, .col-sm-6, .form-check') || input.parentElement;
    if (!group) return;
    let feedback = group.querySelector('.invalid-feedback');
    if (!feedback) {
      feedback = document.createElement('div');
      feedback.className = 'invalid-feedback';
      group.appendChild(feedback);
    }
    feedback.textContent = message;
    feedback.style.display = 'block';
  }

  function clearFieldError(input) {
    if (!input) return;
    input.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
    const group = input.closest('.mb-3, .col-12, .col-md-6, .col-sm-6, .form-check') || input.parentElement;
    if (!group) return;
    const feedback = group.querySelector('.invalid-feedback');
    if (feedback) {
      feedback.style.display = '';
    }
  }

  function clearFormErrors(form) {
    if (!form) return;
    form.querySelectorAll('.is-invalid').forEach(clearFieldError);
  }

  function isValidEmail(value) {
    return EMAIL_RE.test(String(value || '').trim());
  }

  function isValidPhone(value) {
    const digits = String(value || '').replace(/[^\d]/g, '');
    return PHONE_DIGITS_RE.test(digits);
  }

  function isFutureOrTodayDate(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))) return false;
    return dateStr >= todayLocalIso();
  }

  function isValidTimeForDate(dateStr, timeStr) {
    if (!timeStr) return false;
    if (!/^\d{2}:\d{2}$/.test(timeStr)) return false;
    const today = todayLocalIso();
    if (dateStr > today) return true;
    if (dateStr < today) return false;
    const now = new Date();
    const minHours = (global.HOMEMAADE_CONFIG && global.HOMEMAADE_CONFIG.MIN_ADVANCE_HOURS) || 2;
    const [h, m] = timeStr.split(':').map(Number);
    const selected = new Date();
    selected.setHours(h, m, 0, 0);
    return (selected.getTime() - now.getTime()) >= minHours * 60 * 60 * 1000;
  }

  function bindLiveClear(form) {
    if (!form) return;
    form.addEventListener('input', (e) => {
      if (e.target.classList && e.target.classList.contains('is-invalid')) {
        clearFieldError(e.target);
      }
    });
    form.addEventListener('change', (e) => {
      if (e.target.classList && e.target.classList.contains('is-invalid')) {
        clearFieldError(e.target);
      }
    });
  }

  global.HomeMaadeValidate = {
    todayLocalIso,
    setFieldError,
    clearFieldError,
    clearFormErrors,
    isValidEmail,
    isValidPhone,
    isFutureOrTodayDate,
    isValidTimeForDate,
    bindLiveClear
  };
})(window);
