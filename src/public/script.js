// Registro de Service Worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').then(reg => {
            console.log('Service Worker registrado');
        });
    });
}

// Selector de contactos (API Web Nativa)
const btnContacts = document.getElementById('btnContacts');
btnContacts.addEventListener('click', async () => {
    if ('contacts' in navigator && 'ContactsManager' in window) {
        try {
            const props = ['name', 'tel'];
            const contacts = await navigator.contacts.select(props, { multiple: false });
            if (contacts.length > 0) {
                document.getElementById('nombre').value = contacts[0].name[0];
                document.getElementById('celular').value = contacts[0].tel[0].replace(/[^0-9]/g, '');
            }
        } catch (err) { console.log("Selector de contactos cerrado"); }
    } else {
        alert("Selector de contactos no disponible en este navegador. Intenta en Chrome desde Android.");
    }
});

// Botón Generar
document.getElementById('btnGenerar').addEventListener('click', () => {
    const nombre = document.getElementById('nombre').value;
    const celular = document.getElementById('celular').value;
    if(!nombre || !celular) {
        alert("Por favor ingresa nombre y celular");
        return;
    }
    alert("¡Ticket generado con éxito! Iniciando WhatsApp...");
    // Aquí iría tu fetch al backend para guardar el ticket
});
