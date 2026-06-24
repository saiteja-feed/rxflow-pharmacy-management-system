/* ======================= STATE ======================= */
let medicines = [];
let suppliers = [];
let users = [];
let prescriptions = [];
let orders = [];
let transactions = [];
let cart = [];
let currentUser = null;
let adminDash = null;
let salesDash = null;
let pharmDash = null;
let custDash = null;

const nextStatus = { Pending: 'Verified', Verified: 'Dispensed', Dispensed: 'Dispensed' };
const roleMap = { Admin: 'admin', Pharmacist: 'pharmacist', Customer: 'customer' };

/* ======================= AUTH ======================= */
async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errEl = document.getElementById('loginError');
  errEl.textContent = '';

  try {
    const res = await api.login(email, password);
    api.setAuth(res.accessToken, res.user);
    currentUser = res.user;
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('appShell').style.display = 'block';
    initApp();
  } catch (err) {
    errEl.textContent = err.message || 'Login failed';
  }
}

function logout() {
  api.clearAuth();
  window.location.reload();
}

/* ======================= INIT ======================= */
async function initApp() {
  currentUser = api.user;
  const role = currentUser.role;
  document.body.setAttribute('data-role', role);

  document.getElementById('sessionName').textContent = currentUser.name;
  document.getElementById('sessionRole').textContent =
    role.charAt(0).toUpperCase() + role.slice(1);
  document.getElementById('sessionAvatar').textContent = initials(currentUser.name);

  document.getElementById('roleTabs').style.display = 'none';

  ['admin', 'pharmacist', 'customer'].forEach((r) => {
    document.getElementById('sidebar-' + r).style.display = r === role ? 'block' : 'none';
    document.getElementById('main-' + r).style.display = r === role ? 'block' : 'none';
  });

  if (role === 'customer') {
    const welcome = document.querySelector('#cust-overview .page-head h2');
    if (welcome) welcome.textContent = `Welcome back, ${currentUser.name.split(' ')[1] || currentUser.name}`;
  }

  await loadAllData();
  renderAll();
  renderAdminCharts();
}

async function loadAllData() {
  const role = currentUser.role;
  const tasks = [api.getMedicines().then((d) => { medicines = d.map(mapMedicine); })];

  if (role === 'admin') {
    tasks.push(
      api.getSuppliers().then((d) => {
        suppliers = d.map((s) => mapSupplier(s, medicines.filter((m) => m.supplier === s.name).length));
      }),
      api.getUsers().then((d) => { users = d.map(mapUser); }),
      api.getPrescriptions().then((d) => { prescriptions = d.map(mapPrescription); }),
      api.getOrders().then((d) => {
        orders = d.map(mapOrder);
        transactions = d.map(mapTransaction);
      }),
      api.getAdminDashboard().then((d) => { adminDash = d; }),
      api.getSalesDashboard().then((d) => { salesDash = d; }),
    );
  } else if (role === 'pharmacist') {
    tasks.push(
      api.getPrescriptions().then((d) => { prescriptions = d.map(mapPrescription); }),
      api.getOrders().then((d) => { transactions = d.map(mapTransaction); }),
      api.getPharmacistDashboard().then((d) => { pharmDash = d; }),
    );
  } else if (role === 'customer') {
    tasks.push(
      api.getPrescriptions().then((d) => { prescriptions = d.map(mapPrescription); }),
      api.getOrders().then((d) => { orders = d.map(mapOrder); }),
      api.getCustomerDashboard().then((d) => { custDash = d; }),
    );
  }

  await Promise.all(tasks);

  if (role === 'admin' && suppliers.length) {
    suppliers = suppliers.map((s) => ({
      ...s,
      items: medicines.filter((m) => m.supplier === s.name).length,
    }));
  }
}

/* ======================= ROLE / NAV ======================= */
function switchRole(role) { /* disabled in production — role from JWT */ }

