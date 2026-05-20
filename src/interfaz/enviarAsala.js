import { pool } from '../database/connection.js';
import 'colors';

/**
 * Consulta la DB y difunde los datos a la sala.
 * @param {object} io - Instancia de Socket.io.
 * @param {number} participante_id - ID del jugador.
 * @param {number} sala_id - ID de la sala.
 * @param {boolean} girarNumeroBolsa - Si debe girar la bolsa en el cliente.
 * @param {string} tipoDePoderReal - El poder que se está ejecutando.
 */
export async function enviarAsala(io, participante_id, sala_id, girarNumeroBolsa, tipoDePoderReal) {
    const nombreCuarto = `sala_${sala_id}`;
    let numeroSacadoFinal;

    console.log(`Buscando datos actualizados para el jugador: ${participante_id}`.cyan);

    try {
        // 1. Consulta con JOIN para obtener datos frescos
        // Nota: Asegúrate de que los puntos ya se hayan guardado en la DB antes de llamar a esta función.
        const [rows] = await pool.execute(
            ` SELECT 
                s.numeroSacado, 
                p.id AS participante_id, 
                p.escudo_activado, 
                pl.id_player AS jugador_id_real, 
                pl.username AS nombre_jugador,
                p.puntos_acumulados
            FROM nov_salas s
            JOIN nov_participantes p ON p.sala_id = s.id
            JOIN players pl ON p.jugador_id = pl.id_player -- ¡Unión por ID, mucho más rápido!
            WHERE p.id = ? AND s.id = ?;`,
            [participante_id, sala_id]
        );

        if (rows.length === 0) {
            console.log(`No se encontró el participante ${participante_id} en la sala ${sala_id}`.red);
            return;
        }

        const datosDB = rows[0];
        console.table(datosDB); 

        // LOG de depuración para ver qué trae la base de datos realmente
        console.log(`[DB CHECK] Puntos en DB: ${datosDB.puntos_acumulados} | Escudo: ${datosDB.escudo_activado}  nombre jugador  ${datosDB.nombre_jugador} `.yellow);

        if (girarNumeroBolsa) {
            numeroSacadoFinal = Number(datosDB.numeroSacado);
        } else {
            numeroSacadoFinal = 0;
        }

        // 2. Construcción del JSON dinámico
        const configuracionSala = {
            numeroSacado: numeroSacadoFinal,
            puntos_acumulados: Number(datosDB.puntos_acumulados) || 0,
            id: datosDB.jugador_id_real,
            nombre_jugador: datosDB.nombre_jugador,
            tipo_bolsa: datosDB.tipo_bolsa,
            escudo: Boolean(datosDB.escudo_activado), // Recordatorio: El jugador activa el Muro
            segundos: 15,
            tipoPoder: tipoDePoderReal
        };

        // Enviar a la sala específica (Flutter/Web)
        io.to(nombreCuarto).emit("nov_enviar_A_sala", configuracionSala);

  



        // Enviar global (si es necesario para Unity, aunque lo ideal sería usar salas también)
        // io.emit("nov_enviar_A_sala", configuracionSala);

        console.log("Transmisión exitosa a la sala:".green, nombreCuarto);
        console.table(configuracionSala);

    } catch (error) {
        console.error("Error crítico en enviarAsala:".red, error.message);
    }
}