/* ==========================================================
   1. IMPORTS
   ========================================================== */
import { db, auth } from './firebase.js';
import {
    signInWithEmailAndPassword,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
    collection, doc, addDoc, setDoc, deleteDoc, onSnapshot, increment
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";


/* ==========================================================
   2. CONSTANTES Y UTILIDADES
   ========================================================== */
const MONEDAS = ['USD', 'CLP', 'ARS'];

const $ = (id) => document.getElementById(id);
const hoy = () => new Date().toLocaleDateString('en-CA');
const fechaAyer = () => {
    const fecha = new Date(`${hoy()}T00:00:00`);
    fecha.setDate(fecha.getDate() - 1);
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
};
const esc = (s) => s.replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fmtNumero = (n, m) => {
    const dec = m === 'USD' ? 2 : 0;
    return new Intl.NumberFormat('es-AR', {
        minimumFractionDigits: dec, maximumFractionDigits: dec
    }).format(n);
};
const fmt = (n, m) => m === 'ARS' ? `$ ${fmtNumero(n, m)}` : `${m} ${fmtNumero(n, m)}`;
const fmtSinCodigo = (n, m) => m === 'ARS' ? `$ ${fmtNumero(n, m)}` : fmtNumero(n, m);
const fmtFecha = (f) => f.split('-').reverse().join('-');
const redondear = (n) => Math.round(n * 100) / 100;

function diasEntre(a, b) {
    return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
}


/* ==========================================================
   3. ESTADO
   ========================================================== */
const estadoInicial = () => ({
    fondos: { USD: 0, CLP: 0, ARS: 0 },
    gastos: [],
    cambios: [],
    cot: { CLP: 0, ARS: 0 },
    pres: { Diario: 0, inicio: '', fin: '' }
});

let estado = estadoInicial();
let desuscribir = [];
let editandoId = null;
let pendienteBorrado = null;
let filtroRapidoFecha = null;


/* ==========================================================
   4. CÁLCULOS
   ========================================================== */
const tasa = (m) => (m === 'USD' ? 1 : estado.cot[m]);
const hayCotizaciones = () => !!(estado.cot.CLP && estado.cot.ARS);

// Gastado (convertido a USD) de los gastos que cumplen el filtro
const gastadoUSD = (filtro) => estado.gastos
    .filter(filtro)
    .reduce((s, g) => s + g.monto / tasa(g.moneda), 0);

// Gastado en una moneda, sin convertir
const gastadoEn = (m) => estado.gastos
    .filter(g => g.moneda === m)
    .reduce((s, g) => s + g.monto, 0);

const totalCambiadoUSD = () => estado.cambios.reduce((s, c) => s + c.usd, 0);
const totalRecibidoCLP = () => estado.cambios.reduce((s, c) => s + c.clp, 0);

function saldo(m) {
    const recibido = m === 'CLP' ? totalRecibidoCLP() : 0;
    return (estado.fondos[m] || 0) + recibido - gastadoEn(m);
}

function saldoUSDEF() {
    return (estado.fondos.USDEF || 0) - totalCambiadoUSD();
}

function gastosResumen() {
    const sel = $('res-moneda').value;
    if (!sel.startsWith('TODO-')) {
        return { m: sel, gastos: estado.gastos.filter(g => g.moneda === sel), falta: false };
    }
    const m = sel.slice(5);
    if (!hayCotizaciones()) return { m, gastos: [], falta: true };
    const gastos = estado.gastos.map(g => ({
        ...g,
        monto: g.monto / tasa(g.moneda) * tasa(m)
    }));
    return { m, gastos, falta: false };
}

function otrosGastosUSD() {
    return gastadoUSD(g => g.cat !== 'Diario' && g.cat !== 'Compras' && g.moneda !== 'ARS');
}

function presupuestoDe(c) {
    const diario = estado.pres.Diario || 0;
    if (c === 'Diario') return diario;
    const clpEnUSD = tasa('CLP') ? (estado.fondos.CLP || 0) / tasa('CLP') : 0;
    const totalUSD = (estado.fondos.USD || 0) + (estado.fondos.USDEF || 0) + clpEnUSD;
    return Math.max(totalUSD - diario - otrosGastosUSD(), 0);
}

function categoriasConPresupuesto() {
    return (estado.pres.Diario || 0) > 0 ? ['Diario', 'Compras'] : [];
}

function equivARS(g) {
    if (g.moneda === 'ARS' || !hayCotizaciones()) return '';
    return `<small class="equiv">≈ ${fmt(g.monto / tasa(g.moneda) * tasa('ARS'), 'ARS')} ARS</small>`;
}


/* ==========================================================
   5. RENDER
   ========================================================== */
function renderResumen() {
    const { m, gastos, falta } = gastosResumen();
    const cont = $('resumen-cat');

    if (falta) {
        cont.innerHTML = '<p class="vacio">Primero cargá las cotizaciones en la pestaña Cambio.</p>';
        return;
    }
    if (!gastos.length) {
        cont.innerHTML = '<p class="vacio">Sin gastos en ' + m + '.</p>';
        return;
    }

    const porCat = {};
    const campo = $('res-agrupar').value;
    gastos.forEach(g => { porCat[g[campo]] = (porCat[g[campo]] || 0) + g.monto; });
    const total = gastos.reduce((s, g) => s + g.monto, 0);

    cont.innerHTML =
        `<div class="res-total"><span>Total gastado</span><span>${fmt(total, m)}</span></div>` +
        Object.entries(porCat)
            .sort((a, b) => b[1] - a[1])
            .map(([cat, monto]) => `
        <div class="res-fila">
          <div class="res-top"><span>${cat}</span><span>${fmt(monto, m)}</span></div>
          <div class="res-barra"><span style="width:${(monto / total * 100).toFixed(1)}%"></span></div>
        </div>`).join('');
}

function renderResumenDia() {
    const { m, gastos, falta } = gastosResumen();
    const cont = $('resumen-dia');

    if (falta || !gastos.length) {
        cont.innerHTML = '';
        return;
    }

    const porDia = {};
    gastos.forEach(g => { porDia[g.fecha] = (porDia[g.fecha] || 0) + g.monto; });
    const max = Math.max(...Object.values(porDia));

    cont.innerHTML = Object.entries(porDia)
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([fecha, monto]) => {
            const [, mes, d] = fecha.split('-');
            return `
        <div class="res-fila">
          <div class="res-top"><span>${d}/${mes}</span><span>${fmt(monto, m)}</span></div>
          <div class="res-barra"><span style="width:${(monto / max * 100).toFixed(1)}%"></span></div>
        </div>`;
        }).join('');
}