function switchModule(role, panelId, btn) {
  const main = document.getElementById('main-' + role);
  main.querySelectorAll('.module-panel').forEach((p) =>
    p.classList.toggle('active', p.id === panelId),
  );
  document.getElementById('sidebar-' + role).querySelectorAll('.nav-item').forEach((n) =>
    n.classList.toggle('active', n === btn),
  );
}

/* ======================= MODALS ======================= */
function openModal(id) {
  if (id === 'modalMedicine') {
    const sel = document.getElementById('m_supplier');
    sel.innerHTML = suppliers.map((s) => `<option value="${s.id}">${s.name}</option>`).join('');
  }
  document.getElementById(id).classList.add('show');
}
function closeModal(id) { document.getElementById(id).classList.remove('show'); }

async function addMedicine() {
  const name = document.getElementById('m_name').value.trim();
  if (!name) { alert('Please enter a medicine name.'); return; }
  try {
    await api.createMedicine({
      name,
      category: document.getElementById('m_category').value || 'General',
      batch: document.getElementById('m_batch').value || '—',
      expiryDate: document.getElementById('m_exp').value || '2030-01-01',
      price: Number(document.getElementById('m_price').value) || 0,
      stock: Number(document.getElementById('m_stock').value) || 0,
      reorderLevel: Number(document.getElementById('m_reorder').value) || 50,
      supplierId: document.getElementById('m_supplier').value || undefined,
    });
    closeModal('modalMedicine');
    ['m_name', 'm_category', 'm_batch', 'm_price', 'm_stock', 'm_reorder', 'm_exp'].forEach((id) => {
      document.getElementById(id).value = '';
    });
    await loadAllData();
    renderAll();
  } catch (err) { alert(err.message); }
}

async function addSupplier() {
  const name = document.getElementById('s_name').value.trim();
  if (!name) { alert('Please enter a supplier name.'); return; }
  try {
    await api.createSupplier({
      name,
      contact: document.getElementById('s_contact').value || undefined,
      email: document.getElementById('s_email').value || undefined,
    });
    closeModal('modalSupplier');
    ['s_name', 's_contact', 's_email'].forEach((id) => { document.getElementById(id).value = ''; });
    await loadAllData();
    renderSuppliers();
  } catch (err) { alert(err.message); }
}

async function addUser() {
  const name = document.getElementById('u_name').value.trim();
  if (!name) { alert('Please enter a name.'); return; }
  const roleLabel = document.getElementById('u_role').value;
  try {
    await api.createUser({
      name,
      role: roleMap[roleLabel],
      email: document.getElementById('u_email').value,
      password: document.getElementById('u_password').value || 'password123',
    });
    closeModal('modalUser');
    ['u_name', 'u_email'].forEach((id) => { document.getElementById(id).value = ''; });
    users = (await api.getUsers()).map(mapUser);
    renderUsers();
  } catch (err) { alert(err.message); }
}

async function deleteMedicine(id) {
  if (!confirm('Remove this medicine?')) return;
  await api.deleteMedicine(id);
  await loadAllData();
  renderAll();
}
async function deleteSupplier(id) {
  if (!confirm('Remove this supplier?')) return;
  await api.deleteSupplier(id);
  await loadAllData();
  renderSuppliers();
}
async function deleteUser(id) {
  if (!confirm('Remove this user?')) return;
  await api.deleteUser(id);
  users = (await api.getUsers()).map(mapUser);
  renderUsers();
}

