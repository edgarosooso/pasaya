// 1. ESTADO GLOBAL
let tenants = [];
const TABLE_BODY = document.getElementById('tenantTableBody');
const SEARCH_INPUT = document.getElementById('searchInput');
const FORM = document.getElementById('addTenantForm');
const MODAL = document.getElementById('tenantModal');

// Helper para obtener headers con token
const getHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('pasaya_token')}`
});

// 2. FUNCIÓN PARA CARGAR
async function cargarInquilinos() {
    try {
        console.log("Cargando inquilinos desde /api/inquilinos...");
        // Usamos el ID de urbanización para filtrar en el futuro si el backend lo requiere
        const response = await fetch('../api/inquilinos', {
            headers: getHeaders()
        });

        if (!response.ok) {
            console.error("Error en respuesta:", response.status);
            return;
        }

        const result = await response.json();
        console.log("DATOS RECIBIDOS:", result);

        if (result.success && Array.isArray(result.data)) {
            tenants = result.data;
            renderTable();
        }
    } catch (error) {
        console.error("Error de conexión:", error);
    }
}

// 3. RENDERIZAR TABLA
function renderTable(data = tenants) {
    TABLE_BODY.innerHTML = '';
    if (!data || data.length === 0) {
        TABLE_BODY.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-slate-400 font-medium">No se encontraron inquilinos.</td></tr>`;
        return;
    }

    data.forEach(tenant => {
        const row = document.createElement('tr');
        row.className = "hover:bg-slate-50 transition duration-150";

        const id = tenant.id || '0';
        const name = tenant.name || 'Sin nombre';
        const block = tenant.block || '';
        const apto = tenant.apto || '';
        const phone = tenant.phone || '';

        const status = tenant.status || 'Pendiente';
        const statusClass = status === 'Completado' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700';

        row.innerHTML = `
            <td class="p-4"><input type="checkbox" class="tenant-check" value="${id}"></td>
            <td class="p-4">
                <div class="font-semibold text-slate-800">${name}</div>
                <div class="text-xs text-slate-400">ID: #${id}</div>
            </td>
            <td class="p-4 text-sm text-slate-600">Bloque ${block} - Apto ${apto}</td>
            <td class="p-4 text-sm font-mono text-slate-500">${phone}</td>
            <td class="p-4"><span class="px-2.5 py-1 rounded-full text-xs font-bold ${statusClass}">${status}</span></td>
            <td class="p-4 text-center">
                <button onclick="sendInvite('${phone}', '${name}')" class="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm hover:bg-indigo-700 transition">
                    ENVIAR LINK
                </button>
            </td>
        `;
        TABLE_BODY.appendChild(row);
    });

    if (window.lucide) lucide.createIcons();
}

// 4. GUARDAR
FORM.addEventListener('submit', async (e) => {
    e.preventDefault();
   const payload = {
       nombre_completo: document.getElementById('mName').value,
       username: document.getElementById('mPhone').value,
       password: 'pasaya' + document.getElementById('mPhone').value.slice(-4),
       rol: 'residente',
       id_urbanizacion: localStorage.getItem('id_urbanizacion'),
       bloque: document.getElementById('mBlock').value,
       apto: document.getElementById('mApto').value
   };

    try {
        const response = await fetch('../api/pasaya-registro', {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(payload)
        });

        const result = await response.json();
        if (result.success) {
            alert("¡Inquilino guardado!");
            toggleModal(false);
            FORM.reset();
            cargarInquilinos();
        } else {
            alert("Error: " + result.message);
        }
    } catch (error) {
        alert("Error de conexión al guardar.");
    }
});

// 5. ENVIAR INVITACIÓN (WHATSAPP + LINK MULTI-TENANT)
function sendInvite(phone, name) {
    const idUrb = localStorage.getItem('id_urbanizacion') || '1';
    const nombreUrb = localStorage.getItem('nombre_urbanizacion') || 'Tu Unidad';

    // Apuntamos al registro de plataforma (PWA)
    const baseUrl = "https://dokasoft.com/lotoexpress/admin/registro-plataforma.html";

    // Construimos el link con los parámetros que la PWA capturará automáticamente
    const linkPWA = `${baseUrl}?id_urb=${idUrb}&nombre=${encodeURIComponent(nombreUrb)}`;

    const message = `Hola *${name}*, bienvenido a *PasaYa*. Para gestionar tus visitas en *${nombreUrb}*, regístrate e instala la App aquí: ${linkPWA}`;

    window.open(`https://wa.me/57${phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
}


function toggleModal(show) {
    if (show) MODAL.classList.remove('hidden');
    else MODAL.classList.add('hidden');
}

document.addEventListener('DOMContentLoaded', () => {
    console.log("🚀 PasaYa: Iniciando Dashboard...");

    // 1. FUNCIÓN DE LIMPIEZA TOTAL
    const limpiar = (val) => {
        if (!val || val === 'undefined' || val === 'null' || val === '' || val === '[object Object]') return null;
        return val.toString().trim();
    };

    // 2. EXTRAER Y CORREGIR DATOS (Con recuperación de emergencia)
    const userStr = localStorage.getItem('pasaya_user');
    let userData = {};
    try {
        userData = JSON.parse(userStr || '{}');
    } catch(e) { userData = {}; }

    // Prioridad 1: Llave directa | Prioridad 2: Objeto User | Prioridad 3: Fallback
    let direccion = limpiar(localStorage.getItem('pasaya_direccion')) || limpiar(userData.direccion_urb);
    let nombreUrb = limpiar(localStorage.getItem('nombre_urbanizacion')) || limpiar(userData.nombre_urb) || "PasaYa Control";
    let nombreAdmin = limpiar(userData.nombre_completo) || "Administrador";

    // 3. INYECTAR EN LA INTERFAZ

    // Título Principal
    const tituloEl = document.getElementById('urbNombrePrincipal');
    if (tituloEl) {
        tituloEl.innerText = nombreUrb;
    }

    // Dirección (Debajo del título)
    const direccionEl = document.getElementById('direccionUrb');
    if (direccionEl) {
        if (direccion && direccion !== "Dirección no registrada") {
            direccionEl.innerText = direccion;
            direccionEl.className = "text-xs text-slate-600 italic md:ml-12 font-semibold block";
        } else {
            // En lugar de error crítico, mostramos un aviso amigable
            direccionEl.innerHTML = `<span class="text-amber-600 font-medium italic md:ml-12">📍 Dirección no configurada en el sistema</span>`;
        }
    }

    // Nombre en el Perfil
    const adminNombreEl = document.getElementById('adminNombre');
    if (adminNombreEl) adminNombreEl.innerText = nombreAdmin;

    // 4. CARGAR TABLA
    cargarInquilinos();
});
