/**
 * HomeMaade API Service Layer (Flask-Ready)
 *
 * Every data operation flows through this module so the frontend can switch from
 * temporary mock data (localStorage) to real Flask JSON endpoints by setting
 * `HOMEMAADE_CONFIG.USE_MOCK_API = false` without changing page scripts.
 *
 * Expected Flask REST endpoints:
 *   POST   /api/auth/login
 *   POST   /api/auth/register
 *   POST   /api/auth/logout
 *   GET    /api/auth/session
 *
 *   GET    /api/categories
 *   GET    /api/services?category=&q=&sort=
 *   GET    /api/services/<id_or_slug>
 *   POST   /api/services                   (admin)
 *   PATCH  /api/services/<id>              (admin)
 *   DELETE /api/services/<id>              (admin)
 *
 *   GET    /api/dashboard/summary
 *
 *   GET    /api/bookings?status=&q=&category=
 *   GET    /api/bookings/<id>
 *   POST   /api/bookings
 *   POST   /api/bookings/<id>/cancel
 *   PATCH  /api/bookings/<id>/status       (admin)
 *
 *   GET    /api/profile
 *   PATCH  /api/profile
 *   POST   /api/profile/password
 *   GET    /api/profile/addresses
 *   POST   /api/profile/addresses
 *   PATCH  /api/profile/addresses/<id>
 *   DELETE /api/profile/addresses/<id>
 *   POST   /api/profile/addresses/<id>/default
 *
 *   GET    /api/admin/overview
 *   GET    /api/admin/bookings?status=&category=&q=
 *   GET    /api/admin/customers?q=
 */