/* ======================= ADMIN: OVERVIEW ======================= */
function renderAdminOverview() {
  const lowCount = medicines.filter((m) => m.stock <= m.reorder).length;
  const stats = adminDash?.stats || {};
  document.getElementById('adminStats').innerHTML = `
    <div class="ticket-card"><div class="t-label">Total medicines</div><div class="t-value">${stats.totalMedicines || medicines.length}</div><div class="t-foot">across ${stats.categories || new Set(medicines.map((m) => m.category)).size} categories</div></div>
    <div class="ticket-card"><div class="t-label">Low stock alerts</div><div class="t-value">${stats.lowStockAlerts ?? lowCount}</div><div class="t-foot ${lowCount > 0 ? 'alert' : ''}">${lowCount > 0 ? 'needs reordering' : 'all healthy'}</div></div>
    <div class="ticket-card"><div class="t-label">Active suppliers</div><div class="t-value">${stats.activeSuppliers ?? suppliers.filter((s) => s.status === 'Active').length}</div><div class="t-foot">of ${stats.totalSuppliers || suppliers.length} total</div></div>
    <div class="ticket-card"><div class="t-label">Monthly revenue</div><div class="t-value">₹${stats.monthlyRevenue || 0}k</div><div class="t-foot">+${stats.revenueGrowth || 0}% vs last month</div></div>
  `;
  const banner = document.getElementById('adminAlertBanner');
  banner.innerHTML = lowCount > 0
    ? `<div class="alert-banner">⚠ ${lowCount} medicine${lowCount > 1 ? 's' : ''} at or below reorder point — check Inventory Management.</div>`
    : '';
}

let chartRevenue, chartCategory, chartSalesRev, chartTopSell;
function renderAdminCharts() {
  const months = adminDash?.monthlyRevenue?.labels || salesDash?.monthlyRevenue?.labels || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const revData = adminDash?.monthlyRevenue?.data || salesDash?.monthlyRevenue?.data || [0, 0, 0, 0, 0, 0];

  const revCanvas = document.getElementById('chartAdminRevenue');
  if (revCanvas) {
    if (chartRevenue) chartRevenue.destroy();
    chartRevenue = new Chart(revCanvas, {
      type: 'line',
      data: { labels: months, datasets: [{ label: 'Revenue (₹k)', data: revData, borderColor: '#0E6B5C', backgroundColor: 'rgba(14,107,92,0.08)', fill: true, tension: 0.35, pointRadius: 3 }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } },
    });
  }

  const cats = adminDash?.stockByCategory || {};
  if (!Object.keys(cats).length) {
    medicines.forEach((m) => { cats[m.category] = (cats[m.category] || 0) + m.stock; });
  }
  const catCanvas = document.getElementById('chartAdminCategory');
  if (catCanvas) {
    if (chartCategory) chartCategory.destroy();
    chartCategory = new Chart(catCanvas, {
      type: 'doughnut',
      data: { labels: Object.keys(cats), datasets: [{ data: Object.values(cats), backgroundColor: ['#0E6B5C', '#4F5FAD', '#C97B22', '#C0392B', '#8B9A8E', '#B8895E', '#6B7378', '#7E9CD8', '#A77DB0', '#3F8E7C'] }] },
      options: { plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } } },
    });
  }

  const salesCanvas = document.getElementById('chartSalesRevenue');
  if (salesCanvas) {
    if (chartSalesRev) chartSalesRev.destroy();
    chartSalesRev = new Chart(salesCanvas, {
      type: 'bar',
      data: { labels: months, datasets: [{ label: 'Revenue (₹k)', data: revData, backgroundColor: '#4F5FAD', borderRadius: 5 }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } },
    });
  }

  const top = salesDash?.topSellers || [];
  const topCanvas = document.getElementById('chartTopSellers');
  if (topCanvas && top.length) {
    if (chartTopSell) chartTopSell.destroy();
    chartTopSell = new Chart(topCanvas, {
      type: 'bar',
      data: { labels: top.map((t) => t.name), datasets: [{ label: 'Units sold', data: top.map((t) => t.units), backgroundColor: '#C97B22', borderRadius: 5 }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } },
    });
  }
}

