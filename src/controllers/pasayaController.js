
import { pool } from "../database/connection.js";
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

/**
 * Normaliza cualquier valor de verdad a un entero 1 o 0 para la base de datos.
 */
function normalizarBoolean(valor) {
    if (!valor) return 0;
    const v = valor.toString().toLowerCase().trim();
    return (v === '1' || v === 'true' || v === 'on' || v === 'yes') ? 1 : 0;
}

/*--------------------------------------------------------------------------------
                                 LOGIN ADMINISTRATIVO
---------------------------------------------------------------------------------*/
export async function login_Usuario_Pasaya(username, password) {
    try {
        console.log(">>> [DB] Intentando login para:", username, password);

        // 1. Buscamos el usuario y tratamos de unirlo con su urbanización
        const query = `
            SELECT
                u.*,
                urb.nombre_urb as db_nombre_urb,
                urb.direccion_urb as db_direccion_urb,
                urb.lat as db_lat,
                urb.lon as db_lon
            FROM psya_usuarios u
            LEFT JOIN psya_urbanizaciones urb ON u.id_urbanizacion = urb.id_urbanizacion
            WHERE u.username = ? AND u.estado = 1
        `;

        const [rows] = await pool.execute(query, [username]);

        if (rows.length === 0) return null;

        const user = rows[0];

        // 2. Verificamos contraseña (Compatibilidad con password y password_hash)
        const hashToCompare = user.password_hash || user.password;
        const match = await bcrypt.compare(password, hashToCompare);

        if (!match) return null;
        // Si el JOIN falló o la dirección está vacía, forzamos la carga de la Urbanización 1 o la primera que exista

        const responseData = {
            id_usuario: user.id_usuario,
            nombre_completo: user.nombre_completo,
            username: user.username,
            rol: user.rol || 'admin',
            id_urbanizacion: user.id_urbanizacion || 1,
            nombre_urb: user.db_nombre_urb,
            direccion_urb: user.db_direccion_urb,
            lat: user.db_lat || '6.266023',
            lon: user.db_lon || '-75.6008586',
            bloque: user.bloque || '',
            apto: user.apto || ''
        };

        console.log(">>> [LOGIN EXITOSO] Enviando a frontend:", responseData.nombre_urb, "|", responseData.direccion_urb);
        return responseData;

    } catch (error) {
        console.error('Error en login_Usuario_Pasaya:', error);
        throw error;
    }
}



export const crear_Ticket_Pasaya = async (datos) => {
    try {
        // 1. Extraer y Normalizar datos
        const id_usuario = datos.id_usuario_creador || datos.id_usuario;
        const nombre_visitante = datos.visitante_nombre;
        const cedula = datos.visitante_cedula || '0';
        const celular = datos.visitante_celular || '0';
        const destino = datos.destino_casa_apto;
        const anfitrion = datos.anfitrion_nombre;
        const expiracion = datos.fecha_expiracion;
        const placa = datos.placa_vehiculo || '';
        const tipo = datos.tipo_visitante || 'INVITADO';
        const es_mensajeria = datos.es_mensajeria || 0;
        const foto = datos.foto_visitante || null;

        // Detección automática de tipo de vehículo para el control de aforo
        const tipo_vehiculo = detectarVehiculo(placa);

        // 2. Seguridad para el id_urbanizacion (Corregido nombre de tabla a psya_usuarios)
        let id_urbanizacion = datos.id_urbanizacion;
        if (!id_urbanizacion) {
            const [user] = await pool.query('SELECT id_urbanizacion FROM psya_usuarios WHERE id_usuario = ?', [id_usuario]);
            id_urbanizacion = user.length > 0 ? user[0].id_urbanizacion : 1;
        }

        // 3. Insertar con tipo_vehiculo incluido para el aforo
        const [result] = await pool.query(
            `INSERT INTO psya_tickets
            (id_usuario_creador, id_urbanizacion, visitante_nombre, visitante_cedula, visitante_celular,
             destino_casa_apto, anfitrion_nombre, fecha_expiracion, placa_vehiculo, tipo_vehiculo,
             tipo_visitante, es_mensajeria, foto_visitante, estado_acceso, fecha_creacion)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'EN_PROCESO', NOW())`,
            [
                id_usuario,
                id_urbanizacion,
                nombre_visitante,
                cedula,
                celular,
                destino,
                anfitrion,
                expiracion,
                placa,
                tipo_vehiculo,
                tipo,
                es_mensajeria,
                foto
            ]
        );

        console.log(`>>> [TICKET] Creado ID: ${result.insertId} para ${nombre_visitante} en Urb: ${id_urbanizacion}`);

        // Construcción de la URL de ticket para compartir (WhatsApp)
        const id_ticket = result.insertId;
        let nombreArchivo = 'registro-visitante.html';
        const tipoUpper = tipo.toUpperCase();

        if (tipoUpper === 'PLATAFORMA' || nombre_visitante === 'Uber') {
            nombreArchivo = 'registro-plataforma.html';
        } else if (tipoUpper === 'DOMICILIO') {
            nombreArchivo = 'registro-domicilio.html';
        }

        const url_ticket = `https://dokasoft.com/lotoexpress/admin/${nombreArchivo}?id_ticket=${id_ticket}`;

        return {
            id_ticket,
            success: true,
            url_ticket
        };

    } catch (error) {
        console.error("Error en crear_Ticket_Pasaya:", error);
        throw error;
    }
};

