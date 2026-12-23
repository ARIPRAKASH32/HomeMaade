/**
 * HomeMaade Frontend Configuration
 *
 * When integrating with a Flask backend:
 * 1. Set USE_MOCK_API to false (or override via window.HOMEMAADE_CONFIG before loading api.js).
 * 2. Set API_BASE_URL to your Flask API prefix, e.g. '/api/v1'.
 * 3. Ensure static/asset paths are served through Flask's static folder or url_for().
 */
(function (global) {
  'use strict';

  const defaults = {
    APP_NAME: 'HomeMaade',
    APP_TAGLINE: 'Home Assistance and Household Service Booking Platform',
    CURRENCY_SYMBOL: '₹',
    CURRENCY_CODE: 'INR',
    USE_MOCK_API: true,
    API_BASE_URL: '/api',
    STATIC_PREFIX: '../static',
    STORAGE_KEY: 'homemaade_store_v1',
    SESSION_KEY: 'homemaade_session_v1',
    MOCK_LATENCY_MS: 180,
    SUPPORT_PHONE: '+91 80 4120 8900',
    SUPPORT_EMAIL: 'care@homemaade.example',
    SERVICE_HOURS: '7:00 AM – 8:30 PM, Monday to Sunday',
    MIN_ADVANCE_HOURS: 2,
    CANCELLATION_ALLOWED_STATUSES: ['pending', 'confirmed']
  };

  global.HOMEMAADE_CONFIG = Object.assign({}, defaults, global.HOMEMAADE_CONFIG || {});
})(window);
