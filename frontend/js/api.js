/**
 * RxFlow API service layer — all backend communication goes through here.
 */
class RxFlowAPI {
  constructor() {
    this.baseUrl = window.RXFLOW_CONFIG.API_BASE_URL;
    this.token = localStorage.getItem('rxflow_token');
    this.user = JSON.parse(localStorage.getItem('rxflow_user') || 'null');
  }

  setAuth(token, user) {
    this.token = token;
    this.user = user;
    localStorage.setItem('rxflow_token', token);
    localStorage.setItem('rxflow_user', JSON.stringify(user));
  }

  clearAuth() {
    this.token = null;
    this.user = null;
    localStorage.removeItem('rxflow_token');
    localStorage.removeItem('rxflow_user');
  }

  async request(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;

    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (res.status === 401) {
      this.clearAuth();
      window.location.reload();
      throw new Error('Session expired');
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Request failed (${res.status})`);
    }

    if (res.status === 204) return null;
    return res.json();
  }

  /* ---- Auth ---- */
  login(email, password) {
    return this.request('POST', '/auth/login', { email, password });
  }

  /* ---- Medicines ---- */
  getMedicines(search) {
    const q = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.request('GET', `/medicines${q}`);
  }
  createMedicine(data) { return this.request('POST', '/medicines', data); }
  deleteMedicine(id) { return this.request('DELETE', `/medicines/${id}`); }
  adjustStock(id, delta) { return this.request('PATCH', `/medicines/${id}/stock`, { delta }); }
  getInventoryAlerts() { return this.request('GET', '/medicines/inventory/alerts'); }

  /* ---- Suppliers ---- */
  getSuppliers() { return this.request('GET', '/suppliers'); }
  createSupplier(data) { return this.request('POST', '/suppliers', data); }
  deleteSupplier(id) { return this.request('DELETE', `/suppliers/${id}`); }

  /* ---- Users ---- */
  getUsers() { return this.request('GET', '/users'); }
  createUser(data) { return this.request('POST', '/users', data); }
  deleteUser(id) { return this.request('DELETE', `/users/${id}`); }

  /* ---- Prescriptions ---- */
  getPrescriptions() { return this.request('GET', '/prescriptions'); }
  createPrescription(data) { return this.request('POST', '/prescriptions', data); }
  updatePrescriptionStatus(id, status) {
    return this.request('PATCH', `/prescriptions/${id}/status`, { status });
  }

  /* ---- Orders / Billing ---- */
  getOrders() { return this.request('GET', '/orders'); }
  createOrder(data) { return this.request('POST', '/billing', data); }

  /* ---- Dashboard ---- */
  getAdminDashboard() { return this.request('GET', '/dashboard/admin'); }
  getPharmacistDashboard() { return this.request('GET', '/dashboard/pharmacist'); }
  getCustomerDashboard() { return this.request('GET', '/dashboard/customer'); }
  getSalesDashboard() { return this.request('GET', '/dashboard/sales'); }
}

window.api = new RxFlowAPI();

/** Map API medicine shape → prototype UI shape */
function mapMedicine(m) {
  return {
    id: m.id,
    name: m.name,
    category: m.category,
    batch: m.batch,
    exp: m.expiryDate,
    price: Number(m.price),
    stock: Number(m.stock),
    reorder: Number(m.reorderLevel),
    supplier: m.supplier?.name || '—',
    supplierId: m.supplierId,
    status: m.status,
  };
}

function mapSupplier(s, medicineCount) {
  return {
    id: s.id,
    name: s.name,
    contact: s.contact || '—',
    email: s.email || '—',
    items: medicineCount ?? s.medicines?.length ?? 0,
    status: s.status,
    lastOrder: s.lastOrder || '—',
  };
}

function mapUser(u) {
  const roleMap = { admin: 'Admin', pharmacist: 'Pharmacist', customer: 'Customer' };
  return {
    id: u.id,
    name: u.name,
    role: roleMap[u.role] || u.role,
    email: u.email,
    status: u.status,
  };
}

function mapPrescription(p) {
  return {
    id: p.id.slice(0, 8).toUpperCase(),
    rawId: p.id,
    customer: p.customer?.name || 'Unknown',
    doctor: p.doctorName || 'Pending review',
    date: p.createdAt?.slice(0, 10) || '—',
    items: p.items,
    status: p.status,
  };
}

function mapOrder(o) {
  const items = o.items?.map((i) => `${i.medicine?.name || 'Item'} ×${i.quantity}`).join(', ') || '—';
  return {
    id: o.id.slice(0, 8).toUpperCase(),
    rawId: o.id,
    date: o.createdAt?.slice(0, 10) || '—',
    items,
    total: Number(o.total),
    status: o.status,
  };
}

function mapTransaction(o) {
  return {
    id: `INV-${o.id.slice(0, 8).toUpperCase()}`,
    customer: o.customer?.name || 'Walk-in',
    items: o.items?.length ?? 0,
    amount: Number(o.total),
    date: o.createdAt?.slice(0, 10) || '—',
    mode: o.paymentMode,
  };
}

function fmt(n) { return '₹' + Number(n).toLocaleString('en-IN'); }

function stockStatus(stock, reorder) {
  if (stock === 0) return { label: 'Critical', cls: 'danger' };
  if (stock <= reorder) return { label: 'Low', cls: 'amber' };
  return { label: 'Healthy', cls: 'teal' };
}

function dotsHtml(stock, reorder) {
  const capacity = reorder * 3;
  const filled = Math.max(0, Math.min(5, Math.round((stock / capacity) * 5)));
  const st = stockStatus(stock, reorder);
  let html = '<span class="dots">';
  for (let i = 0; i < 5; i++) {
    html += `<span class="${i < filled ? 'fill-' + st.cls : ''}"></span>`;
  }
  html += '</span>';
  return html;
}

function initials(name) {
  return name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
}
