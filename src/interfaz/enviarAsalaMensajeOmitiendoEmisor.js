import 'colors';

export function enviarAsalaMensajeOmitiendoEmisor( socket, sala, datos) {
    console.log(`nov_enviar_A_sala_mensajes${sala}  `.yellow);

    // Al usar socket.to(sala) en lugar de io.to(sala), 
    // Socket.io se encarga de no enviárselo al origen.
    socket.to(sala).emit("nov_enviar_A_sala_mensaje", {
        ...datos
    });

    // io.emit("nov_enviar_A_sala_mensaje", {
    //     ...datos
    // });




}