function renderCotizacion() {
    ['CLP', 'ARS'].forEach(m => {
        const input = $('cot-' + m);
        if (document.activeElement !== input) input.value = estado.cot[m] || '';
    });
    $('cot-info').textContent = hayCotizaciones()
        ? `1 CLP = ${(estado.cot.ARS / estado.cot.CLP).toFixed(3)} ARS`
        : 'Cargá las dos cotizaciones para poder convertir.';
}

function renderCalc() {
    const monto = parseFloat($('calc-monto').value);
    const de = $('calc-moneda').value;
    const cont = $('calc-res');
    if (!monto) { cont.innerHTML = ''; return; }
    if (!hayCotizaciones()) {
        cont.innerHTML = '<p class="vacio">Primero cargá las cotizaciones.</p>';
        return;
    }
    const usd = monto / tasa(de);
    const orden = ['ARS', 'USD', 'CLP'];
    cont.innerHTML = orden.filter(m => m !== de).map(m => `
    <div class="saldo">
      <span class="moneda">${m}</span>
      <span class="monto">${fmtSinCodigo(usd * tasa(m), m)}</span>
    </div>`).join('');
}

function renderPresupuesto() {
    // Cargar los campos con lo guardado (si el desplegable está cerrado)
    if (!$('form-pres').closest('details').open) {
        [['p-Diario', 'Diario'], ['p-inicio', 'inicio'], ['p-fin', 'fin']]
            .forEach(([id, k]) => { $(id).value = estado.pres[k] || ''; });
    }

    const cont = $('presupuesto');
    if (!hayCotizaciones()) {
        cont.innerHTML = '<p class="vacio">Primero cargá las cotizaciones en la pestaña Cambio.</p>';
        return;
    }
    const cats = categoriasConPresupuesto();
    if (!cats.length) {
        cont.innerHTML = '<p class="vacio">Todavía no definiste un presupuesto.</p>';
        return;
    }

    cont.innerHTML = cats.map(c => {
        const pres = presupuestoDe(c);
        const gastado = gastadoUSD(g => g.cat === c);
        const quedan = pres - gastado;
        const pct = pres > 0 ? Math.min(gastado / pres * 100, 100).toFixed(1) : (gastado > 0 ? 100 : 0);
        const rojo = quedan < 0 ? 'color:#f87171' : '';
        const colorBarra = quedan < 0 ? 'background:#f87171' : '';

        let porDia = '';
        const { inicio, fin } = estado.pres;
        if (c === 'Diario' && inicio && fin) {
            const desde = hoy() > inicio ? hoy() : inicio;
            const dias = diasEntre(desde, fin) + 1;
            if (dias > 0) {
                const pd = quedan / dias;
                porDia = `<div class="pres-lin" style="${rojo}"><span>Por día (${dias} días)</span>
                  <span>${fmt(pd, 'USD')}<small>${fmt(pd * tasa('CLP'), 'CLP')}</small></span></div>`;

                if (hoy() >= inicio) {
                    const gHoy = gastadoUSD(g => g.cat === 'Diario' && g.fecha === hoy());
                    const permitido = Math.max((quedan + gHoy) / dias, 0);
                    const rojoHoy = gHoy > permitido ? 'color:#f87171' : '';
                    porDia += `<div class="pres-lin" style="${rojoHoy}"><span>Hoy</span>
                      <span>${fmt(gHoy, 'USD')} de ${fmt(permitido, 'USD')}<small>${fmt(gHoy * tasa('CLP'), 'CLP')} de ${fmt(permitido * tasa('CLP'), 'CLP')}</small></span></div>`;
                }
            }
        }

        return `
        <div class="pres-card${c === 'Compras' ? ' pres-card-compras' : ''}">
          <div class="res-top"><span>${c}</span><span>${fmt(gastado, 'USD')} de ${fmt(pres, 'USD')}</span></div>
          <div class="res-barra"><span style="width:${pct}%;${colorBarra}"></span></div>
          <div class="pres-lin" style="${rojo}"><span>Quedan</span>
            <span>${fmt(quedan, 'USD')}<small>${fmt(quedan * tasa('CLP'), 'CLP')}</small></span></div>
          ${porDia}
        </div>`;
    }).join('');
}

