const API_URL = 'PEGA_AQUI_TU_URL_DE_APPS_SCRIPT';

let state = { pedidos: [], clientes: [], productos: [] };
let mensajeActual = '';

// Navegación por pestañas
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn, .tab-panel').forEach(el => el.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

// Cargar datos
async function loadData() {
  if (API_URL.includes('PEGA_AQUI')) return;
  try {
    const res = await fetch(API_URL);
    const json = await res.json();
    if (json.ok) {
      state.pedidos = json.data.pedidos || [];
      state.clientes = json.data.clientes || [];
      state.productos = json.data.productos || [];
      renderAll();
    }
  } catch (err) {
    console.error('Error cargando datos:', err);
  }
}

async function saveRecord(sheet, record) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'add', sheet, record })
  });
  return res.json();
}

function renderAll() {
  // Select de clientes en Pedidos
  const sel = document.getElementById('p-cliente');
  sel.innerHTML = '<option value="">Selecciona un cliente...</option>' +
    state.clientes.map(c => `<option value="${c.id}">${c.nombre} (${c.telefono})</option>`).join('');

  // Lista Pedidos
  document.getElementById('lista-pedidos').innerHTML = state.pedidos.slice().reverse().map(p => `
    <div class="item-row">
      <div>
        <strong>${p.cliente_nombre}</strong>
        <span class="badge ${p.estado_pago === 'Pagado' ? 'badge-paid' : 'badge-pending'}">${p.estado_pago}</span>
        <div style="color:var(--muted); font-size:0.9rem;">${p.detalle} · ${p.hora_entrega} · ${p.tipo_entrega}</div>
      </div>
      <button class="btn-secondary" onclick='abrirFicha(${JSON.stringify(p).replace(/'/g, "&apos;")})'>Ver ficha</button>
    </div>
  `).join('') || '<p style="color:var(--muted)">Sin pedidos aún.</p>';

  // Lista Clientes
  document.getElementById('lista-clientes').innerHTML = state.clientes.map(c => `
    <div class="item-row">
      <div>
        <strong>${c.nombre}</strong>
        <div style="color:var(--muted); font-size:0.9rem;">Tel: ${c.telefono} ${c.direccion ? '· ' + c.direccion : ''}</div>
      </div>
    </div>
  `).join('') || '<p style="color:var(--muted)">Sin clientes aún.</p>';

  // Lista Productos
  document.getElementById('lista-productos').innerHTML = state.productos.map(pr => `
    <div class="item-row">
      <div>
        <strong>${pr.nombre}</strong>
        <div style="color:var(--muted); font-size:0.9rem;">${pr.categoria || 'General'} · $${pr.precio} · Disponible: ${pr.disponible}</div>
      </div>
    </div>
  `).join('') || '<p style="color:var(--muted)">Sin productos aún.</p>';
}

// Ficha de Pedido + WhatsApp
function abrirFicha(p) {
  const telefonoLimpio = String(p.cliente_telefono || '').replace(/\D/g, '');
  mensajeActual =
`Hola ${p.cliente_nombre}, confirmamos tu pedido:
• Pedido: ${p.detalle}
• Hora de entrega: ${p.hora_entrega}
• Modalidad: ${p.tipo_entrega}
• Pago: ${p.estado_pago}

¡Gracias por tu preferencia!`;

  document.getElementById('ficha-body').textContent = mensajeActual;
  const waUrl = `https://wa.me/${telefonoLimpio}?text=${encodeURIComponent(mensajeActual)}`;
  document.getElementById('btn-whatsapp').href = waUrl;
  document.getElementById('modal-ficha').classList.remove('hidden');
}

document.getElementById('cerrar-modal').addEventListener('click', () => {
  document.getElementById('modal-ficha').classList.add('hidden');
});

document.getElementById('btn-copiar').addEventListener('click', () => {
  navigator.clipboard.writeText(mensajeActual);
  alert('Mensaje copiado');
});

// Formularios
document.getElementById('form-pedido').addEventListener('submit', async e => {
  e.preventDefault();
  const clienteId = document.getElementById('p-cliente').value;
  const cliente = state.clientes.find(c => String(c.id) === String(clienteId));
  if (!cliente) return alert('Selecciona un cliente válido.');

  const record = {
    id: 'PED-' + Date.now(),
    cliente_id: cliente.id,
    cliente_nombre: cliente.nombre,
    cliente_telefono: cliente.telefono,
    detalle: document.getElementById('p-detalle').value.trim(),
    hora_entrega: document.getElementById('p-hora').value,
    tipo_entrega: document.getElementById('p-tipo').value,
    estado_pago: document.getElementById('p-pago').value,
    estado_pedido: 'Pendiente',
    fecha: new Date().toISOString().split('T')[0]
  };

  if (!API_URL.includes('PEGA_AQUI')) await saveRecord('Pedidos', record);
  state.pedidos.push(record);
  renderAll();
  e.target.reset();
  abrirFicha(record);
});

document.getElementById('form-cliente').addEventListener('submit', async e => {
  e.preventDefault();
  const record = {
    id: 'CLI-' + Date.now(),
    nombre: document.getElementById('c-nombre').value.trim(),
    telefono: document.getElementById('c-telefono').value.trim(),
    direccion: document.getElementById('c-direccion').value.trim(),
    notas: document.getElementById('c-notas').value.trim()
  };

  if (!API_URL.includes('PEGA_AQUI')) await saveRecord('Clientes', record);
  state.clientes.push(record);
  renderAll();
  e.target.reset();
});

document.getElementById('form-producto').addEventListener('submit', async e => {
  e.preventDefault();
  const record = {
    id: 'PRO-' + Date.now(),
    nombre: document.getElementById('pr-nombre').value.trim(),
    categoria: document.getElementById('pr-categoria').value.trim(),
    precio: document.getElementById('pr-precio').value,
    disponible: document.getElementById('pr-disponible').value
  };

  if (!API_URL.includes('PEGA_AQUI')) await saveRecord('Productos', record);
  state.productos.push(record);
  renderAll();
  e.target.reset();
});

loadData();
