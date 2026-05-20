import 'colors';

export function enviarAsalaMensajeEmisor(socket, sala, datos) {
    console.log(`[MENSAJE INDIVIDUAL] Enviando a emisor en sala: ${sala}`.yellow);

    // socket.emit envía SOLO al cliente que originó la petición
    socket.emit("nov_enviar_A_sala_mensaje", {
        ...datos,
        sala_id: sala // Es buena práctica incluir el ID de la sala
    });
}