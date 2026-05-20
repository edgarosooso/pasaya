// 1. ESTADO GLOBAL
let tenants = [];
const TABLE_BODY = document.getElementById('tenantTableBody');
const SEARCH_INPUT = document.getElementById('searchInput');
const FORM = document.getElementById('addTenantForm');
const MODAL = document.getElementById('tenantModal');

const getHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('pasaya_token')}`
});

async function cargarInquilinos() {
    try {
        const response = await fetch('../api/inquilinos', { headers: getHeaders() });
        const result = await response.json();
        if (result.success && Array.isArray(result.data)) {
            tenants = result.data;
            renderTable();
        }
    } catch (error) { console.error("Error cargando inquilinos"); }
}

function renderTable(data = tenants) {
    TABLE_BODY.innerHTML = '';
    if (!data || data.length === 0) {
        TABLE_BODY.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-slate-400 font-medium">No se encontraron inquilinos.</td></tr>`;
        return;
    }
    data.forEach(tenant => {
        const row = document.createElement('tr');
        row.className = "hover:bg-slate-50 transition";
        row.innerHTML = `
            <td class="p-4"><input type="checkbox"></td>
            <td class="p-4"><div class="font-semibold text-slate-800">${tenant.name || 'Sin nombre'}</div></td>
            <td class="p-4 text-sm text-slate-600">Bloque ${tenant.block || ''} - Apto ${tenant.apto || ''}</td>
            <td class="p-4 text-sm font-mono text-slate-500">${tenant.phone || ''}</td>
            <td class="p-4"><span class="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700">${tenant.status || 'Pendiente'}</span></td>
            <td class="p-4 text-center">
                <button onclick="sendInvite('${tenant.phone}', '${tenant.name}')" class="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-indigo-700 transition">ENVIAR LINK</button>
            </td>
        `;
        TABLE_BODY.appendChild(row);
    });
}

// --- LÓGICA DE INYECCIÓN DINÁMICA ---
document.addEventListener('DOMContentLoaded', () => {
    console.log("🚀 CORE: Iniciando sistema limpio...");

    const limpiar = (val) => {
        if (!val || val === 'undefined' || val === 'null' || val === '' || val === '0') return null;
        return val.toString().trim();
    };

    // Recuperación del objeto usuario
    const userStr = localStorage.getItem('pasaya_user');
    let userData = {};
    try { userData = JSON.parse(userStr || '{}'); } catch(e) { userData = {}; }

    // BÚSQUEDA AGRESIVA DE DATOS
    const nombreUrb = limpiar(localStorage.getItem('nombre_urbanizacion')) || limpiar(userData.nombre_urb) || "Unidad PasaYa";
    const direccion = limpiar(localStorage.getItem('pasaya_direccion')) || limpiar(userData.direccion_urb) || "Dirección por Configurar";
    const adminNombre = limpiar(userData.nombre_completo) || "Administrador";

    // INYECCIÓN EN DOM
    const tituloEl = document.getElementById('urbNombrePrincipal');
    if (tituloEl) tituloEl.innerText = nombreUrb;

    const direccionEl = document.getElementById('direccionUrb');
    if (direccionEl) {
        direccionEl.innerText = direccion;
        direccionEl.className = "text-xs text-slate-600 italic md:ml-12 font-semibold block";
        if (direccion === "Dirección por Configurar") {
            direccionEl.classList.add("text-amber-600");
            direccionEl.innerHTML += " ⚠️ (Actualiza en Configuración)";
        }
    }

    const adminNombreEl = document.getElementById('adminNombre');
    if (adminNombreEl) adminNombreEl.innerText = adminNombre;

    cargarInquilinos();
});