// Reemplaza la función crear_Ticket_Pasaya en C:/NodeJsPasaYa/src/controllers/pasayaController.js




export async function obtener_Inquilinos(id_urb) {
    const [rows] = await pool.execute(
        'SELECT id_usuario as id, nombre_completo as name, bloque as block, apto, username as phone, rol FROM psya_usuarios WHERE id_urbanizacion = ? AND estado = 1',
        [id_urb || 1]
    );
    return rows;
}

// Nueva función para obtener todos los usuarios (Inquilinos y Vigilantes)
export async function obtener_Usuarios(id_urb) {
    try {
        const [rows] = await pool.execute(
            'SELECT id_usuario, nombre_completo, username, rol, bloque, apto, estado FROM psya_usuarios WHERE id_urbanizacion = ? AND estado = 1',
            [id_urb || 1]
        );
        return rows;
    } catch (error) {
        console.error('Error en obtener_Usuarios:', error);
        throw error;
    }
}



// Actualizar datos de un favorito
export async function actualizar_Favorito(id_favorito, datos) {
    const { nombre, cedula, celular, placa } = datos;
    try {
        const query = `UPDATE psya_favoritos SET nombre_visitante=?, cedula_visitante=?, celular_visitante=?, placa_visitante=? WHERE id_favorito=?`;
        const [result] = await pool.execute(query, [nombre, cedula, celular, placa, id_favorito]);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('Error al actualizar favorito:', error);
        throw error;
    }
}

export async function guardar_Favorito(datos) {
    console.log(">>> [DB] Guardando favorito con datos:", datos);
    const id_usuario_inquilino = datos.id_usuario || datos.id_usuario_inquilino;
    const nombre = datos.nombre || 'Invitado';
    const cedula = (datos.cedula == null || datos.cedula.toString().trim() === "") ? "0" : datos.cedula;
    const celular = (datos.celular == null || datos.celular.toString().trim() === "") ? "0" : datos.celular;
    const placa = datos.placa || "";

    if (!id_usuario_inquilino) {
        console.error(">>> [ERROR] Intentando guardar favorito sin id_usuario");
        throw new Error("ID de usuario es requerido");
    }

    try {
        const query = `INSERT INTO psya_favoritos (id_usuario_inquilino, nombre_visitante, cedula_visitante, celular_visitante, placa_visitante) VALUES (?, ?, ?, ?, ?)`;
        const [result] = await pool.execute(query, [id_usuario_inquilino, nombre, cedula, celular, placa]);
        return result.insertId;
    } catch (error) {
        console.error('Error al guardar favorito:', error);
        throw error;
    }
}