/* ======================= ADMIN: MEDICINES ======================= */
function renderMedicines() {
  const q = (document.getElementById('medSearch')?.value || '').toLowerCase();
  const filtered = medicines.filter((m) => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q));
  document.getElementById('medCount').textContent = `${filtered.length} of ${medicines.length} shown`;
  document.getElementById('medicinesTable').innerHTML = filtered.map((m) => {
    const st = stockStatus(m.stock, m.reorder);
    return `<tr>
      <td><strong>${m.name}</strong></td><td>${m.category}</td><td class="mono">${m.batch}</td>
      <td class="mono">${m.exp}</td><td class="mono">${fmt(m.price)}</td><td class="mono">${m.stock}</td>
      <td><span class="badge ${st.cls}">${st.label}</span></td><td>${m.supplier}</td>
      <td><button class="btn small danger-outline" onclick="deleteMedicine('${m.id}')">Remove</button></td>
    </tr>`;
  }).join('') || `<tr><td colspan="9"><div class="empty">No medicines match your search.</div></td></tr>`;
}

/* ======================= ADMIN: INVENTORY ======================= */
function renderInventory() {
  const lowItems = medicines.filter((m) => m.stock <= m.reorder);
  document.getElementById('invAlertBanner').innerHTML = lowItems.length > 0
    ? `<div class="alert-banner amber">📦 ${lowItems.length} medicine${lowItems.length > 1 ? 's' : ''} need reordering soon.</div>`
    : `<div class="alert-banner" style="background:var(--teal-soft);color:var(--teal);border-color:#CDE8DF;">✓ All stock levels are healthy.</div>`;

  document.getElementById('inventoryTable').innerHTML = medicines.map((m) => {
    const st = stockStatus(m.stock, m.reorder);
    const suggested = m.stock <= m.reorder ? Math.max(m.reorder * 2 - m.stock, m.reorder) : 0;
    return `<tr>
      <td><strong>${m.name}</strong></td><td class="mono">${m.batch}</td>
      <td>${dotsHtml(m.stock, m.reorder)} <span class="mono" style="margin-left:6px;">${m.stock}</span></td>
      <td class="mono">${m.reorder}</td><td><span class="badge ${st.cls}">${st.label}</span></td>
      <td class="mono">${suggested > 0 ? '+' + suggested : '—'}</td>
    </tr>`;
  }).join('');
}

/* ======================= ADMIN: SUPPLIERS / SALES / USERS ======================= */
function renderSuppliers() {
  document.getElementById('suppliersTable').innerHTML = suppliers.map((s) => `
    <tr><td><strong>${s.name}</strong></td><td class="mono">${s.contact}</td><td>${s.email}</td>
    <td class="mono">${s.items}</td><td class="mono">${s.lastOrder}</td>
    <td><span class="badge ${s.status === 'Active' ? 'teal' : 'grey'}">${s.status}</span></td>
    <td><button class="btn small danger-outline" onclick="deleteSupplier('${s.id}')">Remove</button></td></tr>`).join('');
}

function renderTransactions() {
  const txns = salesDash?.transactions || transactions;
  document.getElementById('transactionsTable').innerHTML = txns.map((t) => `
    <tr><td class="mono">${t.id}</td><td>${t.customer}</td><td class="mono">${t.items}</td>
    <td class="mono">${fmt(t.amount)}</td><td class="mono">${t.date}</td>
    <td><span class="badge grey">${t.mode}</span></td></tr>`).join('');
}

function renderUsers() {
  document.getElementById('usersTable').innerHTML = users.map((u) => `
    <tr><td><strong>${u.name}</strong></td>
    <td><span class="badge ${u.role === 'Admin' ? 'teal' : u.role === 'Pharmacist' ? 'indigo' : 'amber'}">${u.role}</span></td>
    <td>${u.email}</td><td><span class="badge ${u.status === 'Active' ? 'teal' : 'grey'}">${u.status}</span></td>
    <td><button class="btn small danger-outline" onclick="deleteUser('${u.id}')">Remove</button></td></tr>`).join('');
}