function renderReservado() {
    const el = $('reservado');
    const cats = categoriasConPresupuesto();
    if (!cats.length || !hayCotizaciones()) {
        el.textContent = '';
        return;
    }
    const reservado = cats.reduce((total, c) => {
        const gastado = gastadoUSD(g => g.cat === c);
        return total + Math.max(presupuestoDe(c) - gastado, 0);
    }, 0);
    el.textContent = `Reservado para Diario y Compras: ${fmt(reservado, 'USD')}`;
}

function renderDiaViaje() {
    const el = $('dia-viaje');
    const { inicio, fin } = estado.pres;
    if (!inicio || !fin) { el.textContent = ''; return; }
    const h = hoy();
    if (h < inicio) {
        const f = diasEntre(h, inicio);
        el.textContent = f === 1 ? 'Falta 1 día para salir' : `Faltan ${f} días para salir`;
    } else if (h > fin) {
        el.textContent = 'Viaje terminado';
    } else {
        el.textContent = `Día ${diasEntre(inicio, h) + 1} de ${diasEntre(inicio, fin) + 1}`;
    }
}

function renderCambios() {
    const cont = $('lista-cambios');
    if (!estado.cambios.length) {
        cont.innerHTML = '<p class="vacio">Todavía no hay cambios.</p>';
        return;
    }
    cont.innerHTML = [...estado.cambios]
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado)
        .map(c => `
      <div class="gasto">
        <div class="info">
          ${fmt(c.usd, 'USD')} → ${fmt(c.clp, 'CLP')}
          <small>${fmtFecha(c.fecha)} · 1 USD = ${(c.clp / c.usd).toFixed(2)} CLP</small>
        </div>
        <div class="der">
          <button class="x" data-delcambio="${c.id}">✕</button>
        </div>
      </div>`).join('');
}

