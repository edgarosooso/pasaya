// 1. ESTADO GLOBAL (Vacío al inicio para cargar de la DB)
let tenants = [];

const TABLE_BODY = document.getElementById('tenantTableBody');
const SEARCH_INPUT = document.getElementById('searchInput');
const FORM = document.getElementById('addTenantForm');
const MODAL = document.getElementById('tenantModal');

// 2. FUNCIÓN PARA CARGAR DESDE LA BASE DE DATOS
async function cargarInquilinos() {
    try {
        console.log("Cargando inquilinos reales...");
        // Usamos la ruta relativa a la API
        const response = await fetch('../api/pasaya/inquilinos');
        const result = await response.json();

        if (result.success) {
            tenants = result.data;
            console.log("Inquilinos cargados:", tenants.length);
            renderTable();
        } else {
            console.error("Error al obtener datos:", result.message);
        }
    } catch (error) {
        console.error("Error de conexión al cargar:", error);
    }
}

// 3. RENDERIZAR TABLA
function renderTable(data = tenants) {
    TABLE_BODY.innerHTML = '';

    if (data.length === 0) {
        TABLE_BODY.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-slate-400">No hay inquilinos registrados.</td></tr>`;
        return;
    }

    data.forEach(tenant => {
        const row = document.createElement('tr');
        row.className = "hover:bg-slate-50 transition duration-150";

        const statusClass = tenant.status === 'Completado'
            ? 'bg-emerald-100 text-emerald-700'
            : 'bg-amber-100 text-amber-700';

        row.innerHTML = `
            <td class="p-4"><input type="checkbox" class="tenant-check" value="${tenant.id}"></td>
            <td class="p-4">
                <div class="font-semibold text-slate-800">${tenant.name}</div>
                <div class="text-xs text-slate-400">ID: #${tenant.id}</div>
            </td>
            <td class="p-4">
                <div class="text-sm text-slate-600">${tenant.block || ''}</div>
                <div class="text-sm font-medium italic text-slate-400">Apto ${tenant.apto || ''}</div>
            </td>
            <td class="p-4 text-sm font-mono text-slate-500">${tenant.phone}</td>
            <td class="p-4">
                <span class="px-2.5 py-1 rounded-full text-xs font-bold ${statusClass}">${tenant.status}</span>
            </td>
            <td class="p-4">
                <div class="flex items-center justify-center gap-2">
                    <button onclick="sendInvite('${tenant.phone}', '${tenant.name}')" class="flex items-center gap-1.5 bg-green-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-green-600 transition shadow-sm">
                        <i data-lucide="message-circle" class="w-3.5 h-3.5"></i> ENVIAR LINK
                    </button>
                </div>
            </td>
        `;
        TABLE_BODY.appendChild(row);
    });

    if (window.lucide) { lucide.createIcons(); }
}

// 4. FUNCIÓN PARA GUARDAR EN BASE DE DATOS (POST)
FORM.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {
        nombre_completo: document.getElementById('mName').value,
        username: document.getElementById('mPhone').value, // El celular es el usuario
        password: 'pasaya' + document.getElementById('mPhone').value.slice(-4),
        rol: 'residente',
        urbanizacion: 'Loto Express',
        bloque: document.getElementById('mBlock').value,
        apto: document.getElementById('mApto').value
    };

    try {
        const response = await fetch('../api/pasaya/registro', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (result.success) {
            alert("¡Inquilino guardado en la base de datos!");
            toggleModal(false);
            FORM.reset();
            cargarInquilinos(); // Recargamos la tabla con los datos reales de la DB
        } else {
            alert("Error al guardar: " + result.message);
        }
    } catch (error) {
        console.error("Error en el registro:", error);
        alert("Error de conexión con el servidor.");
    }
});

// 5. OTRAS FUNCIONES (WhatsApp, Búsqueda)
function sendInvite(phone, name) {
    const baseUrl = "https://dokasoft.com/lotoexpress/visitante/index.html";
    const message = `Hola *${name}*, bienvenido a PasaYa. Por favor completa tu registro aquí: ${baseUrl}`;
    window.open(`https://wa.me/57${phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
}

SEARCH_INPUT.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = tenants.filter(t =>
        (t.name && t.name.toLowerCase().includes(term)) ||
        (t.apto && t.apto.toLowerCase().includes(term))
    );
    renderTable(filtered);
});

function toggleModal(show) {
    if (show) MODAL.classList.remove('hidden');
    else MODAL.classList.add('hidden');
}

// INICIALIZACIÓN
document.addEventListener('DOMContentLoaded', cargarInquilinos);