/* ======================= PHARMACIST ======================= */
function renderPharmOverview() {
  const pending = pharmDash?.stats?.pendingPrescriptions ?? prescriptions.filter((p) => p.status === 'Pending').length;
  const billsToday = pharmDash?.stats?.billsToday ?? transactions.length;
  const billsTotal = pharmDash?.stats?.billsTodayTotal ?? transactions.reduce((a, t) => a + t.amount, 0);
  document.getElementById('pharmStats').innerHTML = `
    <div class="ticket-card"><div class="t-label">Pending prescriptions</div><div class="t-value">${pending}</div><div class="t-foot ${pending > 0 ? 'alert' : ''}">${pending > 0 ? 'awaiting verification' : 'all clear'}</div></div>
    <div class="ticket-card"><div class="t-label">Bills today</div><div class="t-value">${billsToday}</div><div class="t-foot">total ${fmt(billsTotal)}</div></div>
    <div class="ticket-card"><div class="t-label">Low stock items</div><div class="t-value">${medicines.filter((m) => m.stock <= m.reorder).length}</div><div class="t-foot">flag to admin if urgent</div></div>
  `;
  const queue = pharmDash?.queue || prescriptions.filter((p) => p.status !== 'Dispensed');
  document.getElementById('pharmOverviewTable').innerHTML = queue.map((p) => `
    <tr><td class="mono">${p.id}</td><td>${p.customer}</td><td>${p.items}</td>
    <td><span class="badge ${p.status === 'Pending' ? 'amber' : 'indigo'}">${p.status}</span></td></tr>
  `).join('') || `<tr><td colspan="4"><div class="empty">Nothing in the queue right now.</div></td></tr>`;
}

async function advancePrescription(id) {
  const rx = prescriptions.find((p) => p.id === id || p.rawId === id);
  if (!rx) return;
  const next = nextStatus[rx.status];
  await api.updatePrescriptionStatus(rx.rawId, next);
  prescriptions = (await api.getPrescriptions()).map(mapPrescription);
  renderPrescriptions();
  renderPharmOverview();
}

function renderPrescriptions() {
  document.getElementById('prescriptionsTable').innerHTML = prescriptions.map((p) => `
    <tr><td class="mono">${p.id}</td><td>${p.customer}</td><td>${p.doctor}</td><td class="mono">${p.date}</td><td>${p.items}</td>
    <td><span class="badge ${p.status === 'Pending' ? 'amber' : p.status === 'Verified' ? 'indigo' : 'teal'}">${p.status}</span></td>
    <td>${p.status !== 'Dispensed' ? `<button class="btn small accent" onclick="advancePrescription('${p.rawId}')">Mark ${nextStatus[p.status]}</button>` : '<span class="mono" style="color:var(--muted)">done</span>'}</td></tr>
  `).join('');
}

function renderPharmSearch() {
  const q = (document.getElementById('pharmMedSearch')?.value || '').toLowerCase();
  const filtered = medicines.filter((m) => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q));
  document.getElementById('pharmSearchTable').innerHTML = filtered.map((m) => {
    const st = stockStatus(m.stock, m.reorder);
    return `<tr><td><strong>${m.name}</strong></td><td>${m.category}</td><td class="mono">${m.batch}</td>
    <td class="mono">${fmt(m.price)}</td><td class="mono">${m.stock}</td><td><span class="badge ${st.cls}">${st.label}</span></td></tr>`;
  }).join('') || `<tr><td colspan="6"><div class="empty">No matches.</div></td></tr>`;
}

function renderStockUpdates() {
  document.getElementById('stockUpdateTable').innerHTML = medicines.map((m) => `
    <tr><td><strong>${m.name}</strong></td><td class="mono">${m.stock}</td>
    <td><input type="number" id="adj-${m.id}" placeholder="e.g. +50 or -10" style="max-width:140px;"></td>
    <td><button class="btn small accent" onclick="applyStockAdjust('${m.id}')">Apply</button></td></tr>`).join('');
}

async function applyStockAdjust(id) {
  const input = document.getElementById('adj-' + id);
  const val = parseInt(input.value, 10);
  if (isNaN(val)) return;
  await api.adjustStock(id, val);
  input.value = '';
  medicines = (await api.getMedicines()).map(mapMedicine);
  renderAll();
}

