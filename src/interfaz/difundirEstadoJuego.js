import { pool } from '../database/connection.js';
import 'colors';

/**
 * Difunde el estado completo de la sala a todos los participantes.
 * Sincronizado para Unity y Flutter.
 * @param {Object} datosErupcion - Opcional. Contiene puntos_danio y mensaje si termina una erupción.
 */
export async function difundirEstadoJuego(
    io, 
    socket, 
    idActual, 
    idSiguiente, 
    sala_id, 
    poder = false, 
    tipoEvento = "actualizacion", 
    valorComodin, 
    mensajeSala, 
    poder_id_usado, 
    tipoComodin, 
    mensajeGlobal, 
    rankingData, 
    imagen_url,
    datosErupcion = null // <--- Parámetro clave para resolver lo de la bolsa oculta
) {
    
    // --- VALIDACIÓN DE EMERGENCIA ---
    // Si idSiguiente llega null (error común en pasarTurno), usamos idActual para evitar que el SQL falle.
    const siguienteProcesado = idSiguiente || idActual;

    console.log(`\n[DIFUSIÓN-IN] Sala: ${sala_id} | Evento: ${tipoEvento}`.magenta);
    console.log(`[DIFUSIÓN-DEBUG] IDs -> Actual: ${idActual}, Siguiente: ${siguienteProcesado}`.gray);

    try {
        const nombreCuarto = `sala_${sala_id}`;

        if (!idActual || !sala_id) {
            console.error(`[DIFUSIÓN-ERROR] Faltan IDs críticos en la llamada: idActual=${idActual}, sala_id=${sala_id}`.red);
            return;
        }

        // 1. Obtener datos actualizados de la BD
        const [rows] = await pool.execute(
            `SELECT p.id AS participante_id, p.puntos_acumulados, p.esta_eliminado, p.ha_parado, 
                    p.escudo_activado, p.tipo_bolsa, p.avatar_url,
                    pl.id_player AS jugador_id_real, pl.username AS nombre_jugador, s.numeroSacado
            FROM nov_participantes p
            INNER JOIN players pl ON p.jugador_id = pl.id_player
            INNER JOIN nov_salas s ON p.sala_id = s.id
            WHERE p.id IN (?, ?) AND s.id = ?`,
            [idActual, siguienteProcesado, sala_id]
        );

        console.log(`[DIFUSIÓN-DB] Filas recuperadas: ${rows.length}`.gray);

        if (rows.length === 0) {
            console.warn(`[DIFUSIÓN-WARN] No se encontraron datos en la BD para los participantes en la sala ${sala_id}`.yellow);
            return;
        }

        // 2. Mapeo de datos (Aseguramos que dataActual y dataSiguiente siempre tengan un objeto válido)
        const dataActual = rows.find(r => r.participante_id == idActual) || rows[0];
        const dataSiguiente = rows.find(r => r.participante_id == siguienteProcesado) || rows[rows.length - 1];

        // 3. Construcción del Súper JSON para Unity
        const estadoCompleto = {
            sala: {
                tipo_bolsa: dataSiguiente.tipo_bolsa || "NORMAL",
                imagen_url: imagen_url || "",
                numeroSacado: dataActual.numeroSacado || 0,
                avatar_url: dataActual.avatar_url || "",
                mensajeSala: mensajeSala || "",
                sala_id: Number(sala_id),
                valorComodin: Number(valorComodin) || 0,
                notificacionPoder: mensajeSala || "",
                poder_id: Number(poder_id_usado) || 0,
                tipo_comodin: tipoComodin || "",
                ranking_final: rankingData || [],
                mensajeGlobal: mensajeGlobal || "",
                // Si hubo erupción, este objeto lleva los datos; si no, va nulo.
                erupcion: datosErupcion 
            },
            jugadorAccion: {
                id: dataActual.jugador_id_real,
                nombre: dataActual.nombre_jugador,
                puntos: dataActual.puntos_acumulados,
                progreso: (dataActual.puntos_acumulados / 200),
                estaEliminado: (tipoEvento === "eliminado") ? true : Boolean(dataActual.esta_eliminado),
                estaPlantado: Boolean(dataActual.ha_parado),
                accionRealizada: tipoEvento
            },
            jugadorTurno: {
                id: dataSiguiente.jugador_id_real,
                nombre: dataSiguiente.nombre_jugador,
                tipoBolsa: dataSiguiente.tipo_bolsa || "NORMAL",
                muroActivo: true, 
                // ✅ IMPORTANTE: Esto le dice a Unity si debe mostrar el aro y la bolsa
                aroActivo: !(dataSiguiente.esta_eliminado || dataSiguiente.ha_parado),
                segundos: 15
            }
        };

        // 4. Emisión a la sala específica
        io.to(nombreCuarto).emit("nov_estado_juego_completo", estadoCompleto);

        console.log(`[DIFUSIÓN-OUT] ✅ Estado enviado con éxito a la sala: ${nombreCuarto}`.green.bold);

    } catch (error) {
        console.error(`[DIFUSIÓN-FATAL] Error en difundirEstadoJuego: ${error.message}`.red.bold);
        console.error(error.stack);
    }
}