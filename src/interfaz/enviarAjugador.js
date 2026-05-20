import { obtenerDatosJugador } from "../../nov_noventa/obtenerDatosJugador.js";
import 'colors';

export async function enviarAjugador(io, socketId, nombreEvento, participante_id, sala_id, tiempoCirculo) {
    try {
        // Obtenemos los datos frescos de la base de datos
        const resultado = await obtenerDatosJugador(participante_id, sala_id);

        if (resultado.status === 'success') {
            const datosJugador = resultado.datos;

            // Convertimos tiempoCirculo a booleano explícito por seguridad
            const pasarTiempoCirculo = Boolean(tiempoCirculo);

            // Construimos un único objeto JSON que combine todo
            // Usamos el operador spread (...) para incluir todas las propiedades de datosJugador
            const respuestaFinal = {
                ...datosJugador,
                tiempoCirculo: pasarTiempoCirculo,
                segunodos: 15,
            };

            console.log("edgar osorio")
            console.table(respuestaFinal)

            // Enviamos el paquete de datos al socket específico
            io.to(socketId).emit(nombreEvento, respuestaFinal);

   

            // Logs de control en consola
            console.log(`[INTERFAZ] Evento '${nombreEvento}' enviado a ID: ${participante_id}`.green);
           console.log(` > Socket: ${socketId} | Círculo: ${pasarTiempoCirculo}`.cyan);
            
            // Opcional: ver los datos en formato tabla para depuración
            // console.table(respuestaFinal);

        } else {
            console.error(`[ERROR] No se encontraron datos para el jugador ${participante_id}`.red);
        }
    } catch (error) {
        console.error("Error crítico en enviarAjugador:".red, error.message);
    }
}