/* ---- Billing ---- */
function renderBillSearch() {
  const q = (document.getElementById('billSearch')?.value || '').toLowerCase();
  const filtered = q ? medicines.filter((m) => m.name.toLowerCase().includes(q)) : medicines.slice(0, 6);
  document.getElementById('billSearchResults').innerHTML = filtered.map((m) => `
    <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 4px; border-bottom:1px solid var(--border);">
      <div><strong style="font-size:13.5px;">${m.name}</strong><div style="font-size:11.5px;color:var(--muted)">${fmt(m.price)} · stock ${m.stock}</div></div>
      <button class="btn small" onclick="addToCart('${m.id}')">+ Add</button>
    </div>`).join('') || `<div class="empty">No medicines found.</div>`;
}

function addToCart(id) {
  const med = medicines.find((m) => m.id === id);
  const existing = cart.find((c) => c.id === id);
  if (existing) { existing.qty += 1; } else { cart.push({ id: med.id, name: med.name, price: med.price, qty: 1 }); }
  renderCart();
}
function updateCartQty(id, qty) {
  const item = cart.find((c) => c.id === id);
  item.qty = Math.max(1, parseInt(qty, 10) || 1);
  renderCart();
}
function removeFromCart(id) { cart = cart.filter((c) => c.id !== id); renderCart(); }
function clearCart() { cart = []; document.getElementById('invoiceBox').style.display = 'none'; renderCart(); }

function renderCart() {
  const box = document.getElementById('cartLines');
  if (!box) return;
  if (cart.length === 0) { box.innerHTML = '<div class="empty" style="padding:24px 0;">No items added yet.</div>'; return; }
  box.innerHTML = cart.map((c) => `
    <div class="cart-line"><span>${c.name}</span>
    <input type="number" min="1" value="${c.qty}" onchange="updateCartQty('${c.id}', this.value)">
    <span class="mono">${fmt(c.price * c.qty)}</span>
    <button class="btn small danger-outline" style="padding:4px 7px;" onclick="removeFromCart('${c.id}')">✕</button></div>`).join('');
}

async function generateBill() {
  if (cart.length === 0) { alert('Add at least one medicine first.'); return; }
  try {
    const order = await api.createOrder({
      items: cart.map((c) => ({ medicineId: c.id, quantity: c.qty })),
      paymentMode: 'Cash',
    });
    const subtotal = Number(order.subtotal);
    const tax = Number(order.tax);
    const total = Number(order.total);
    const invId = `INV-${order.id.slice(0, 8).toUpperCase()}`;
    document.getElementById('invoiceBox').style.display = 'block';
    document.getElementById('invoiceBox').innerHTML = `
      <div class="line"><span>Invoice</span><span>${invId}</span></div>
      <div class="line"><span>Date</span><span>${new Date().toISOString().slice(0, 10)}</span></div>
      <div style="margin:8px 0; border-top:1px dashed var(--border);"></div>
      ${cart.map((c) => `<div class="line"><span>${c.name} ×${c.qty}</span><span>${fmt(c.price * c.qty)}</span></div>`).join('')}
      <div class="line"><span>Subtotal</span><span>${fmt(subtotal)}</span></div>
      <div class="line"><span>GST (5%)</span><span>${fmt(tax)}</span></div>
      <div class="line total"><span>Total</span><span>${fmt(total)}</span></div>`;
    cart = [];
    medicines = (await api.getMedicines()).map(mapMedicine);
    renderCart();
  } catch (err) { alert(err.message); }
}

