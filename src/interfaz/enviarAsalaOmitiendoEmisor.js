import 'colors';

export function enviarAsalaOmitiendoEmisor(socket, sala, datos) {
    console.log(`[INTERFAZ] Difundiendo datos en ${sala} (omitiendo emisor)`.yellow);

    // Al usar socket.to(sala) en lugar de io.to(sala), 
    // Socket.io se encarga de no enviárselo al origen.
    socket.to(sala).emit("nov_enviar_A_sala", {
        ...datos
    });
}