function renderSaldos() {
    MONEDAS.forEach(m => {
        const el = $('saldo-' + m);
        const s = saldo(m);
        el.textContent = fmtSinCodigo(s, m);
        el.classList.toggle('neg', s < 0);
    });

    const sef = saldoUSDEF();
    $('saldo-USDEF').textContent = fmtSinCodigo(sef, 'USD');
    $('saldo-USDEF').classList.toggle('neg', sef < 0);

    const stot = saldo('USD') + sef;
    $('saldo-USDTOT').textContent = fmtSinCodigo(stot, 'USD');
    $('saldo-USDTOT').classList.toggle('neg', stot < 0);
}

function renderGastos() {
    const lista = $('lista-gastos');
    const fc = $('fil-cat').value, fq = $('fil-quien').value, fm = $('fil-moneda').value;
    const fechaRapida = filtroRapidoFecha === 'hoy' ? hoy()
        : filtroRapidoFecha === 'ayer' ? fechaAyer() : null;
    const btnHoy = $('fil-hoy'), btnAyer = $('fil-ayer');
    btnHoy.classList.toggle('activo', filtroRapidoFecha === 'hoy');
    btnHoy.setAttribute('aria-pressed', String(filtroRapidoFecha === 'hoy'));
    btnAyer.classList.toggle('activo', filtroRapidoFecha === 'ayer');
    btnAyer.setAttribute('aria-pressed', String(filtroRapidoFecha === 'ayer'));
    const visibles = estado.gastos.filter(g =>
        (!fc || g.cat === fc) && (!fq || g.quien === fq) && (!fm || g.moneda === fm) &&
        (!fechaRapida || g.fecha === fechaRapida));
    if (!visibles.length) {
        lista.innerHTML = '<p class="vacio">' +
            (estado.gastos.length ? 'No hay gastos con esos filtros.' : 'Todavía no hay gastos.') + '</p>';
        return;
    }
    const totalesPorFecha = new Map();
    visibles.forEach(g => {
        const total = totalesPorFecha.get(g.fecha) || {
            CLP: 0, USD: 0, ARS: 0, monedas: new Set()
        };
        total[g.moneda] += g.monto;
        total.monedas.add(g.moneda);
        totalesPorFecha.set(g.fecha, total);
    });
    const encabezadoFecha = fecha => {
        const total = totalesPorFecha.get(fecha);
        const subtotales = ['CLP', 'USD', 'ARS']
            .filter(m => total.monedas.has(m))
            .map(m => `<span class="fecha-total">${fmt(total[m], m)}${m === 'ARS' ? ' ARS' : ''}</span>`)
            .join('');
        return `<div class="separador-fecha">
          <h3>${fmtFecha(fecha)}</h3>
          <div class="fecha-totales">${subtotales}</div>
        </div>`;
    };
    let fechaActual = null;
    lista.innerHTML = visibles
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado)
        .map(g => {
            const separador = g.fecha === fechaActual
                ? ''
                : encabezadoFecha(g.fecha);
            fechaActual = g.fecha;
            return `${separador}
      <div class="gasto">
        <div class="info" data-edit="${g.id}">
          ${esc(g.desc)}
          <small>${g.cat} · ${g.quien}</small>
        </div>
        <div class="der">
          <div>
            ${fmt(g.monto, g.moneda)}${g.moneda === 'ARS' ? ' ARS' : ''}
            ${equivARS(g)}
          </div>
          <button class="x" data-del="${g.id}">✕</button>
        </div>
      </div>`;
        }).join('');
}

function render() {
    renderCotizacion();
    renderCalc();
    renderResumen();
    renderResumenDia();
    renderPresupuesto();
    renderReservado();
    renderDiaViaje();
    renderCambios();
    renderSaldos();
    renderGastos();
}


/* ==========================================================
   6. SINCRONIZACIÓN CON FIRESTORE
   ========================================================== */
