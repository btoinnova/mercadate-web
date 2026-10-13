// ═══════════════════════════════════════════════════
// PLATAFORMA : Comercio — Portal del comercio UBYCo
// ARCHIVO    : servicios.js
// ═══════════════════════════════════════════════════
// servicios.js — Agenda de citas del local de servicios (activas / historial).
// Reutiliza las clases dlv-* de delivery: mismo estilo en los tres módulos.
window.cservicios = (function () {
  const { STATE, $, toast, escapeHtml, clp } = app;

  let _citas = [];
  const ESTADOS = {
    agendada:   { txt: 'Agendada',   emoji: '🟡' },
    confirmada: { txt: 'Confirmada', emoji: '🔵' },
    atendida:   { txt: 'Atendida',   emoji: '✅' },
    cancelada:  { txt: 'Cancelada',  emoji: '⚪' },
    no_asistio: { txt: 'No asistió', emoji: '❌' },
  };
  const fh = (s) => s ? String(s).replace('T', ' ').slice(0, 16) : '';
  const base = () => '/comercio/local/' + STATE.activeLocal.id + '/citas';

  async function cargar(filtro) {
    if (!STATE.activeLocal) return;
    const f = filtro || (document.querySelector('#servicios .dlv-tab.active')?.dataset.filtro) || 'activos';
    const r = await api.get(base() + '?filtro=' + encodeURIComponent(f));
    _citas = (r.data && r.data.citas) || [];
    renderStats((r.data && r.data.stats) || {});
    render();
  }

  function filtrar(f, btn) {
    document.querySelectorAll('#servicios .dlv-tab').forEach(b => b.classList.remove('active'));
    btn && btn.classList.add('active');
    cargar(f);
  }

  function renderStats(s) {
    const k = (n, t) => `<div class="dlv-kpi"><b>${n || 0}</b><span>${t}</span></div>`;
    $('srvStats').innerHTML = k(s.hoy, 'Citas hoy') + k(s.proximas, 'Próximas') + k(s.atendidas, 'Atendidas') + k(s.no_asistio, 'No asistió');
  }

  function render() {
    const cont = $('srvCitas');
    if (!_citas.length) { cont.innerHTML = '<div class="dlv-empty">📭 Sin citas por ahora</div>'; return; }
    cont.innerHTML = _citas.map(c => {
      const e = ESTADOS[c.estado] || { txt: c.estado, emoji: '•' };
      return `
        <div class="dlv-card">
          <div class="dlv-card-top"><b>${fh(c.fecha_hora)} · ${e.emoji} ${e.txt}</b><span class="dlv-tipo">${c.duracion_min} min</span></div>
          <div class="dlv-card-body">
            <div>🤲 ${escapeHtml(c.servicio)}${c.precio ? ' · ' + clp(c.precio) : ''}</div>
            <div>👤 ${escapeHtml(c.cliente_nombre || 'Cliente')}${c.cliente_tel ? ' · ' + escapeHtml(c.cliente_tel) : ''}</div>
            ${c.notas ? `<div class="dlv-fecha">${escapeHtml(c.notas)}</div>` : ''}
          </div>
          <div class="dlv-acciones">${botones(c)}</div>
        </div>`;
    }).join('');
  }

  function botones(c) {
    const b = (est, txt, cls) => `<button class="btn btn-sm ${cls || ''}" onclick="cservicios.estado(${c.id},'${est}')">${txt}</button>`;
    if (c.estado === 'agendada')   return b('confirmada', '✔ Confirmar', 'btn-primary') + b('cancelada', 'Cancelar');
    if (c.estado === 'confirmada' && c.con_codigo) return `<input class="dlv-codigo" id="srvCod${c.id}" maxlength="9" placeholder="Código" autocomplete="off" autocapitalize="characters">
        <button class="btn btn-sm btn-primary" onclick="cservicios.atender(${c.id})">✅ Atendida</button>` + b('no_asistio', 'No asistió') + b('cancelada', 'Cancelar');
    if (c.estado === 'confirmada') return b('atendida', '✅ Atendida', 'btn-primary') + b('no_asistio', 'No asistió') + b('cancelada', 'Cancelar');
    return '';
  }

  async function estado(id, nuevo) {
    const r = await api.post(base() + '/' + id + '/estado', { estado: nuevo });
    if (!r.ok) return toast((r.data && r.data.message) || 'No se pudo actualizar', 'err');
    cargar();
  }

  // Cita reservada desde la app: se atiende con el código que muestra el cliente.
  async function atender(id) {
    const cod = (($('srvCod' + id) || {}).value || '').trim();
    if (!cod) return toast('Ingresa el código del cliente.', 'err');
    const r = await api.post(base() + '/' + id + '/atender', { codigo: cod });
    if (!r.ok) return toast((r.data && r.data.message) || 'No se pudo atender.', 'err');
    toast('Cita atendida.', 'ok'); cargar();
  }

  async function agendar() {
    const v = (id) => ($(id).value || '').trim();
    const body = {
      servicio: v('srvServicio'), precio: v('srvPrecio'), duracion_min: v('srvDuracion'),
      fecha_hora: v('srvFecha'), cliente_nombre: v('srvCliente'), cliente_tel: v('srvTel'), notas: v('srvNotas'),
    };
    const r = await api.post(base(), body);
    if (!r.ok) return toast((r.data && r.data.message) || 'No se pudo agendar', 'err');
    toast('Cita agendada', 'ok');
    ['srvServicio', 'srvPrecio', 'srvDuracion', 'srvFecha', 'srvCliente', 'srvTel', 'srvNotas'].forEach(i => { $(i).value = ''; });
    cargar('activos');
  }

  return { cargar, filtrar, estado, agendar, atender };
})();