/* ======================= CUSTOMER ======================= */
function renderCustOverview() {
  const stats = custDash?.stats || {};
  document.getElementById('custStats').innerHTML = `
    <div class="ticket-card"><div class="t-label">Orders this year</div><div class="t-value">${stats.ordersThisYear ?? orders.length}</div><div class="t-foot">last on ${stats.lastOrderDate?.slice(0, 10) || orders[0]?.date || '—'}</div></div>
    <div class="ticket-card"><div class="t-label">Prescriptions on file</div><div class="t-value">${stats.prescriptionsOnFile ?? prescriptions.length}</div><div class="t-foot">${stats.approvedPrescriptions ?? 0} approved</div></div>
    <div class="ticket-card"><div class="t-label">Active order</div><div class="t-value">${stats.activeOrders ?? orders.filter((o) => o.status === 'Processing').length}</div><div class="t-foot">in progress</div></div>
  `;
  const recent = custDash?.recentOrders || orders.slice(0, 3);
  document.getElementById('custOverviewOrders').innerHTML = recent.map((o) => `
    <tr><td class="mono">${o.id}</td><td>${o.items}</td><td class="mono">${fmt(o.total)}</td>
    <td><span class="badge ${o.status === 'Delivered' ? 'teal' : 'amber'}">${o.status}</span></td></tr>
  `).join('');
}

function renderAvailability() {
  const q = (document.getElementById('custSearch')?.value || '').toLowerCase();
  const filtered = medicines.filter((m) => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q));
  document.getElementById('availabilityGrid').innerHTML = filtered.map((m) => {
    const st = stockStatus(m.stock, m.reorder);
    return `<div class="med-card"><h4>${m.name}</h4><div class="cat">${m.category}</div>
    <div class="price">${fmt(m.price)}</div>
    <div class="badge ${st.cls}">${st.label === 'Critical' ? 'Out of stock' : st.label === 'Low' ? 'Limited stock' : 'In stock'}</div></div>`;
  }).join('') || `<div class="empty">No medicines match your search.</div>`;
}

function renderOrders() {
  document.getElementById('ordersTable').innerHTML = orders.map((o) => `
    <tr><td class="mono">${o.id}</td><td class="mono">${o.date}</td><td>${o.items}</td>
    <td class="mono">${fmt(o.total)}</td><td><span class="badge ${o.status === 'Delivered' ? 'teal' : 'amber'}">${o.status}</span></td></tr>
  `).join('');
}

async function submitUpload() {
  const file = document.getElementById('rxFile').files[0];
  const note = document.getElementById('rxNote').value.trim();
  if (!file && !note) { alert('Please choose a file or add a note.'); return; }
  try {
    await api.createPrescription({
      items: note || `Prescription upload: ${file?.name || 'file'}`,
      doctorName: 'Pending review',
      fileUrl: file?.name || undefined,
    });
    document.getElementById('rxFile').value = '';
    document.getElementById('rxNote').value = '';
    prescriptions = (await api.getPrescriptions()).map(mapPrescription);
    renderUploads();
  } catch (err) { alert(err.message); }
}

function renderUploads() {
  document.getElementById('uploadsTable').innerHTML = prescriptions.map((u) => `
    <tr><td class="mono">${u.id}</td><td class="mono">${u.date}</td><td>${u.doctor}</td>
    <td><span class="badge ${u.status === 'Verified' || u.status === 'Dispensed' ? 'teal' : 'amber'}">${u.status === 'Pending' ? 'Under Review' : u.status}</span></td></tr>
  `).join('');
}

/* ======================= RENDER ALL ======================= */
function renderAll() {
  if (currentUser?.role === 'admin') {
    renderAdminOverview(); renderMedicines(); renderInventory(); renderSuppliers();
    renderTransactions(); renderUsers();
  }
  if (currentUser?.role === 'pharmacist') {
    renderPharmOverview(); renderPrescriptions(); renderPharmSearch();
    renderStockUpdates(); renderBillSearch(); renderCart();
  }
  if (currentUser?.role === 'customer') {
    renderCustOverview(); renderAvailability(); renderOrders(); renderUploads();
  }
  if (currentUser?.role === 'admin') renderAdminCharts();
}

/* ======================= BOOT ======================= */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('loginForm').addEventListener('submit', handleLogin);

  if (api.token && api.user) {
    currentUser = api.user;
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('appShell').style.display = 'block';
    initApp().catch((err) => {
      console.error(err);
      api.clearAuth();
      window.location.reload();
    });
  }
});