function iniciarSync() {
    desuscribir.push(onSnapshot(doc(db, 'viaje', 'fondos'), (snap) => {
        estado.fondos = { USD: 0, CLP: 0, ARS: 0, ...(snap.data() || {}) };
        render();
    }));
    desuscribir.push(onSnapshot(collection(db, 'gastos'), (snap) => {
        estado.gastos = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        render();
    }));
    desuscribir.push(onSnapshot(doc(db, 'viaje', 'cotizaciones'), (snap) => {
        estado.cot = { CLP: 0, ARS: 0, ...(snap.data() || {}) };
        render();
    }));
    desuscribir.push(onSnapshot(doc(db, 'viaje', 'presupuestos'), (snap) => {
        estado.pres = { Diario: 0, inicio: '', fin: '', ...(snap.data() || {}) };
        render();
    }));
    desuscribir.push(onSnapshot(collection(db, 'cambios'), (snap) => {
        estado.cambios = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        render();
    }));
}

function detenerSync() {
    desuscribir.forEach(fn => fn());
    desuscribir = [];
    estado = estadoInicial();
    render();
}


/* ==========================================================
   7. EVENTOS
   ========================================================== */

// --- Pestañas ---
document.querySelectorAll('.tab').forEach(t => {
    t.onclick = () => {
        document.querySelectorAll('.tab').forEach(x => x.classList.toggle('activa', x === t));
        document.querySelectorAll('.panel').forEach(p => p.hidden = p.id !== t.dataset.tab);
    };
});

// Al abrir Cambio, foco en el monto de la calculadora
document.querySelector('[data-tab="tab-cambio"]').addEventListener('click', () => {
    setTimeout(() => {
        $('calc-monto').focus();
        $('calc-monto').select();
    }, 50);
});

// --- Cerrar diálogos (botones "Cancelar") ---
document.querySelectorAll('[data-cerrar]').forEach(b => {
    b.onclick = () => b.closest('dialog').close();
});

// --- Cargar fondos (suma al saldo existente) ---
$('btn-fondos').onclick = () => $('dlg-fondos').showModal();

$('form-fondos').onsubmit = (e) => {
    e.preventDefault();
    const m = $('f-moneda').value;
    const monto = parseFloat($('f-monto').value);
    setDoc(doc(db, 'viaje', 'fondos'), { [m]: increment(monto) }, { merge: true });
    e.target.reset();
    $('dlg-fondos').close();
};

// --- Editar fondos (muestra y guarda el DISPONIBLE de cada moneda) ---
$('btn-editar-fondos').onclick = () => {
    $('ef-USD').value = redondear(saldo('USD'));
    $('ef-USDEF').value = redondear(saldoUSDEF());
    $('ef-CLP').value = redondear(saldo('CLP'));
    $('ef-ARS').value = redondear(saldo('ARS'));
    $('dlg-editar-fondos').showModal();
};

$('form-editar-fondos').onsubmit = (e) => {
    e.preventDefault();
    const v = (id) => parseFloat($(id).value) || 0;
    setDoc(doc(db, 'viaje', 'fondos'), {
        USD: redondear(v('ef-USD') + gastadoEn('USD')),
        USDEF: redondear(v('ef-USDEF') + totalCambiadoUSD()),
        CLP: redondear(v('ef-CLP') + gastadoEn('CLP') - totalRecibidoCLP()),
        ARS: redondear(v('ef-ARS') + gastadoEn('ARS'))
    }, { merge: true });
    $('dlg-editar-fondos').close();
};

// --- Cambiar dólares ---
function actualizarTasaCambio() {
    const usd = parseFloat($('c-usd').value);
    const clp = parseFloat($('c-clp').value);
    $('c-tasa').textContent = (usd > 0 && clp > 0)
        ? `Cotización real: 1 USD = ${(clp / usd).toFixed(2)} CLP`
        : '';
}
$('c-usd').oninput = actualizarTasaCambio;
$('c-clp').oninput = actualizarTasaCambio;

$('btn-cambiar').onclick = () => {
    $('form-cambiar').reset();
    $('c-tasa').textContent = '';
    $('c-fecha').value = hoy();
    $('dlg-cambiar').showModal();
};