function detectarVehiculo(placa) {
    const p = (placa && typeof placa === 'string') ? placa.toUpperCase().trim() : (placa || '');

    if (p.includes('PIE') || p === '' || p === 'N/A') return "PEATON";

    const regexMoto = /^[A-Z]{3}[0-9]{2}[A-Z]{1}$/;
    const regexCarro = /^[A-Z]{3}[0-9]{3}$/;

    if (regexMoto.test(p)) return "MOTO";
    if (regexCarro.test(p)) return "CARRO";

    return "OTRO";
}

// Asegúrate de importar tu función desde donde esté definida
// import { completar_Registro_Visitante } from './tus_funciones_db.js';


/*--------------------------------------------------------------------------------
                             OPERACIONES VIGILANTE
---------------------------------------------------------------------------------*/

export async function consultar_Ticket_Vigilante(termino) {
    const busqueda = termino.trim().toUpperCase();
    const query = `
        SELECT t.* FROM psya_tickets t
        WHERE (t.visitante_cedula = ? OR t.placa_vehiculo = ?)
        AND t.estado_acceso = 'EN_PROCESO'
        AND t.fecha_expiracion > NOW()
        ORDER BY t.id_ticket DESC LIMIT 1`;
    try {
        const [rows] = await pool.execute(query, [busqueda, busqueda]);
        return rows.length > 0 ? rows[0] : null;
    } catch (error) {
        console.error('Error en consultar_Ticket_Vigilante:', error);
        throw error;
    }
}


export async function eliminar_Favorito(id) {
    const [res] = await pool.execute('DELETE FROM psya_favoritos WHERE id_favorito = ?', [id]);
    return res.affectedRows > 0;
}



/**
 * Calcula el aforo actual basándose en los vehículos dentro que NO son mensajería.
 * Excluye peatones para un conteo preciso de cupos de parqueo.
 */
export async function obtener_Conteo_Aforo(id_urb) {
    try {
        const query = `
            SELECT COUNT(*) as ocupados
            FROM psya_tickets
            WHERE id_urbanizacion = ?
              AND en_unidad = 1
              AND tipo_visitante = 'INVITADO'
              AND tipo_vehiculo != 'PEATON'`;
        const [rows] = await pool.execute(query, [id_urb || 1]);
        return rows[0].ocupados || 0;
    } catch (error) {
        console.error('Error en obtener_Conteo_Aforo:', error);
        return 0;
    }
}


/**
 * Devuelve el estado completo del ticket para el frontend.
 * Es vital para que el HTML sepa si mostrar el QR o el formulario.
 */
export async function obtener_Estado_Ticket(id_ticket) {
    try {
        const query = `
            SELECT
                t.*,
                urb.direccion_urb, -- Nombre exacto en psya_urbanizaciones
                urb.lat,           -- Nombre exacto en psya_urbanizaciones
                urb.lon,           -- Nombre exacto en psya_urbanizaciones
                urb.nombre_urb
            FROM psya_tickets t
            INNER JOIN psya_urbanizaciones urb ON t.id_urbanizacion = urb.id_urbanizacion
            WHERE t.id_ticket = ?`;

        const [rows] = await pool.execute(query, [id_ticket]);

        if (rows.length === 0) return null;

        const t = rows[0];

        // Lógica de validación de PasaYa
        const esRegistroCompleto = (t.visitante_cedula && t.visitante_cedula !== '0' && t.foto_visitante !== null);
        const esExpirado = new Date(t.fecha_expiracion) < new Date();

        return {
            ...t,
            esRegistroCompleto,
            esExpirado,
            // Mapeo opcional para mantener compatibilidad si el frontend usa nombres largos
            direccion: t.direccion_urb,
            latitud: t.lat,
            longitud: t.lon
        };
    } catch (error) {
        console.error('Error en obtener_Estado_Ticket:', error);
        throw error;
    }
}

export async function obtener_Favoritos(id_usuario) {
    const [rows] = await pool.execute('SELECT * FROM psya_favoritos WHERE id_usuario_inquilino = ? ORDER BY nombre_visitante ASC', [id_usuario]);
    return rows;
}


