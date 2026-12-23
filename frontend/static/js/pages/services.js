/**
 * HomeMaade Services Directory (services.html)
 * Handles search, category filtering, sorting, loading/empty/error states.
 */
(function () {
  'use strict';

  const API = window.HomeMaadeAPI;
  const UI = window.HomeMaadeUI;

  const state = {
    category: 'all',
    q: '',
    sort: 'recommended',
    categories: [],
    allServices: []
  };

  let gridEl;
  let resultCountEl;
  let filterBarEl;
  let noticeSlotEl;
  let searchInputEl;
  let sortSelectEl;
  let clearBtnEl;
  let searchTimer = null;

  function renderFilterChips() {
    if (!filterBarEl) return;
    const countByCat = {};
    state.allServices.forEach((s) => {
      countByCat[s.category] = (countByCat[s.category] || 0) + 1;
    });

    const chips = [
      { id: 'all', name: 'All services', count: state.allServices.length }
    ].concat(
      state.categories.map((c) => ({
        id: c.id,
        name: c.shortName || c.name,
        count: countByCat[c.id] || 0
      }))
    );

    filterBarEl.innerHTML = chips.map((chip) => `
      <button type="button" class="hm-chip ${state.category === chip.id ? 'active' : ''}" data-category="${UI.esc(chip.id)}">
        <span>${UI.esc(chip.name)}</span>
        <span class="hm-chip-count">${chip.count}</span>
      </button>
    `).join('');

    filterBarEl.querySelectorAll('.hm-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.category;
        syncUrlParams();
        renderFilterChips();
        renderCareNotice();
        loadFilteredServices();
      });
    });
  }

  function renderCareNotice() {
    if (!noticeSlotEl) return;
    const cat = state.categories.find((c) => c.id === state.category);
    if (cat && cat.requiresVerification) {
      noticeSlotEl.innerHTML = `
        <div class="hm-notice mb-4">
          <i class="bi bi-shield-check"></i>
          <div>
            <strong>Verification and non-medical care notice.</strong>
            ${UI.esc(cat.verificationNotice)}
          </div>
        </div>
      `;
    } else if (state.category === 'all') {
      noticeSlotEl.innerHTML = `
        <div class="hm-notice hm-notice--sage mb-4">
          <i class="bi bi-info-circle"></i>
          <div>
            Childcare and elderly care requests undergo additional identity verification and pre-visit confirmation. They offer non-medical household support only and are not substitutes for professional medical care.
          </div>
        </div>
      `;
    } else {
      noticeSlotEl.innerHTML = '';
    }
  }

  function renderServices(items) {
    if (resultCountEl) {
      const label = items.length === 1 ? 'service available' : 'services available';
      resultCountEl.textContent = `${items.length} ${label}`;
    }

    if (!items.length) {
      UI.renderEmptyState(gridEl, {
        icon: 'bi-search',
        title: 'No matching services found',
        message: 'Try clearing your search term or switching back to all household service categories.',
        actionHtml: '<button type="button" class="btn btn-hm-outline" id="emptyResetFiltersBtn">Clear search and filters</button>'
      });
      const resetBtn = document.getElementById('emptyResetFiltersBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', resetFilters);
      }
      return;
    }

    gridEl.innerHTML = items.map((svc) => `
      <div class="col-md-6 col-xl-4">
        <article class="hm-service-card">
          <div class="hm-service-thumb">
            <img src="${UI.esc(svc.image)}" alt="${UI.esc(svc.name)} — ${UI.esc(UI.categoryLabel(svc.category))}" loading="lazy">
          </div>
          <div class="hm-service-body">
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <span class="hm-cat-tag">${UI.esc(UI.categoryLabel(svc.category))}</span>
              ${svc.requiresVerification ? '<span class="hm-notice-inline"><i class="bi bi-shield-check"></i>Verification required</span>' : ''}
            </div>
            <h3 class="h5 mb-2" style="font-family:var(--hm-font-display);font-weight:500;">${UI.esc(svc.name)}</h3>
            <p class="mb-3" style="font-size:14px;">${UI.esc(svc.shortDescription)}</p>
            <div class="hm-service-meta mt-auto">
              <span><i class="bi bi-clock"></i>${UI.esc(svc.defaultDuration)} hrs typical</span>
              <span><i class="bi bi-calendar-week"></i>${svc.requiresVerification ? 'Pre-verified' : 'Daily slots'}</span>
            </div>
            <div class="d-flex align-items-center justify-content-between gap-2 pt-3 border-top">
              <div class="lh-sm">
                <div class="hm-service-price">${UI.formatCurrency(svc.price)}</div>
                <div class="hm-service-unit">${UI.esc(svc.unit)}</div>
              </div>
              <a href="service-details.html?id=${encodeURIComponent(svc.id)}" class="btn btn-sm btn-hm-primary">View &amp; book</a>
            </div>
          </div>
        </article>
      </div>
    `).join('');
  }

  function syncUrlParams() {
    const url = new URL(window.location.href);
    if (state.category && state.category !== 'all') {
      url.searchParams.set('category', state.category);
    } else {
      url.searchParams.delete('category');
    }
    if (state.q.trim()) {
      url.searchParams.set('q', state.q.trim());
    } else {
      url.searchParams.delete('q');
    }
    window.history.replaceState({}, '', url);
  }

  function resetFilters() {
    state.category = 'all';
    state.q = '';
    state.sort = 'recommended';
    if (searchInputEl) searchInputEl.value = '';
    if (sortSelectEl) sortSelectEl.value = 'recommended';
    syncUrlParams();
    renderFilterChips();
    renderCareNotice();
    loadFilteredServices();
  }

  async function loadFilteredServices() {
    UI.renderCardSkeletons(gridEl, 6);
    try {
      const items = await API.services.list({
        category: state.category,
        q: state.q,
        sort: state.sort
      });
      renderServices(items);
      if (clearBtnEl) {
        clearBtnEl.classList.toggle('d-none', state.category === 'all' && !state.q.trim() && state.sort === 'recommended');
      }
    } catch (err) {
      if (resultCountEl) resultCountEl.textContent = 'Unavailable';
      UI.renderErrorState(gridEl, {
        title: 'Could not load services',
        message: err.message || 'Please check your connection and try again.',
        onRetry: loadFilteredServices
      });
    }
  }

  async function init() {
    gridEl = document.getElementById('servicesGrid');
    resultCountEl = document.getElementById('servicesResultCount');
    filterBarEl = document.getElementById('categoryFilterBar');
    noticeSlotEl = document.getElementById('categoryCareNotice');
    searchInputEl = document.getElementById('serviceSearchInput');
    sortSelectEl = document.getElementById('serviceSortSelect');
    clearBtnEl = document.getElementById('clearFiltersBtn');

    if (!gridEl) return;

    const initialCat = UI.getQueryParam('category');
    const initialQ = UI.getQueryParam('q');
    if (initialCat) state.category = initialCat;
    if (initialQ) {
      state.q = initialQ;
      if (searchInputEl) searchInputEl.value = initialQ;
    }

    UI.renderCardSkeletons(gridEl, 6);

    try {
      const [categories, allServices] = await Promise.all([
        API.services.listCategories(),
        API.services.list()
      ]);
      state.categories = categories;
      state.allServices = allServices;

      // Validate query category exists
      if (state.category !== 'all' && !categories.some((c) => c.id === state.category)) {
        state.category = 'all';
      }

      renderFilterChips();
      renderCareNotice();
      await loadFilteredServices();
    } catch (err) {
      UI.renderErrorState(gridEl, {
        title: 'Service catalog unavailable',
        message: err.message || 'Please try again in a moment.',
        onRetry: init
      });
    }

    if (searchInputEl) {
      searchInputEl.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          state.q = searchInputEl.value;
          syncUrlParams();
          loadFilteredServices();
        }, 180);
      });
    }

    if (sortSelectEl) {
      sortSelectEl.addEventListener('change', () => {
        state.sort = sortSelectEl.value;
        loadFilteredServices();
      });
    }

    if (clearBtnEl) {
      clearBtnEl.addEventListener('click', resetFilters);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