(function (global) {
  'use strict';

  const cfg = global.HOMEMAADE_CONFIG;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function checkForcedError() {
    try {
      const params = new URLSearchParams(global.location.search);
      if (params.get('state') === 'error') {
        const err = new Error('Could not reach the HomeMaade service right now. Please try again.');
        err.status = 503;
        throw err;
      }
    } catch (e) {
      if (e.status === 503) throw e;
    }
  }

  function isForcedEmpty() {
    try {
      return new URLSearchParams(global.location.search).get('state') === 'empty';
    } catch (_) {
      return false;
    }
  }

  /* ------------------------------------------------------------------------
     Real HTTP Client (used when USE_MOCK_API === false)
     ------------------------------------------------------------------------ */
  async function request(method, path, body, query) {
    let url = cfg.API_BASE_URL.replace(/\/+$/, '') + path;
    if (query) {
      const qs = new URLSearchParams();
      Object.keys(query).forEach((key) => {
        if (query[key] !== undefined && query[key] !== null && query[key] !== '') {
          qs.set(key, String(query[key]));
        }
      });
      const str = qs.toString();
      if (str) url += '?' + str;
    }

    const headers = { Accept: 'application/json' };
    const options = {
      method,
      headers,
      credentials: 'same-origin'
    };

    if (body !== undefined && body !== null) {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }

    // Attach Flask-WTF / CSRF token automatically when present in meta tag
    const csrfMeta = document.querySelector('meta[name="csrf-token"]');
    if (csrfMeta && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      headers['X-CSRFToken'] = csrfMeta.content;
    }

    const res = await fetch(url, options);
    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      data = null;
    }

    if (!res.ok) {
      const err = new Error((data && data.message) || `Request failed (${res.status}).`);
      err.status = res.status;
      err.fields = (data && data.errors) || null;
      throw err;
    }

    return data;
  }

  /* ------------------------------------------------------------------------
     Mock Store (localStorage persistence for frontend prototype)
     ------------------------------------------------------------------------ */
  function readStore() {
    try {
      const raw = global.localStorage.getItem(cfg.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === global.HOMEMAADE_MOCK_DATA.version) {
          ensureCustomerBuckets(parsed);
          // Keep built-in service images synced with latest static assets without wiping user bookings
          if (Array.isArray(parsed.services) && global.HOMEMAADE_MOCK_DATA.services) {
            const imgMap = new Map(global.HOMEMAADE_MOCK_DATA.services.map((s) => [s.id, s.image]));
            parsed.services.forEach((s) => {
              if (imgMap.has(s.id)) s.image = imgMap.get(s.id);
            });
          }
          return parsed;
        }
      }
    } catch (_) {
      /* ignore storage errors */
    }
    const seed = clone(global.HOMEMAADE_MOCK_DATA);
    ensureCustomerBuckets(seed);
    writeStore(seed);
    return seed;
  }

  function ensureCustomerBuckets(store) {
    if (!store.profiles) {
      store.profiles = {};
      if (store.profile && store.profile.id) {
        store.profiles[store.profile.id] = clone(store.profile);
      }
    }
    if (!store.addressesByCustomer) {
      store.addressesByCustomer = {};
      const ownerId = (store.profile && store.profile.id) || 'cust-101';
      store.addressesByCustomer[ownerId] = clone(store.addresses || []);
    }
  }

  function getCustomerProfile(store, custId) {
    ensureCustomerBuckets(store);
    if (store.profiles[custId]) {
      return store.profiles[custId];
    }
    const cust = store.customers.find((c) => c.id === custId);
    const derived = {
      id: custId,
      name: cust ? cust.name : 'Customer',
      email: cust ? cust.email : '',
      phone: cust ? cust.phone : '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      householdSize: '',
      preferredLanguage: 'English',
      communicationPreference: 'Phone & SMS updates',
      defaultInstructions: '',
      joinedDate: cust ? cust.joinedDate : todayIso(),
      role: 'customer'
    };
    store.profiles[custId] = derived;
    return derived;
  }

  function getCustomerAddresses(store, custId) {
    ensureCustomerBuckets(store);
    if (!Array.isArray(store.addressesByCustomer[custId])) {
      store.addressesByCustomer[custId] = [];
    }
    return store.addressesByCustomer[custId];
  }

  function writeStore(store) {
    try {
      global.localStorage.setItem(cfg.STORAGE_KEY, JSON.stringify(store));
    } catch (_) {
      /* ignore quota errors */
    }
  }

  function readSession() {
    try {
      const raw = global.localStorage.getItem(cfg.SESSION_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (s && s.email === 'priya.nair@example.com') {
        s.name = 'Divya Krishnan';
        s.email = 'divya.krishnan@example.com';
        writeSession(s);
      } else if (s && s.role === 'admin' && s.name === 'Kavya Menon') {
        s.name = 'Nithya Balasubramanian';
        writeSession(s);
      }
      return s;
    } catch (_) {
      return null;
    }
  }

  function writeSession(session) {
    try {
      if (session) {
        global.localStorage.setItem(cfg.SESSION_KEY, JSON.stringify(session));
      } else {
        global.localStorage.removeItem(cfg.SESSION_KEY);
      }
    } catch (_) {
      /* ignore */
    }
  }

  function activeCustomerId(store) {
    const session = readSession();
    return (session && session.id) || (store.profile && store.profile.id) || 'cust-101';
  }

  function requireSession(role) {
    const session = readSession();
    if (!session) {
      const err = new Error('Please sign in to continue.');
      err.status = 401;
      throw err;
    }
    if (role && session.role !== role) {
      const err = new Error('You do not have permission to access this resource.');
      err.status = 403;
      throw err;
    }
    return session;
  }

  function calcEstimatedTotal(service, duration) {
    const d = Number(duration) || Number(service.defaultDuration) || 2;
    if (service.unit === 'per hour') {
      return Math.round(Number(service.price) * d);
    }
    // Session-based services apply base price for standard duration, extra proportional for longer
    const baseDur = Number(service.defaultDuration) || 2;
    if (d <= baseDur) {
      return Math.round(Number(service.price));
    }
    const extraHours = d - baseDur;
    const hourlyExtra = Math.round((Number(service.price) / baseDur) * 0.8);
    return Math.round(Number(service.price) + extraHours * hourlyExtra);
  }

  function nowIso() {
    return new Date().toISOString().slice(0, 19);
  }

  function slugify(str) {
    return String(str || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /* ------------------------------------------------------------------------
     API Modules
     ------------------------------------------------------------------------ */
  const auth = {
    async login(credentials) {
      if (!cfg.USE_MOCK_API) {
        return request('POST', '/auth/login', credentials);
      }
      await delay(cfg.MOCK_LATENCY_MS + 100);
      checkForcedError();

      const email = String(credentials.email || '').trim().toLowerCase();
      const password = String(credentials.password || '');

      if (!email || !password) {
        const err = new Error('Please enter both your email address and password.');
        err.status = 400;
        throw err;
      }

      const store = readStore();
      const isAdmin = email === 'admin@homemaade.example' || email === 'admin@homemaade.com';

      if (isAdmin) {
        const adminSession = {
          id: 'admin-1',
          name: 'Nithya Balasubramanian',
          email,
          role: 'admin',
          loggedInAt: nowIso()
        };
        writeSession(adminSession);
        return { user: clone(adminSession) };
      }

      const existing = store.customers.find((c) => c.email.toLowerCase() === email);
      const user = existing
        ? { id: existing.id, name: existing.name, email: existing.email, phone: existing.phone, role: 'customer' }
        : {
            id: store.profile.id,
            name: store.profile.name,
            email: email || store.profile.email,
            phone: store.profile.phone,
            role: 'customer'
          };

      writeSession(Object.assign({}, user, { loggedInAt: nowIso() }));
      return { user: clone(user) };
    },

    async register(payload) {
      if (!cfg.USE_MOCK_API) {
        return request('POST', '/auth/register', payload);
      }
      await delay(cfg.MOCK_LATENCY_MS + 120);
      checkForcedError();

      const store = readStore();
      const email = String(payload.email || '').trim().toLowerCase();
      if (store.customers.some((c) => c.email.toLowerCase() === email)) {
        const err = new Error('An account with this email address already exists.');
        err.status = 409;
        err.fields = { email: 'This email is already registered.' };
        throw err;
      }

      const newCustomer = {
        id: 'cust-' + (100 + store.customers.length + 1),
        name: String(payload.name || '').trim(),
        email,
        phone: String(payload.phone || '').trim(),
        joinedDate: todayIso(),
        city: String(payload.city || 'Chennai').trim(),
        status: 'active',
        notes: ''
      };

      store.customers.unshift(newCustomer);
      ensureCustomerBuckets(store);
      const newProfile = {
        id: newCustomer.id,
        name: newCustomer.name,
        email: newCustomer.email,
        phone: newCustomer.phone,
        emergencyContactName: '',
        emergencyContactPhone: '',
        householdSize: '',
        preferredLanguage: 'English',
        communicationPreference: 'Phone & SMS updates',
        defaultInstructions: '',
        joinedDate: newCustomer.joinedDate,
        role: 'customer'
      };
      store.profiles[newCustomer.id] = newProfile;
      store.addressesByCustomer[newCustomer.id] = [];

      if (payload.address && payload.address.trim()) {
        store.addressesByCustomer[newCustomer.id].push({
          id: 'addr-' + Date.now(),
          label: 'Home',
          recipient: newCustomer.name,
          phone: newCustomer.phone,
          line1: payload.address.trim(),
          line2: '',
          city: newCustomer.city,
          state: '',
          pincode: '',
          landmark: '',
          isDefault: true
        });
      }

      writeStore(store);
      const session = {
        id: newCustomer.id,
        name: newCustomer.name,
        email: newCustomer.email,
        phone: newCustomer.phone,
        role: 'customer',
        loggedInAt: nowIso()
      };
      writeSession(session);
      return { user: clone(session) };
    },

    async logout() {
      if (!cfg.USE_MOCK_API) {
        return request('POST', '/auth/logout');
      }
      await delay(80);
      writeSession(null);
      return { ok: true };
    },

    getSessionSync() {
      return readSession();
    },

    async getSession() {
      if (!cfg.USE_MOCK_API) {
        return request('GET', '/auth/session');
      }
      return { user: readSession() };
    }
  };

  const services = {
    async listCategories() {
      if (!cfg.USE_MOCK_API) {
        return request('GET', '/categories');
      }
      await delay(60);
      checkForcedError();
      const store = readStore();
      return clone(store.categories);
    },

    async list(params = {}) {
      if (!cfg.USE_MOCK_API) {
        return request('GET', '/services', null, params);
      }
      await delay(cfg.MOCK_LATENCY_MS);
      checkForcedError();

      if (isForcedEmpty()) {
        return [];
      }

      const store = readStore();
      let items = store.services.slice();

      if (!params.includeInactive) {
        items = items.filter((s) => s.active !== false);
      }

      if (params.category && params.category !== 'all') {
        items = items.filter((s) => s.category === params.category);
      }

      if (params.featured) {
        items = items.filter((s) => s.featured);
      }

      if (params.q && String(params.q).trim()) {
        const needle = String(params.q).trim().toLowerCase();
        items = items.filter((s) => {
          const cat = store.categories.find((c) => c.id === s.category);
          const haystack = [
            s.name,
            s.shortDescription,
            s.description,
            cat ? cat.name : ''
          ].join(' ').toLowerCase();
          return haystack.includes(needle);
        });
      }

      switch (params.sort) {
        case 'price_asc':
          items.sort((a, b) => a.price - b.price);
          break;
        case 'price_desc':
          items.sort((a, b) => b.price - a.price);
          break;
        case 'name_asc':
          items.sort((a, b) => a.name.localeCompare(b.name));
          break;
        default:
          // Keep featured services first, preserving logical category order
          items.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
          break;
      }

      return clone(items);
    },

    async getById(idOrSlug) {
      if (!cfg.USE_MOCK_API) {
        return request('GET', `/services/${encodeURIComponent(idOrSlug)}`);
      }
      await delay(cfg.MOCK_LATENCY_MS);
      checkForcedError();

      const store = readStore();
      const found = store.services.find(
        (s) => s.id === idOrSlug || s.slug === idOrSlug
      );
      if (!found) {
        const err = new Error('The requested household service could not be found.');
        err.status = 404;
        throw err;
      }
      const category = store.categories.find((c) => c.id === found.category) || null;
      return { service: clone(found), category: clone(category) };
    },

    async create(payload) {
      if (!cfg.USE_MOCK_API) {
        return request('POST', '/services', payload);
      }
      await delay(cfg.MOCK_LATENCY_MS);
      checkForcedError();
      requireSession('admin');

      const store = readStore();
      const cat = store.categories.find((c) => c.id === payload.category) || store.categories[0];
      const baseSlug = slugify(payload.name) || 'service';
      const newService = {
        id: `svc-${baseSlug}-${Date.now().toString().slice(-4)}`,
        slug: `${baseSlug}-${Date.now().toString().slice(-4)}`,
        category: cat.id,
        name: String(payload.name || '').trim(),
        shortDescription: String(payload.shortDescription || '').trim(),
        description: String(payload.description || payload.shortDescription || '').trim(),
        price: Number(payload.price) || 400,
        unit: payload.unit === 'per session' ? 'per session' : 'per hour',
        defaultDuration: Number(payload.defaultDuration) || 2,
        minDuration: 1,
        maxDuration: 8,
        durationOptions: [2, 3, 4, 6],
        availability: String(payload.availability || 'Daily, 8:00 AM – 7:00 PM').trim(),
        active: payload.active !== false,
        featured: Boolean(payload.featured),
        requiresVerification: cat.requiresVerification || Boolean(payload.requiresVerification),
        image: cat.image,
        included: Array.isArray(payload.included) && payload.included.length
          ? payload.included
          : ['Standard household checklist confirmed before arrival', 'Careful wrap-up and tidy handover'],
        notIncluded: ['Specialized repair or medical services'],
        prepNote: String(payload.prepNote || 'Please share access notes or specific requirements while booking.').trim()
      };

      store.services.unshift(newService);
      writeStore(store);
      return clone(newService);
    },

    async update(id, payload) {
      if (!cfg.USE_MOCK_API) {
        return request('PATCH', `/services/${encodeURIComponent(id)}`, payload);
      }
      await delay(cfg.MOCK_LATENCY_MS);
      checkForcedError();
      requireSession('admin');

      const store = readStore();
      const idx = store.services.findIndex((s) => s.id === id);
      if (idx === -1) {
        const err = new Error('Service not found.');
        err.status = 404;
        throw err;
      }

      const current = store.services[idx];
      const nextCatId = payload.category || current.category;
      const cat = store.categories.find((c) => c.id === nextCatId);
      store.services[idx] = Object.assign({}, current, payload, {
        id: current.id,
        image: cat ? cat.image : current.image,
        price: payload.price !== undefined ? Number(payload.price) : current.price,
        requiresVerification: cat ? cat.requiresVerification || Boolean(payload.requiresVerification) : current.requiresVerification
      });
      writeStore(store);
      return clone(store.services[idx]);
    },

    async remove(id) {
      if (!cfg.USE_MOCK_API) {
        return request('DELETE', `/services/${encodeURIComponent(id)}`);
      }
      await delay(cfg.MOCK_LATENCY_MS);
      requireSession('admin');
      const store = readStore();
      store.services = store.services.filter((s) => s.id !== id);
      writeStore(store);
      return { ok: true };
    }
  };

  const bookings = {
    estimateTotal(service, duration) {
      return calcEstimatedTotal(service, duration);
    },

    async list(params = {}) {
      if (!cfg.USE_MOCK_API) {
        return request('GET', '/bookings', null, params);
      }
      await delay(cfg.MOCK_LATENCY_MS);
      checkForcedError();
      const session = requireSession(params.all ? 'admin' : 'customer');
      if (isForcedEmpty()) return [];

      const store = readStore();
      let items = store.bookings.slice();

      if (!params.all) {
        items = items.filter((b) => b.customerId === session.id);
      }

      if (params.status && params.status !== 'all') {
        items = items.filter((b) => b.status === params.status);
      }

      if (params.category && params.category !== 'all') {
        items = items.filter((b) => b.category === params.category);
      }

      if (params.q && String(params.q).trim()) {
        const needle = String(params.q).trim().toLowerCase();
        items = items.filter((b) =>
          [b.id, b.serviceName, b.customerName, b.address, b.status]
            .join(' ')
            .toLowerCase()
            .includes(needle)
        );
      }

      items.sort((a, b) => (b.date + 'T' + b.time).localeCompare(a.date + 'T' + a.time));
      return clone(items);
    },

    async getById(id) {
      if (!cfg.USE_MOCK_API) {
        return request('GET', `/bookings/${encodeURIComponent(id)}`);
      }
      await delay(cfg.MOCK_LATENCY_MS);
      checkForcedError();
      const session = requireSession();

      const store = readStore();
      const found = store.bookings.find((b) => b.id === id);
      if (!found) {
        const err = new Error(`Booking "${id}" could not be found.`);
        err.status = 404;
        throw err;
      }
      if (session.role !== 'admin' && found.customerId !== session.id) {
        const err = new Error('You do not have permission to view this booking.');
        err.status = 403;
        throw err;
      }
      const service = store.services.find((s) => s.id === found.serviceId) || null;
      const category = store.categories.find((c) => c.id === found.category) || null;
      return { booking: clone(found), service: clone(service), category: clone(category) };
    },

    async create(payload) {
      if (!cfg.USE_MOCK_API) {
        return request('POST', '/bookings', payload);
      }
      await delay(cfg.MOCK_LATENCY_MS + 140);
      checkForcedError();
      const session = requireSession('customer');

      const store = readStore();
      const service = store.services.find((s) => s.id === payload.serviceId);
      if (!service) {
        const err = new Error('Selected service is no longer available.');
        err.status = 400;
        throw err;
      }

      const nextNum = store.bookingSequence || 1050;
      store.bookingSequence = nextNum + 1;
      const newId = `HM-${new Date().getFullYear()}-${nextNum}`;
      const custId = session.id;
      const duration = Number(payload.duration) || service.defaultDuration;
      const total = calcEstimatedTotal(service, duration);
      const ts = nowIso();

      const booking = {
        id: newId,
        customerId: custId,
        customerName: String(payload.customerName || '').trim(),
        phone: String(payload.phone || '').trim(),
        serviceId: service.id,
        serviceName: service.name,
        category: service.category,
        date: payload.date,
        time: payload.time,
        duration,
        address: String(payload.address || '').trim(),
        instructions: String(payload.instructions || '').trim(),
        careRequirements: payload.careRequirements ? clone(payload.careRequirements) : null,
        careAcknowledgement: Boolean(payload.careAcknowledgement),
        requiresVerification: Boolean(service.requiresVerification),
        status: 'pending',
        assignedHelper: service.requiresVerification ? 'Verification in progress' : 'Pending assignment',
        unitPrice: service.price,
        estimatedTotal: total,
        createdAt: ts,
        history: [
          {
            status: 'pending',
            timestamp: ts,
            note: service.requiresVerification
              ? 'Request submitted. A HomeMaade coordinator will verify care requirements before confirmation.'
              : 'Booking request submitted by customer.'
          }
        ]
      };

      store.bookings.unshift(booking);
      writeStore(store);
      return clone(booking);
    },

    async cancel(id, reason) {
      if (!cfg.USE_MOCK_API) {
        return request('POST', `/bookings/${encodeURIComponent(id)}/cancel`, { reason });
      }
      await delay(cfg.MOCK_LATENCY_MS);
      checkForcedError();
      const session = requireSession();

      const store = readStore();
      const idx = store.bookings.findIndex((b) => b.id === id);
      if (idx === -1) {
        const err = new Error('Booking not found.');
        err.status = 404;
        throw err;
      }

      const b = store.bookings[idx];
      if (session.role !== 'admin' && b.customerId !== session.id) {
        const err = new Error('You do not have permission to cancel this booking.');
        err.status = 403;
        throw err;
      }
      if (!cfg.CANCELLATION_ALLOWED_STATUSES.includes(b.status)) {
        const err = new Error('This booking can no longer be cancelled online. Please contact HomeMaade support.');
        err.status = 400;
        throw err;
      }

      b.status = 'cancelled';
      b.assignedHelper = 'Not assigned';
      b.history = b.history || [];
      b.history.push({
        status: 'cancelled',
        timestamp: nowIso(),
        note: reason && reason.trim()
          ? `Cancelled by customer — ${reason.trim()}`
          : 'Cancelled by customer.'
      });

      writeStore(store);
      return clone(b);
    },

    async updateStatus(id, nextStatus, note, assignedHelper) {
      if (!cfg.USE_MOCK_API) {
        return request('PATCH', `/bookings/${encodeURIComponent(id)}/status`, {
          status: nextStatus,
          note,
          assignedHelper
        });
      }
      await delay(cfg.MOCK_LATENCY_MS);
      checkForcedError();
      requireSession('admin');

      const allowed = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
      if (!allowed.includes(nextStatus)) {
        const err = new Error('Invalid booking status.');
        err.status = 400;
        throw err;
      }

      const store = readStore();
      const b = store.bookings.find((item) => item.id === id);
      if (!b) {
        const err = new Error('Booking not found.');
        err.status = 404;
        throw err;
      }

      b.status = nextStatus;
      if (assignedHelper !== undefined) {
        b.assignedHelper = assignedHelper.trim() || b.assignedHelper;
      }
      b.history = b.history || [];
      b.history.push({
        status: nextStatus,
        timestamp: nowIso(),
        note: note && note.trim()
          ? note.trim()
          : `Status updated to ${nextStatus.replace('_', ' ')} by admin.`
      });

      writeStore(store);
      return clone(b);
    }
  };

  const dashboard = {
    async getCustomerSummary() {
      if (!cfg.USE_MOCK_API) {
        return request('GET', '/dashboard/summary');
      }
      await delay(cfg.MOCK_LATENCY_MS);
      checkForcedError();
      const session = requireSession('customer');

      const store = readStore();
      const custId = session.id;
      const mine = isForcedEmpty() ? [] : store.bookings.filter((b) => b.customerId === custId);
      const today = todayIso();

      const counts = {
        total: mine.length,
        pending: mine.filter((b) => b.status === 'pending').length,
        confirmed: mine.filter((b) => b.status === 'confirmed' || b.status === 'in_progress').length,
        completed: mine.filter((b) => b.status === 'completed').length,
        cancelled: mine.filter((b) => b.status === 'cancelled').length
      };

      const upcoming = mine
        .filter((b) => ['pending', 'confirmed', 'in_progress'].includes(b.status) && b.date >= today)
        .sort((a, b) => (a.date + 'T' + a.time).localeCompare(b.date + 'T' + b.time));

      const recent = mine
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5);

      const prof = getCustomerProfile(store, custId);
      const addrs = getCustomerAddresses(store, custId);

      return {
        profile: clone(prof),
        counts,
        upcoming: clone(upcoming),
        recent: clone(recent),
        defaultAddress: clone(addrs.find((a) => a.isDefault) || addrs[0] || null)
      };
    }
  };

  const profile = {
    async get() {
      if (!cfg.USE_MOCK_API) {
        return request('GET', '/profile');
      }
      await delay(cfg.MOCK_LATENCY_MS);
      checkForcedError();
      const session = requireSession('customer');
      const store = readStore();
      return {
        profile: clone(getCustomerProfile(store, session.id)),
        addresses: clone(getCustomerAddresses(store, session.id))
      };
    },

    async update(payload) {
      if (!cfg.USE_MOCK_API) {
        return request('PATCH', '/profile', payload);
      }
      await delay(cfg.MOCK_LATENCY_MS);
      checkForcedError();
      const session = requireSession('customer');

      const store = readStore();
      const currentProf = getCustomerProfile(store, session.id);
      const updatedProf = Object.assign({}, currentProf, payload, { id: session.id });
      store.profiles[session.id] = updatedProf;
      if (store.profile && store.profile.id === session.id) {
        store.profile = clone(updatedProf);
      }

      const cust = store.customers.find((c) => c.id === session.id);
      if (cust) {
        cust.name = updatedProf.name;
        cust.phone = updatedProf.phone;
        cust.email = updatedProf.email;
      }

      writeSession(Object.assign({}, session, {
        name: updatedProf.name,
        email: updatedProf.email,
        phone: updatedProf.phone
      }));

      writeStore(store);
      return clone(updatedProf);
    },

    async changePassword(payload) {
      if (!cfg.USE_MOCK_API) {
        return request('POST', '/profile/password', payload);
      }
      await delay(cfg.MOCK_LATENCY_MS);
      checkForcedError();
      requireSession('customer');
      if (!payload.currentPassword || !payload.newPassword || payload.newPassword.length < 8) {
        const err = new Error('New password must be at least 8 characters long.');
        err.status = 400;
        throw err;
      }
      return { ok: true };
    },

    async addAddress(addr) {
      if (!cfg.USE_MOCK_API) {
        return request('POST', '/profile/addresses', addr);
      }
      await delay(cfg.MOCK_LATENCY_MS);
      const session = requireSession('customer');
      const store = readStore();
      const list = getCustomerAddresses(store, session.id);
      const prof = getCustomerProfile(store, session.id);
      const newAddr = Object.assign({
        id: 'addr-' + Date.now(),
        label: 'Home',
        recipient: prof.name,
        phone: prof.phone,
        line1: '',
        line2: '',
        city: '',
        state: '',
        pincode: '',
        landmark: '',
        isDefault: list.length === 0
      }, addr);

      if (newAddr.isDefault) {
        list.forEach((a) => { a.isDefault = false; });
      }
      list.push(newAddr);
      writeStore(store);
      return clone(newAddr);
    },

    async updateAddress(id, addr) {
      if (!cfg.USE_MOCK_API) {
        return request('PATCH', `/profile/addresses/${encodeURIComponent(id)}`, addr);
      }
      await delay(cfg.MOCK_LATENCY_MS);
      const session = requireSession('customer');
      const store = readStore();
      const list = getCustomerAddresses(store, session.id);
      const idx = list.findIndex((a) => a.id === id);
      if (idx === -1) {
        const err = new Error('Address not found.');
        err.status = 404;
        throw err;
      }
      if (addr.isDefault) {
        list.forEach((a) => { a.isDefault = false; });
      }
      list[idx] = Object.assign({}, list[idx], addr, { id });
      writeStore(store);
      return clone(list[idx]);
    },

    async removeAddress(id) {
      if (!cfg.USE_MOCK_API) {
        return request('DELETE', `/profile/addresses/${encodeURIComponent(id)}`);
      }
      await delay(cfg.MOCK_LATENCY_MS);
      const session = requireSession('customer');
      const store = readStore();
      const list = getCustomerAddresses(store, session.id);
      const removed = list.find((a) => a.id === id);
      const next = list.filter((a) => a.id !== id);
      if (removed && removed.isDefault && next.length > 0) {
        next[0].isDefault = true;
      }
      store.addressesByCustomer[session.id] = next;
      writeStore(store);
      return { ok: true };
    },

    async setDefaultAddress(id) {
      if (!cfg.USE_MOCK_API) {
        return request('POST', `/profile/addresses/${encodeURIComponent(id)}/default`);
      }
      await delay(100);
      const session = requireSession('customer');
      const store = readStore();
      const list = getCustomerAddresses(store, session.id);
      list.forEach((a) => { a.isDefault = a.id === id; });
      writeStore(store);
      return clone(list);
    }
  };

  const admin = {
    async getOverview() {
      if (!cfg.USE_MOCK_API) {
        return request('GET', '/admin/overview');
      }
      await delay(cfg.MOCK_LATENCY_MS);
      checkForcedError();
      requireSession('admin');

      const store = readStore();
      const allBookings = isForcedEmpty() ? [] : store.bookings;

      const counts = {
        totalBookings: allBookings.length,
        pending: allBookings.filter((b) => b.status === 'pending').length,
        confirmed: allBookings.filter((b) => b.status === 'confirmed').length,
        inProgress: allBookings.filter((b) => b.status === 'in_progress').length,
        completed: allBookings.filter((b) => b.status === 'completed').length,
        cancelled: allBookings.filter((b) => b.status === 'cancelled').length,
        customers: store.customers.length,
        activeServices: store.services.filter((s) => s.active !== false).length,
        totalServices: store.services.length
      };

      const categoryBreakdown = store.categories.map((cat) => {
        const count = allBookings.filter((b) => b.category === cat.id).length;
        return { id: cat.id, name: cat.name, count };
      });

      const estimatedValue = allBookings
        .filter((b) => b.status !== 'cancelled')
        .reduce((sum, b) => sum + (Number(b.estimatedTotal) || 0), 0);

      return {
        counts,
        estimatedValue,
        categoryBreakdown,
        bookings: clone(allBookings.sort((a, b) => (b.date + 'T' + b.time).localeCompare(a.date + 'T' + a.time))),
        services: clone(store.services),
        customers: clone(store.customers),
        categories: clone(store.categories)
      };
    },

    async listCustomers(params = {}) {
      if (!cfg.USE_MOCK_API) {
        return request('GET', '/admin/customers', null, params);
      }
      await delay(120);
      requireSession('admin');
      const store = readStore();
      let list = store.customers.map((c) => {
        const custBookings = store.bookings.filter((b) => b.customerId === c.id);
        return Object.assign({}, c, { bookingCount: custBookings.length });
      });
      if (params.q && params.q.trim()) {
        const needle = params.q.trim().toLowerCase();
        list = list.filter((c) =>
          [c.name, c.email, c.phone, c.city].join(' ').toLowerCase().includes(needle)
        );
      }
      return list;
    },

    resetDemoData() {
      requireSession('admin');
      const seed = clone(global.HOMEMAADE_MOCK_DATA);
      ensureCustomerBuckets(seed);
      writeStore(seed);
      return seed;
    }
  };

  global.HomeMaadeAPI = {
    auth,
    services,
    bookings,
    dashboard,
    profile,
    admin,
    config: cfg
  };
})(window);