/*--------------------------------------------------------------------------------
         Obtener Historial de Visitantes Activos (Solo Autorizados)
---------------------------------------------------------------------------------*/
// // export async function obtener_Historial_Reciente(id_urb) {
// //     try {
// //         // Forzamos que traiga el campo en_unidad y es_mensajeria explícitamente
// //         const query = `
// //             SELECT t.*, u.nombre_completo as anfitrion, t.en_unidad, t.tipo_vehiculo, t.es_mensajeria
// //             FROM psya_tickets t
// //             LEFT JOIN psya_usuarios u ON t.id_usuario_creador = u.id_usuario
// //             WHERE t.id_urbanizacion = ? AND t.en_unidad = 1
// //             ORDER BY t.id_ticket DESC
// //             LIMIT 20`;
// //         const [rows] = await pool.execute(query, [id_urb || 1]);
// //         console.log(`-> Historial solicitado para Urb ${id_urb}. Enviando ${rows.length} personas dentro.`);
// //         return rows;
// //     } catch (error) {
// //         console.error('Error en obtener_Historial_Reciente:', error);
// //         throw error;
// //     }
// // }


export async function obtener_Historial_Reciente(id_urb) {
    try {
        const query = `
            SELECT t.*, u.nombre_completo as anfitrion, t.en_unidad, t.tipo_vehiculo, t.es_mensajeria
            FROM psya_tickets t
            LEFT JOIN psya_usuarios u ON t.id_usuario_creador = u.id_usuario
            WHERE t.id_urbanizacion = ? AND t.en_unidad = 1
            ORDER BY t.id_ticket DESC
            LIMIT 20`;

        const [rows] = await pool.execute(query, [id_urb || 1]);

        // Sincronización con el aforo real (No basado en el LIMIT 20 del historial)
        const ocupados = await obtener_Conteo_Aforo(id_urb);

        // Intentar obtener el límite real de la configuración
        const [config] = await pool.execute('SELECT cupo_max_carros FROM psya_configuracion_copropiedad WHERE id_copropiedad = ?', [id_urb || 1]);
        const totalCupos = config[0]?.cupo_max_carros || 50;
        const disponibles = totalCupos - ocupados;

        const dataConAforo = rows.map(row => ({
            ...row,
            total_cupos: totalCupos,
            ocupados: ocupados,
            disponibles: disponibles
        }));

        console.log(`-> Enviando ${rows.length} registros con aforo sincronizado.`);
        return dataConAforo;
    } catch (error) {
        console.error('Error en obtener_Historial_Reciente:', error);
        throw error;
    }
}


/*--------------------------------------------------------------------------------
         Obtener Ticket por ID (Básico)
---------------------------------------------------------------------------------*/

export async function obtener_Ticket_Por_Id(id_ticket) {
    try {
        const [rows] = await pool.execute(`
            SELECT
                t.*,
                urb.direccion_urb,
                urb.lat,
                urb.lon,
                urb.nombre_urb
            FROM psya_tickets t
            INNER JOIN psya_urbanizaciones urb ON t.id_urbanizacion = urb.id_urbanizacion
            WHERE t.id_ticket = ?`, [id_ticket]);

        return rows.length > 0 ? rows[0] : null;
    } catch (error) {
        console.error('Error en obtener_Ticket_Por_Id:', error.message);
        throw error;
    }
}


export async function registrar_Salida_Ticket(id_ticket) {
    try {
        const [result] = await pool.execute(`
            UPDATE psya_tickets SET estado_acceso = 'FINALIZADO', hora_salida = NOW(), en_unidad = 0
            WHERE id_ticket = ?`, [id_ticket]);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('Error en registrar_Salida_Ticket:', error);
        throw error;
    }
}



/*--------------------------------------------------------------------------------
                             GESTIÓN DE USUARIOS
---------------------------------------------------------------------------------*/
// //  export async function registrar_Usuario_Pasaya(nombre_completo, username, password, id_urbanizacion, bloque, apto, rol = 'residente') {
// //     try {
// //         // Limpieza de datos para evitar 'undefined'
// //         const b = (bloque === undefined || bloque === null) ? '' : bloque;
// //         const a = (apto === undefined || apto === null) ? '' : apto;
// //         const idUrb = (id_urbanizacion === undefined || id_urbanizacion === null || id_urbanizacion === '') ? 1 : id_urbanizacion;
// //         const r = (rol === undefined || rol === null) ? 'residente' : id_urbanizacion;

