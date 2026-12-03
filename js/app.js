import { db, auth } from './firebase.js';
import {
    signInWithEmailAndPassword,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
    collection, doc, addDoc, setDoc, deleteDoc, onSnapshot, increment
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const MONEDAS = ['USD', 'CLP', 'ARS'];
const $ = (id) => document.getElementById(id);
const hoy = () => new Date().toLocaleDateString('en-CA');
const esc = (s) => s.replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let estado = { fondos: { USD: 0, CLP: 0, ARS: 0 }, gastos: [] };
let desuscribir = [];

const fmt = (n, m) => {
    const dec = m === 'USD' ? 2 : 0;
    return '$ ' + new Intl.NumberFormat('es-AR', {
        minimumFractionDigits: dec, maximumFractionDigits: dec
    }).format(n);
};

function saldo(m) {
    const gastado = estado.gastos
        .filter(g => g.moneda === m)
        .reduce((s, g) => s + g.monto, 0);
    return (estado.fondos[m] || 0) - gastado;
}

function render() {
    MONEDAS.forEach(m => {
        const el = $('saldo-' + m);
        const s = saldo(m);
        el.textContent = fmt(s, m);
        el.classList.toggle('neg', s < 0);
    });

    const lista = $('lista-gastos');
    if (!estado.gastos.length) {
        lista.innerHTML = '<p class="vacio">Todavía no hay gastos.</p>';
        return;
    }
    lista.innerHTML = [...estado.gastos]
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado)
        .map(g => `
      <div class="gasto">
        <div>
          ${esc(g.desc)}
          <small>${g.cat} · ${g.quien} · ${g.fecha}</small>
        </div>
        <div class="der">
          ${fmt(g.monto, g.moneda)} ${g.moneda}
          <button class="x" data-del="${g.id}">✕</button>
        </div>
      </div>`).join('');
}

// Escuchar cambios en tiempo real
function iniciarSync() {
    desuscribir.push(onSnapshot(doc(db, 'viaje', 'fondos'), (snap) => {
        estado.fondos = { USD: 0, CLP: 0, ARS: 0, ...(snap.data() || {}) };
        render();
    }));
    desuscribir.push(onSnapshot(collection(db, 'gastos'), (snap) => {
        estado.gastos = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        render();
    }));
}

function detenerSync() {
    desuscribir.forEach(fn => fn());
    desuscribir = [];
    estado = { fondos: { USD: 0, CLP: 0, ARS: 0 }, gastos: [] };
    render();
}

// Abrir / cerrar diálogos
$('btn-fondos').onclick = () => $('dlg-fondos').showModal();
$('btn-gasto').onclick = () => {
    $('g-fecha').value = hoy();
    $('dlg-gasto').showModal();
};
document.querySelectorAll('[data-cerrar]').forEach(b => {
    b.onclick = () => b.closest('dialog').close();
});

// Cargar fondos (suma al saldo existente)
$('form-fondos').onsubmit = async (e) => {
    e.preventDefault();
    const m = $('f-moneda').value;
    const monto = parseFloat($('f-monto').value);
    await setDoc(doc(db, 'viaje', 'fondos'), { [m]: increment(monto) }, { merge: true });
    e.target.reset();
    $('dlg-fondos').close();
};

// Agregar gasto
$('form-gasto').onsubmit = async (e) => {
    e.preventDefault();
    await addDoc(collection(db, 'gastos'), {
        desc: $('g-desc').value.trim(),
        monto: parseFloat($('g-monto').value),
        moneda: $('g-moneda').value,
        cat: $('g-cat').value,
        quien: $('g-quien').value,
        fecha: $('g-fecha').value,
        creado: Date.now()
    });
    e.target.reset();
    $('dlg-gasto').close();
};

// Borrar gasto
$('lista-gastos').onclick = async (e) => {
    const id = e.target.dataset.del;
    if (!id) return;
    await deleteDoc(doc(db, 'gastos', id));
};

// Login
const dlgLogin = $('dlg-login');
dlgLogin.addEventListener('cancel', (e) => e.preventDefault());

onAuthStateChanged(auth, (user) => {
    if (user) {
        dlgLogin.close();
        iniciarSync();
    } else {
        detenerSync();
        if (!dlgLogin.open) dlgLogin.showModal();
    }
});

$('form-login').onsubmit = async (e) => {
    e.preventDefault();
    $('l-error').textContent = '';
    try {
        await signInWithEmailAndPassword(auth, $('l-email').value.trim(), $('l-pass').value);
    } catch (err) {
        $('l-error').textContent = 'Email o contraseña incorrectos.';
    }
};

render();

// Service worker
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js');
}