$('form-cambiar').onsubmit = (e) => {
    e.preventDefault();
    const usd = parseFloat($('c-usd').value);
    const clp = parseFloat($('c-clp').value);
    if (!(usd > 0 && clp > 0)) return;
    addDoc(collection(db, 'cambios'), {
        usd,
        clp,
        tasa: clp / usd,
        fecha: $('c-fecha').value,
        creado: Date.now()
    });
    $('dlg-cambiar').close();
};

// Borrar cambio
$('lista-cambios').onclick = (e) => {
    const id = e.target.dataset.delcambio;
    if (!id) return;
    abrirConfirmacionBorrado('cambios', id);
};

// --- Gastos: diálogo (agregar / editar) ---

// Quién según categoría
function ajustarQuien() {
    const esCompras = $('g-cat').value === 'Compras';
    const sel = $('g-quien');
    if (esCompras) {
        if (sel.value === 'General') sel.value = 'Diego';
    } else {
        sel.value = 'General';
    }
    sel.disabled = !esCompras;
    sel.querySelector('option').disabled = esCompras; // opción "General"
    actualizarReparto();
}
$('g-cat').onchange = ajustarQuien;

document.querySelectorAll('[data-atajo-gasto]').forEach(boton => {
    boton.onclick = () => {
        if (editandoId) return;
        if (boton.dataset.desc) $('g-desc').value = boton.dataset.desc;
        $('g-cat').value = boton.dataset.cat;
        ajustarQuien();
        const campoEnfoque = boton.dataset.cat === 'Compras' ? $('g-desc') : $('g-monto');
        campoEnfoque.focus();
    };
});

// Mostrar reparto solo en Compras nuevas
function actualizarReparto() {
    const repartir = $('g-cat').value === 'Compras' && !editandoId;
    $('reparto').hidden = !repartir;
    $('g-monto').hidden = repartir;
    $('g-monto').required = !repartir;
    $('g-quien').hidden = repartir;
}

$('btn-gasto').onclick = () => {
    editandoId = null;
    $('g-titulo').textContent = 'Agregar gasto';
    $('form-gasto').reset();
    $('atajos-gasto').hidden = false;
    $('g-fecha').value = hoy();
    ajustarQuien();
    $('dlg-gasto').showModal();
};

// Guardar gasto (nuevo o editado)
$('form-gasto').onsubmit = (e) => {
    e.preventDefault();
    const base = {
        desc: $('g-desc').value.trim(),
        moneda: $('g-moneda').value,
        cat: $('g-cat').value,
        fecha: $('g-fecha').value
    };
    if (base.cat === 'Compras' && !editandoId) {
        const partes = ['Diego', 'Lau', 'Juli']
            .map(q => ({ quien: q, monto: parseFloat($('r-' + q).value) }))
            .filter(p => p.monto > 0);
        if (!partes.length) {
            alert('Cargá al menos un monto.');
            return;
        }
        partes.forEach((p, i) => {
            addDoc(collection(db, 'gastos'), { ...base, ...p, creado: Date.now() + i });
        });
    } else {
        const datos = {
            ...base,
            monto: parseFloat($('g-monto').value),
            quien: $('g-quien').value
        };
        if (editandoId) {
            setDoc(doc(db, 'gastos', editandoId), datos, { merge: true });
        } else {
            addDoc(collection(db, 'gastos'), { ...datos, creado: Date.now() });
        }
    }
    editandoId = null;
    e.target.reset();
    $('dlg-gasto').close();
};

// --- Lista de gastos: editar (tocar) o borrar (✕) ---
$('btn-cancelar-borrado').onclick = () => $('dlg-confirmar-borrar').close();

$('btn-confirmar-borrado').onclick = () => {
    if (pendienteBorrado) {
        deleteDoc(doc(db, pendienteBorrado.coleccion, pendienteBorrado.id));
    }
    pendienteBorrado = null;
    $('dlg-confirmar-borrar').close();
};

$('dlg-confirmar-borrar').addEventListener('close', () => {
    pendienteBorrado = null;
});

$('dlg-confirmar-borrar').addEventListener('cancel', (e) => {
    e.preventDefault();
});