// //         console.log(">>> [DB] Grabando:", { nombre_completo, username, idUrb, r });

// //         const salt = await bcrypt.genSalt(SALT_ROUNDS);
// //         const passwordHash = await bcrypt.hash(password, salt);

// //         // El orden de los '?' debe ser: nombre, user, pass, rol, idUrb, bloque, apto
// //         const [result] = await pool.execute(
// //             `INSERT INTO psya_usuarios (nombre_completo, username, password_hash, rol, id_urbanizacion, bloque, apto, estado)
// //              VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
// //             [nombre_completo, username, passwordHash, r, idUrb, b, a]
// //         );

// //         return { id_usuario: result.insertId, nombre_completo, username, rol: r, id_urbanizacion: idUrb };
// //     } catch (error) {
// //         console.error('Error en registrar_Usuario_Pasaya:', error);
// //         throw error;
// //     }
// // }
// // // export async function registrar_Usuario_Pasaya(nombre_completo, username, email, password, id_urbanizacion, bloque, apto, rol = 'residente') {
// // //     try {
// // //         // 1. Limpieza de datos (Garantizar strings para MySQL)
// // //         const b = (bloque === undefined || bloque === null) ? '' : String(bloque);
// // //         const a = (apto === undefined || apto === null) ? '' : String(apto);
// // //         const idUrb = (id_urbanizacion === undefined || id_urbanizacion === null || id_urbanizacion === '') ? 1 : id_urbanizacion;
// // //         const r = (rol === undefined || rol === null || rol === '') ? 'residente' : rol;

// // //         console.log(">>> [DB] Validando existencia de:", username);

// // //         // 2. VALIDACIÓN: Evitar ER_DUP_ENTRY retornando null para manejar el 409
// // //         const [existing] = await pool.execute(
// // //             'SELECT id_usuario FROM psya_usuarios WHERE username = ?',
// // //             [username]
// // //         );

// // //         if (existing.length > 0) {
// // //             console.log(">>> [DB] El usuario ya existe:", username);
// // //             return null;
// // //         }

// // //         // 3. Encriptación
// // //         const salt = await bcrypt.genSalt(SALT_ROUNDS);
// // //         const passwordHash = await bcrypt.hash(password, salt);

// // //         // 4. Inserción con estado activo (1) por defecto
// // //         const [result] = await pool.execute(
// // //             `INSERT INTO psya_usuarios (nombre_completo, username, email, password_hash, rol, id_urbanizacion, bloque, apto, estado)
// // //              VALUES (?, ?, ?, ?, ?, ?, ?,?, 1)`,
// // //             [nombre_completo, username, passwordHash, r, idUrb, b, a]
// // //         );

// // //         return {
// // //             id_usuario: result.insertId,
// // //             nombre_completo,
// // //             username,
// // //             rol: r,
// // //             id_urbanizacion: idUrb
// // //         };

// // //     } catch (error) {
// // //         console.error('Error en registrar_Usuario_Pasaya:', error);
// // //         throw error;
// // //     }
// // // }

export async function registrar_Usuario_Pasaya(nombre_completo, username, email, password, id_urbanizacion, bloque, apto, rol = 'residente') {
    try {
        // 1. Limpieza de datos

        
        const b = (bloque == null) ? '' : String(bloque);
        const a = (apto == null) ? '' : String(apto);
        const idUrb = (id_urbanizacion == null || id_urbanizacion === '') ? 1 : id_urbanizacion;
        const r = (rol == null || rol === '') ? 'residente' : rol;
        const userEmail = (email == null) ? '' : String(email).trim();

        console.log(">>> [DB] Validando existencia de:", username, "o", userEmail);

        // 2. VALIDACIÓN: Evitar duplicados tanto en username (celular) como en email
        const [existing] = await pool.execute(
            'SELECT id_usuario FROM psya_usuarios WHERE username = ? OR email = ?',
            [username, userEmail]
        );

        if (existing.length > 0) {
            console.log(">>> [DB] El usuario o email ya existe.");
            return null;
        }

        // 3. Encriptación
        const SALT_ROUNDS = 10; // Asegúrate de que esta constante esté definida
        const salt = await bcrypt.genSalt(SALT_ROUNDS);
        const passwordHash = await bcrypt.hash(password, salt);

        // 4. Inserción corregida (9 columnas declaradas, 9 valores enviados)
        const query = `
            INSERT INTO psya_usuarios 
            (nombre_completo, username, email, password_hash, rol, id_urbanizacion, bloque, apto, estado)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`;

        const [result] = await pool.execute(query, [
            nombre_completo, 
            username, 
            userEmail,     // Añadido en la posición correcta
            passwordHash, 
            r, 
            idUrb, 
            b, 
            a
        ]);

        return {
            id_usuario: result.insertId,
            nombre_completo,
            username,
            email: userEmail,
            rol: r,
            id_urbanizacion: idUrb
        };

    } catch (error) {
        console.error('Error en registrar_Usuario_Pasaya:', error);
        throw error;
    }
}

