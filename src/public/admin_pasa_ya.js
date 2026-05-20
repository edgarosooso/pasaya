// 🚀 PASAYA CORE v7.0 - SOLUCIÓN DEFINITIVA CACHÉ
let tenants = [];

// 1. LIMPIADOR AGRESIVO DE LOCALSTORAGE
function limpiarSesionCorrupta() {
    const llaves = Object.keys(localStorage);
    llaves.forEach(key => {
        const val = localStorage.getItem(key);
        // Si el valor es literal "undefined", "null" o está vacío, borrar llave
        if (val === 'undefined' || val === 'null' || val === '' || val === '0') {
            console.log("🧹 Borrando basura:", key);
            localStorage.removeItem(key);
        }
    });
}

async function cargarInquilinos() {
    try {
        const token = localStorage.getItem('pasaya_token');
        // Usamos ../api/ para que el Proxy de IIS lo mande al puerto 3002
        const response = await fetch('../api/inquilinos', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await response.json();
        if (result.success) {
            tenants = result.data;
            renderTable();
        }
    } catch (e) { console.error("Error en carga de inquilinos"); }
}

async function cargarEstadisticas() {
    try {
        const token = localStorage.getItem('pasaya_token');
        const response = await fetch('../api/historial-reciente', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await response.json();
        if (result.success) {
            console.log("📊 Estadísticas cargadas:", result.aforo);

            // Actualización de contadores de aforo en el DOM
            const aforoElement = document.getElementById('aforo_count');
            if (aforoElement) {
                aforoElement.innerText = result.aforo.ocupados;
            }
        }
    } catch (e) { console.error("Error en carga de estadísticas", e); }
}

function renderTable() {
    const tbody = document.getElementById('tenantTableBody');
    if (!tbody) return;
    tbody.innerHTML = tenants.map(t => `
        <tr class="hover:bg-slate-50 transition">
            <td class="p-4"><input type="checkbox"></td>
            <td class="p-4 font-semibold text-slate-700">${t.name || 'Sin nombre'}</td>
            <td class="p-4 text-sm text-slate-600">Bloque ${t.block || ''} - Apto ${t.apto || ''}</td>
            <td class="p-4 text-sm font-mono text-slate-500">${t.phone || ''}</td>
            <td class="p-4"><span class="px-2 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700">ACTIVO</span></td>
            <td class="p-4 text-center"><button class="bg-indigo-600 text-white px-3 py-1 rounded-lg text-xs font-bold">VER</button></td>
        </tr>
    `).join('');
}

document.addEventListener('DOMContentLoaded', () => {
    console.log("⚡ CORE v7: Ejecutando limpieza...");
    limpiarSesionCorrupta();

    // 2. RECUPERACIÓN MULTI-FUENTE (Robustez Multi-tenant)
    const userStr = localStorage.getItem('pasaya_user');
    let user = {};
    try {
        user = JSON.parse(userStr || '{}');
    } catch(e) { console.error("Error parseando usuario"); }

    // Prioridad Absoluta: Datos del objeto 'user' que viene del servidor
    const nombre = user.nombre_urb || localStorage.getItem('nombre_urbanizacion') || "PasaYa Residencial";
    const direccion = user.direccion_urb || localStorage.getItem('pasaya_direccion') || "Dirección por configurar";
    const admin = user.nombre_completo || "Administrador";

    console.log("🚀 Inyectando Tenant:", { nombre, direccion });

    // 3. INYECCIÓN EN LOS IDs v6 (Con estilo forzado para confirmar carga)
    const elNombre = document.getElementById('urbNombre_v6');
    if (elNombre) {
        elNombre.innerText = nombre;
        elNombre.style.color = "#1A237E"; // Azul Cobalto (Indica v7 activa)
        console.log("✅ Nombre Inyectado:", nombre);
    }

    const elDir = document.getElementById('direccion_v6');
    if (elDir) {
        elDir.innerText = direccion;
        if (direccion.includes("Pendiente") || direccion === "") {
             elDir.innerHTML = `<span class="text-red-500 font-bold">⚠️ Datos incompletos en el servidor.</span> <button onclick="cerrarSesion()" class="underline text-indigo-700 ml-2">Re-iniciar sesión</button>`;
        }
    }

    const elAdmin = document.getElementById('adminNombre');
    if (elAdmin) elAdmin.innerText = admin;

    cargarInquilinos();
    cargarEstadisticas();
});

function toggleModal(show) {
    const modal = document.getElementById('tenantModal');
    if (modal) modal.classList.toggle('hidden', !show);
}

function enviarMasivo() {
    const user = JSON.parse(localStorage.getItem('pasaya_user') || '{}');
    const idUrb = user.id_urbanizacion || 1;
    const nombreUrb = user.nombre_urb || "Vivenza";

    // Generamos el link de registro (Ajustar a tu dominio real)
    const host = window.location.origin;
    const path = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/'));
    const link = `${host}${path}/registro-inquilino.html?urb=${idUrb}`;

    const mensaje = encodeURIComponent(`Hola! 👋 Te invitamos a registrarte en PasaYa (${nombreUrb}) para gestionar tus visitas. Haz clic aquí para crear tu cuenta: ${link}`);

    window.open(`https://wa.me/?text=${mensaje}`, '_blank');
}

// Lógica para agregar manualmente desde el modal
document.getElementById('addTenantForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('pasaya_token');
    const userStr = localStorage.getItem('pasaya_user');
    const user = JSON.parse(userStr || '{}');

    // Captura explícita de valores
    const nombre = document.getElementById('mName').value.trim();
    const phone = document.getElementById('mPhone').value.trim();
    const bloque = document.getElementById('mBlock').value.trim();
    const apto = document.getElementById('mApto').value.trim();

    console.log(">>> [UI] Enviando nuevo inquilino:", { nombre, phone, bloque, apto });

    const data = {
        nombre_completo: nombre,
        username: phone,
        password: "123", // Password temporal
        id_urbanizacion: user.id_urbanizacion || 1,
        bloque: bloque,
        apto: apto,
        rol: 'residente'
    };

    try {
        const res = await fetch('../api/pasaya-registro', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
        const result = await res.json();
        if(result.success) {
            alert("¡Inquilino agregado! Bloque: " + bloque + ", Apto: " + apto + ". Clave: 123");
            toggleModal(false);
            cargarInquilinos();
            e.target.reset(); // Limpiar formulario
        } else {
            alert("Error: " + result.message);
        }
    } catch (err) {
        console.error("Error en registro manual:", err);
        alert("Error de red al intentar registrar");
    }
});