function abrirConfirmacionBorrado(coleccion, id) {
    const esCambio = coleccion === 'cambios';
    pendienteBorrado = { coleccion, id };
    $('titulo-confirmar-borrar').textContent = esCambio ? '¿Borrar este cambio?' : '¿Borrar este gasto?';
    $('texto-confirmar-borrar').textContent = esCambio
        ? 'No se puede deshacer. Se recalcularán los saldos de USD efectivo y CLP.'
        : 'No se puede deshacer. El gasto se eliminará de la lista compartida.';
    $('btn-confirmar-borrado').textContent = esCambio ? 'Borrar cambio' : 'Borrar gasto';
    $('dlg-confirmar-borrar').showModal();
}

$('lista-gastos').onclick = (e) => {
    const del = e.target.dataset.del;
    if (del) {
        abrirConfirmacionBorrado('gastos', del);
        return;
    }
    const info = e.target.closest('[data-edit]');
    if (!info) return;
    const g = estado.gastos.find(x => x.id === info.dataset.edit);
    if (!g) return;
    editandoId = g.id;
    $('atajos-gasto').hidden = true;
    $('g-titulo').textContent = 'Editar gasto';
    $('g-desc').value = g.desc;
    $('g-monto').value = g.monto;
    $('g-moneda').value = g.moneda;
    $('g-cat').value = g.cat;
    $('g-quien').value = g.quien;
    ajustarQuien();
    $('g-fecha').value = g.fecha;
    $('dlg-gasto').showModal();
};

// --- Filtros de la lista de gastos ---
['fil-cat', 'fil-quien', 'fil-moneda'].forEach(id => { $(id).onchange = render; });

function alternarFiltroFecha(tipo) {
    filtroRapidoFecha = filtroRapidoFecha === tipo ? null : tipo;
    renderGastos();
}
$('fil-hoy').onclick = () => alternarFiltroFecha('hoy');
$('fil-ayer').onclick = () => alternarFiltroFecha('ayer');

// --- Resumen ---
$('res-moneda').onchange = render;
$('res-agrupar').onchange = render;

// --- Presupuesto ---
$('form-pres').onsubmit = (e) => {
    e.preventDefault();
    setDoc(doc(db, 'viaje', 'presupuestos'), {
        Diario: parseFloat($('p-Diario').value) || 0,
        inicio: $('p-inicio').value,
        fin: $('p-fin').value
    }, { merge: true });
    $('form-pres').closest('details').open = false;
};

// --- Cotización y calculadora ---
$('form-cot').onsubmit = (e) => {
    e.preventDefault();
    setDoc(doc(db, 'viaje', 'cotizaciones'), {
        CLP: parseFloat($('cot-CLP').value) || 0,
        ARS: parseFloat($('cot-ARS').value) || 0
    }, { merge: true });
    document.activeElement.blur();
};

$('calc-monto').oninput = renderCalc;
$('calc-moneda').onchange = renderCalc;

// --- Login ---
const dlgLogin = $('dlg-login');
dlgLogin.addEventListener('cancel', (e) => e.preventDefault());

$('form-login').onsubmit = async (e) => {
    e.preventDefault();
    $('l-error').textContent = '';
    try {
        await signInWithEmailAndPassword(auth, $('l-email').value.trim(), $('l-pass').value);
    } catch (err) {
        $('l-error').textContent = 'Email o contraseña incorrectos.';
    }
};


/* ==========================================================
   8. ARRANQUE
   ========================================================== */
onAuthStateChanged(auth, (user) => {
    if (user) {
        dlgLogin.close();
        iniciarSync();
    } else {
        detenerSync();
        if (!dlgLogin.open) dlgLogin.showModal();
    }
});

render();

function ajustarDialogosAlViewportVisible() {
    const viewport = window.visualViewport;
    if (!viewport) return;

    document.documentElement.style.setProperty('--alto-viewport-visible', `${viewport.height}px`);

    const dialogo = document.querySelector('dialog[open]:not(#dlg-confirmar-borrar)');
    const campo = document.activeElement;
    if (dialogo && campo && dialogo.contains(campo) && campo.matches('input, select, textarea')) {
        requestAnimationFrame(() => campo.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    }
}

ajustarDialogosAlViewportVisible();
window.visualViewport?.addEventListener('resize', ajustarDialogosAlViewportVisible);

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js');
}