export async function completar_Registro_Visitante(id_ticket, datos = {}) {
    if (typeof id_ticket === 'object') {
        datos = id_ticket;
        id_ticket = datos.id_ticket;
    }

    try {
        console.log(`>>> [BACKEND] Procesando ID: ${id_ticket}`);

        // 1. Datos para columnas de texto libre (VARCHAR)
        const v_placa = String(datos.visitante_placa || 'A PIE').toUpperCase().trim();
        const v_nombre = datos.visitante_nombre || 'Visitante';
        const v_cedula = datos.visitante_cedula || '0';
        const v_foto = datos.foto_visitante || null;

        // 2. Aquí usas tu función detectarVehiculo (Para la columna 'tipo_vehiculo')
        const v_tipo_vehiculo = detectarVehiculo(v_placa); // Devuelve "MOTO", "CARRO", etc.

        // 3. Sincronización dinámica del tipo de visitante
        // Si no viene en los datos, usamos null para que el IFNULL en SQL mantenga el valor original
        const v_tipo_visitante = datos.tipo_visitante || null;

        const v_mensajeria = (datos.es_mensajeria === 1 || datos.es_mensajeria === true) ? 1 : 0;

        // 4. El UPDATE con las columnas reales
        await pool.query(`
            UPDATE psya_tickets
            SET visitante_nombre = ?,
                visitante_cedula = ?,
                placa_vehiculo = ?,
                tipo_vehiculo = ?,
                foto_visitante = ?,
                es_mensajeria = ?,
                tipo_visitante = IFNULL(?, tipo_visitante), -- No sobreescribe si es null
                estado_acceso = 'EN_PROCESO'
            WHERE id_ticket = ?`,
            [
                v_nombre,
                v_cedula,
                v_placa,
                v_tipo_vehiculo,
                v_foto,
                v_mensajeria,
                v_tipo_visitante,
                id_ticket
            ]
        );

        console.log(">>> [BACKEND] ¡Registro exitoso en psya_tickets!");
        return await obtener_Ticket_Por_Id(id_ticket);

    } catch (error) {
        console.error('Error crítico:', error.message);
        throw error;
    }
}

export async function actualizar_Estado_Ticket(id_ticket, nuevo_estado, es_mensajeria = 0) {
    try {
        const estadoFinal = nuevo_estado.toUpperCase();

        // El UPDATE ya NO debe tocar la columna tipo_visitante
        // para que no se sobreescriba como 'DOMICILIO'
        const [result] = await pool.execute(`
            UPDATE psya_tickets
            SET estado_acceso = ?,
                es_mensajeria = ?,
                fecha_validacion = IF(? = 'VALIDADO', NOW(), fecha_validacion),
                fecha_ingreso = IF(? = 'VALIDADO', NOW(), fecha_ingreso),
                en_unidad = IF(? = 'VALIDADO', 1, 0)
            WHERE id_ticket = ?`,
            [
                estadoFinal,
                normalizarBoolean(es_mensajeria),
                estadoFinal,
                estadoFinal,
                estadoFinal,
                id_ticket
            ]
        );

        return result.affectedRows > 0;
    } catch (error) {
        console.error('Error en actualizar_Estado_Ticket:', error);
        throw error;
    }
}