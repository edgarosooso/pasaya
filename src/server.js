// el juego de noventa se empezo el dia 26 de diciembre de 2025



import { createServer } from "http"
import dotenv from "dotenv";
import express from "express";
import moment from "moment";
import colors from "colors";


import { pool } from "./database/connection.js";
 
// --------------------------------- PASAYA

import {checkIfUserExistsInPasaya} from '../funcionesPasaYa/checkIfUserExistsInPasaya.js';     
import { actualizarPasswordPasaya } from '../funcionesPasaYa/actualizarPasswordPasaya.js';      
import {
    registrar_Usuario_Pasaya,
    login_Usuario_Pasaya,
    crear_Ticket_Pasaya,
    consultar_Ticket_Vigilante,
    completar_Registro_Visitante,
    actualizar_Estado_Ticket,
    obtener_Historial_Reciente,
    registrar_Salida_Ticket,
    //guardar_Favorito,
    obtener_Favoritos,
    actualizar_Favorito,
    eliminar_Favorito,
    obtener_Inquilinos,
    obtener_Conteo_Aforo,
    obtener_Ticket_Por_Id,
    obtener_Estado_Ticket,
    guardar_Favorito,
    obtener_Usuarios


} from './controllers/pasayaController.js';


import fs from 'fs';
import multer from 'multer';
import jwt from 'jsonwebtoken';
import path from 'path';

import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


const isLocal = process.env.NODE_ENV !== 'production';

// Definimos la ruta base


dotenv.config();

// Usamos la ruta del .env, si no existe, usa una por defecto
const rutaComprobantes = process.env.PATH_COMPROBANTES || './comprobantes';

if (!fs.existsSync(rutaComprobantes)) {
    // Esto ya no fallará porque se creará dentro de tu carpeta de proyecto
    fs.mkdirSync(rutaComprobantes, { recursive: true });
}


import nodemailer from "nodemailer";
const verificationCodes = {};
const tiempoDeVentaMinutos = 2;  //sarita
import app from "./app.js";

const http = createServer(app); // ✅ LÍNEA CORREGIDA: Usando createServer de http
const activePlayersBySession = {};
const MAX_NUMBER = 75;
let sw



// 1. Archivos públicos locales (imágenes, estilos base)
app.use(express.static(path.join(__dirname, 'public')));

// 2. Archivos del Panel Administrativo (IIS)
// Usamos '/admin' para que cuando entres a dokasoft.com/admin/ busque en esa carpeta
const publicPath = 'C:\\inetpub\\wwwroot\\dokasoft\\lotoexpress\\admin';
app.use('/admin', express.static(publicPath));

// NUEVA RUTA para los archivos públicos de PasaYa (Landing, imágenes del logo, APK)
// Te sugiero crear una carpeta 'public_pasaya' en la raíz de tu proyecto de Node
const publicPathPasaya = path.join(path.resolve(), 'public_pasaya');
app.use('/registro', express.static(publicPathPasaya));

// Configuración de EJS (Las plantillas NO van en carpetas públicas por seguridad)
app.set('view engine', 'ejs');
app.set('views', './views');

const limiteMaximoCards = 6
dotenv.config();
const secretKey = process.env.SECRET_KEY;


// Configura el transporter de nodemailer
const transporter = nodemailer.createTransport({
    service: "gmail", // o tu servicio de correo
    auth: {
        user: "dokasoft.com@gmail.com",
        pass: "ocib fpnm bwog snud",
    },
});

const tokens = {
    "ABC123": {
        expires: new Date("2025-12-30T23:59:00Z").getTime()
    },
    "XYZ888": {
        expires: new Date("2025-12-25T00:00:00Z").getTime()
    }
};


app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Al inicio de tu index.js
const VERSION_SISTEMA = {
    numero: "1.2.0",
    nombre: "Erupción Update",
    fecha: "2026-04-13"
};


// ----------------------- RUTAS (Ejemplo) ----------------------------------------

app.get('/test', (req, res) => {
    // Es posible que necesites envolver la llamada a 'colors' si no se han extendido los prototipos.
    const currentTime = moment().format("YYYY-MM-DD HH:mm:ss");
    console.log("Acceso a la ruta raíz por pasaya  '/'");
    res.send(`Hola pasaya, el servidor está corriendo. Hora actual: ${colors.yellow(currentTime)}`);
});

  


/* ----------------------------------------------------------------
                    VALIDAR LAMZAMIENTO REGISTRO
 ---------------------------------------------------------------- */
app.get("/validate", (req, res) => {
    const { token } = req.query;
    console.log(`Validando token: ${token}`);

    if (!token || !tokens[token]) {
        return res.json({ valid: false, reason: "invalid" });
    }
    const now = Date.now();
    const exp = tokens[token].expires;

    if (now > exp) {
        return res.json({ valid: false, reason: "expired" });
    }

    return res.json({ valid: true });
});



// --------------- registro ----------------

app.post('/registro', async (req, res) => {
    // ... tu lógica de registro (sin cambios necesarios aquí)
    const { username, email, password } = req.body;


    if (!username || !email || !password) {
        return res.status(400).json({
            error: 'Faltan campos. Por favor, proporciona nombre, email y password.'
        });
    }

    try {
        const nuevoUsuario = await registrar_Usuario(username, email, password);

        if (nuevoUsuario === null) {
            return res.status(409).json({
                error: 'El nombre de usuario o el correo electrónico ya está registrado.'
            });
        }

        res.status(201).json({
            mensaje: 'Usuario registrado exitosamente.',
            usuario: nuevoUsuario
        });

    } catch (error) {
        console.error('Error en el endpoint /registro:', error);
        res.status(500).json({
            error: error.message || 'Error interno del servidor durante el registro.'
        });
    }
});

// --------------- enviar código ----------------

app.post("/send-code", async (req, res) => {
    const { email } = req.body;
    console.log(`Solicitud de envío de código para email: ${email}`);

    let correoSinGuion = email;
    let codigoReferido = "00";
    const contieneGuion = email.includes("-");

    if (contieneGuion) {
        const partes = email.split("-");
        // Asegurarse de limpiar espacios si es necesario
        correoSinGuion = partes[0].trim();
        codigoReferido = partes[1] && /^\d+$/.test(partes[1]) ? partes[1] : "00";
    }

    // ==========================================================
    // 🛑 VALIDACIÓN DE EXISTENCIA DEL USUARIO
    // ==========================================================
    try {
        // La función abre y cierra su propia conexión, solo requiere el email limpio
        const userExists = await checkIfUserExistsInMySQL(correoSinGuion);

        if (userExists) {
            console.warn(`[REGISTRO] Intento de registro con correo existente: ${correoSinGuion}`);

            // 409 Conflict: El recurso (correo) ya existe
            res.status(409).json({
                success: false,
                message: "Ya existe una cuenta registrada con este correo. Por favor, usa la opción de 'Iniciar Sesión'."
            });
            return; // Detener la ejecución de la ruta
        }
    } catch (error) {
        // Manejo de errores internos de la DB (conexión, consulta fallida, etc.)
        console.error("Error en validación de existencia de usuario:", error.message);
        res.status(500).json({
            success: false,
            message: "Error en el servidor al verificar la cuenta."
        });
        return;
    }
    // ==========================================================
    // Si la ejecución llega aquí, el usuario NO EXISTE y se procede al envío de código.

    let verificationCodeEmail;

    if (contieneGuion) {
        verificationCodeEmail = `${Math.floor(
            100 + Math.random() * 900
        )}-${codigoReferido}`;
        verificationCodes[correoSinGuion] = verificationCodeEmail;
        console.log(
            "Código con guion generado y guardado para",
            correoSinGuion,
            ":",
            verificationCodeEmail
        );
    } else {
        if (
            correoSinGuion in verificationCodes &&
            verificationCodes[correoSinGuion].includes("-")
        ) {
            verificationCodeEmail = verificationCodes[correoSinGuion];
            console.log(
                "Código existente con guion encontrado para",
                correoSinGuion,
                ":",
                verificationCodeEmail,
                ". No se genera nuevo código."
            );
        } else {
            verificationCodeEmail = Math.floor(
                100000 + Math.random() * 900000
            ).toString();
            verificationCodes[correoSinGuion] = verificationCodeEmail;
            console.log(
                "Código sin guion generado y guardado para",
                correoSinGuion,
                ":",
                verificationCodeEmail
            );
        }
    }

    const mailOptions = {
        from: "dokasoft.com@gmail.com",
        to: correoSinGuion,
        subject: "Código de verificación",
        text: `Tu código de verificación es: ${verificationCodeEmail}`,
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log("Código enviado", verificationCodeEmail, "a", correoSinGuion);
        res.json({ success: true, message: "Código enviado" });
    } catch (error) {
        console.error("Error al enviar código", error);
        res.status(500).json({
            success: false,
            message: "Error al enviar código",
            error: error.message,
        });
    }
});


app.post('/verificar-codigo', async (req, res) => {
    // 1. Obtener el código enviado por el cliente.
    // Asumimos que el cliente envía un JSON como: { "resetCode": "..." }
    const { resetCode } = req.body;

    console.log(`Verificando código de restablecimiento: ${resetCode}`);

    try {
        // Validación de que el código está presente en el cuerpo
        if (!resetCode) {
            return res.status(400).json({
                success: false,
                message: "Falta el código de verificación en el cuerpo de la solicitud."
            });
        }

        // 2. Llamar a la función de lógica que verifica en la base de datos
        const result = await verificarCodigo(resetCode);

        if (result.success) {
            // CÓDIGO VÁLIDO: Respuesta exitosa (200 OK)
            // En 'result' deberías incluir el ID del usuario (ej: id_player) para el siguiente paso.
            res.json(result);
        } else {
            // CÓDIGO INVÁLIDO/EXPIRADO/USADO: Respuesta de error de
        }

    } catch (error) {
        // ERROR DEL SERVIDOR (ej. fallo de conexión a DB, error inesperado)
        console.error('Error al procesar la verificación del código:', error.message);
        res.status(500).json({
            success: false,
            message: "Error interno del servidor. Inténtalo de nuevo más tarde."
        });
    }
});

/*--------------------------------------------------------------------------------
                CONFIRMAR PASSWORD RESETEAR
---------------------------------------------------------------------------------*/
app.post('/completar-reset', async (req, res) => {
    // 1. Obtener los datos necesarios del cuerpo de la solicitud
    const { resetCode, newPassword } = req.body;
    console.log(`Completando reseteo de contraseña con código: ${resetCode} `);
    console.log(`Completando reseteo de contraseña con código: ${newPassword} `);

    try {
        // Validaciones básicas de entrada
        if (!resetCode || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Faltan datos requeridos (código y/o contraseña nueva)."
            });
        }

        // 2. Llamar a la función de lógica para actualizar la contraseña y marcar el código como usado
        // (Esta función usa la conexión a MySQL que adaptamos)
        const result = await completarResetPassword(resetCode, newPassword);

        if (result.success) {
            // Éxito: Contraseña cambiada.
            res.json(result);
        } else {
            // Error (código inválido/DB fallida, etc.)
            res.status(500).json(result);
        }

    } catch (error) {
        console.error('Error al completar el reseteo de contraseña:', error.message);
        res.status(500).json({
            success: false,
            message: "Error interno al intentar completar el cambio de contraseña."
        });
    }
});


app.post(['/completar-registro-visitante', '/api/completar-registro-visitante'], async (req, res) => {
    // 1. Recibir datos (añadimos redundancia para evitar undefined)
    const {
        id_ticket,
        visitante_nombre,
        nombre,           // Alternativa
        visitante_placa,
        placa,            // Alternativa
        foto_visitante
    } = req.body;

    try {
        if (!id_ticket) {
            return res.status(400).json({ success: false, message: "ID de ticket no proporcionado." });
        }

        // 2. Normalizar datos antes de enviar a la función
        const datosParaActualizar = {
            visitante_nombre: visitante_nombre || nombre,
            visitante_placa: visitante_placa || placa,
            foto_visitante,
            es_mensajeria: 1 // Forzado para la lógica de Domicilio
        };

        // 3. Llamada a la función (que ya ajustamos para manejar los ENUM de psya_tickets)
        const ticketActualizado = await completar_Registro_Visitante(id_ticket, datosParaActualizar);

        res.json({
            success: true,
            message: "Registro completado con éxito",
            full_data: ticketActualizado
        });

    } catch (error) {
        // Log detallado para ti en la consola
        console.error('>>> [ERROR BACKEND]:', error.message);

        // Respuesta clara al frontend
        res.status(500).json({
            success: false,
            message: error.message.includes('Data truncated')
                ? "Error de formato en los datos (ENUM mismatch)."
                : "Error interno en el servidor."
        });
    }
});


/*---------------------------------------------------------------------------------
                            RESETEAR PASSWOORD
-----------------------------------------------------------------------------------*/
app.post('/forgot-password', async (req, res) => {
    const { email } = req.body;

    console.log(`Solicitud de restablecimiento de contraseña para email: ${email}`);

    if (!email) {
        return res.status(400).json({ success: false, message: 'El correo electrónico es obligatorio.' });
    }

    // Toda esa lógica se movió al servicio.

    try {
        // Llama a la función de servicio y espera su resultado.
        // El servicio maneja la verificación del usuario, la actualización de DB y el envío de email.
        const result = await resetearPassword(email);

        // El servicio está diseñado para devolver { success: true, message: ... }
        // incluso si el usuario no existe (por seguridad).

        res.json(result);

    } catch (error) {
        // El servicio ahora lanza un error si hay fallas en DB o envío.
        console.error('Error al procesar la solicitud de restablecimiento de contraseña:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor al intentar restablecer la contraseña. Intente más tarde.'
        });
    }
    // Ya no necesitas el bloque finally porque la conexión se maneja dentro del servicio.
});


// --------------- verificar código ----------------

app.post("/verify-code", (req, res) => {
    // ... tu lógica de verify-code (sin cambios necesarios aquí)
    const { email, code } = req.body;

    let correoSinGuion = email;
    let codigoReferido = "00";

    const contieneGuion = email.includes("-");

    if (contieneGuion) {
        const partes = email.split("-");
        correoSinGuion = partes[0];
        codigoReferido = partes[1] && /^\d+$/.test(partes[1]) ? partes[1] : "00";
    }
    if (
        verificationCodes[correoSinGuion] &&
        verificationCodes[correoSinGuion] === code
    ) {
        delete verificationCodes[correoSinGuion];
        console.log("Código verificado correctamente");
        res.json({
            success: true,
            message: "Código verificado correctamente",
            zona: codigoReferido,
        });
    } else {
        res.status(400).json({ success: false, message: "Código inválido" });
        console.log("Código inválido");
    }
});

 
 
 
  

    // ---------------- DOMINIOS PERMITIDOS ----------------
    const DOMINIOS_PERMITIDOS = [
        'gmail.com',
        'hotmail.com',
        'outlook.com',
        'yahoo.com',
        'icloud.com'
    ];

    // ---------------- FUNCIÓN DE DOMINIO ----------------
    function esDominioPermitido(email) {
        if (!email || !email.includes('@')) return false;
        const dominio = email.split('@')[1].toLowerCase();
        return DOMINIOS_PERMITIDOS.includes(dominio);
    }

     


/*  ----------------------------------------------------------------
                                        INICIO DEL SERVIDOR
  ----------------------------------------------------------------*/
const PORT = process.env.PORT || 3002;

http.listen(PORT, () => {
    console.log(`\n${colors.green("Servidor Node.js corriendo en el puerto:")} ${PORT}`);
    console.log(`Servidor Iniciado a las: ${colors.blue(moment().format("HH:mm:ss"))} en el puerto ${PORT}\n`);

});

 

/*--------------------------------------------------------------------------------
                                 RUTAS PASAYA
---------------------------------------------------------------------------------*/
// Middleware de seguridad en index.js
const verificarTokenPasaya = (req, res, next) => {
    const authHeader = req.headers['authorization']; // Busca el token en el Header
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ success: false, message: 'No hay token' });

    jwt.verify(token, secretKey, (err, decoded) => {
        if (err) return res.status(403).json({ success: false, message: 'Token inválido' });

        // AQUÍ ESTÁ EL SECRETO: 
        // Guardamos los datos del usuario (ID, Rol, ID Urbanización) en req.user
        req.user = decoded;
        next(); // Permite pasar a la ruta
    });
};

app.post('/pasaya-registro', async (req, res) => {
    try {
        console.log(">>> [LOG] Intento de registro con datos:", req.body);

        const { nombre_completo, username, email, password, rol, id_urbanizacion, bloque, apto } = req.body;

        // IMPORTANTE: El orden de los parámetros debe ser igual al de la función exportada
        const result = await registrar_Usuario_Pasaya(
            nombre_completo, 
            username, 
            email, 
            password, 
            id_urbanizacion || 1, // id_urbanizacion va primero
            bloque, 
            apto, 
            rol || 'residente'    // rol va al final
        );

        if (!result) {
            return res.status(409).json({ 
                success: false, 
                message: 'El usuario, número de celular o email ya está registrado.' 
            });
        }

        res.status(201).json({ success: true, user: result });
        
    } catch (error) {
        console.error(">>> [ERROR] Registro Pasaya:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
});

// 2. DASHBOARD
app.get(['/usuarios', '/api/usuarios'], verificarTokenPasaya, async (req, res) => {
    try {
        const idUrb = req.query.id_urb || (req.user && req.user.id_urbanizacion);
        const data = await obtener_Usuarios(idUrb);
        res.status(200).json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});


app.post(['/auth/pasaya-login', '/pasaya-login', '/pasaya-login-auth', '/api/pasaya-login-auth', '/pasaya/api/pasaya-login-auth'], async (req, res) => {
    console.log(">>> [LOG] Intento de login para:", req.body.username);
    const { username, password } = req.body;

    try {
        const user = await login_Usuario_Pasaya(username, password);

        if (!user) {
            console.log(">>> [LOG] Login fallido: Usuario o clave incorrectos.");
            return res.status(401).json({ success: false, message: 'Credenciales inválidas.' });
        }

        // Generar el Token
        const token = jwt.sign(
            { id: user.id_usuario, rol: user.rol, id_urbanizacion: user.id_urbanizacion },
            secretKey,
            { expiresIn: '1d' }
        );

        // CORRECCIÓN: Usar user.nombre_urb (rescatado por el controlador)
        console.log(">>> [LOG] Login exitoso para:", user.nombre_urb);

        res.status(200).json({
            success: true,
            token,
            user: {
                id_usuario: user.id_usuario,
                username: user.username,
                nombre: user.nombre_completo,
                id_urbanizacion: user.id_urbanizacion,
                rol: user.rol || 'admin',
                nombre_urb: user.nombre_urb,       // Corregido: referencia al objeto user
                direccion_urb: user.direccion_urb, // Añadido: vital para el Dashboard
                bloque: user.bloque,
                apto: user.apto
            }
        });
    } catch (error) {
        console.error(">>> [LOG] Error en login:", error);
        res.status(500).json({ success: false, message: 'Error interno del servidor.' });
    }
});

// 2. DASHBOARD
app.get(['/inquilinos', '/api/inquilinos'], verificarTokenPasaya, async (req, res) => {
    try {

        const idUrb = req.query.id_urb || (req.user && req.user.id_urbanizacion);
    const usuarioLog = (req.user && req.user.username) || "Desconocido";

    console.log(`>>> [LOG] Usuario ${usuarioLog} solicitó lista para Urb ID: ${idUrb}`);



        const data = await obtener_Inquilinos(idUrb);
        res.status(200).json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get(['/historial-reciente', '/api/historial-reciente'], verificarTokenPasaya, async (req, res) => {
    try {
        const historial = await obtener_Historial_Reciente(req.user.id_urbanizacion);
        const ocupados = await obtener_Conteo_Aforo(req.user.id_urbanizacion);
        res.status(200).json({ success: true, data: historial, aforo: { ocupados, total: 50 } });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});



// 3. TICKETS
app.post(['/tickets-registro', '/Tickets', '/api/tickets-registro'], async (req, res) => {
    try {
        const idTicket = req.body.id_inquilino || req.body.id_ticket || req.body.id;
        if (idTicket && idTicket !== 'undefined' && idTicket !== 'null') {
            const result = await completar_Registro_Visitante(idTicket, req.body);
            if (result) return res.status(200).json({ success: true, ...result });
        }
        const resultNew = await crear_Ticket_Pasaya(req.body);
        res.status(201).json({ success: true, ...resultNew });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});


app.post(['/crear-ticket', '/api/crear-ticket'], async (req, res) => {
    try {
        console.log(">>> [TICKET] Datos recibidos:", req.body);

        // 1. Corregimos el nombre de la columna en el JOIN (id_urbanizacion)
        const [usuarios] = await pool.query(`
            SELECT u.id_usuario, u.id_urbanizacion, u.bloque, u.apto, urb.nombre_urb
            FROM psya_usuarios u
            JOIN psya_urbanizaciones urb ON u.id_urbanizacion = urb.id_urbanizacion
            WHERE u.estado = 1 
            AND u.id_usuario = ? LIMIT 1
        `, [req.body.id_usuario_creador || req.body.id_usuario || 0]); // Filtramos por el usuario real si viene en el body

        const userFound = usuarios.length > 0;
        const u = usuarios[0];

        let destinoManual = req.body.destino_casa_apto || req.body.destino || '';

        // 2. Reparación de destino optimizada
        if ((!destinoManual || destinoManual === 'N/A' || destinoManual.startsWith('-')) && userFound) {
            const nombreU = (u.nombre_urb && u.nombre_urb !== 'N/A') ? u.nombre_urb : 'Unidad Residencial';
            destinoManual = `${nombreU} - Bloque ${u.bloque || '?'} - Apto ${u.apto || '?'}`;
        }

        // 3. Objeto de datos con el nuevo campo id_urbanizacion
        const data = {
            id_usuario_creador: req.body.id_usuario_creador || req.body.id_usuario || (userFound ? u.id_usuario : null),
            // Prioridad: 1. Body, 2. DB del usuario, 3. Default Vivenza (1)
            id_urbanizacion: req.body.id_urbanizacion || (userFound ? u.id_urbanizacion : 1),
            visitante_nombre: req.body.visitante_nombre || req.body.nombre || 'Visitante',
            visitante_cedula: req.body.visitante_cedula || req.body.cedula || '0',
            visitante_celular: req.body.visitante_celular || req.body.celular || '0',
            destino_casa_apto: destinoManual,
            anfitrion_nombre: req.body.anfitrion_nombre || req.body.anfitrion || (userFound ? u.nombre_completo : 'Residente'),
            fecha_expiracion: req.body.fecha_expiracion || req.body.expiracion || new Date(Date.now() + 86400000).toISOString().slice(0, 19).replace('T', ' '),
            foto_visitante: req.body.foto_visitante || null,
            num_personas: req.body.num_personas || 1,
            placa_vehiculo: req.body.placa_vehiculo || req.body.visitante_placa || req.body.placa || '',
            tipo_visitante: req.body.tipo_visitante || req.body.tipo || 'INVITADO',
            es_mensajeria: [1, true, '1'].includes(req.body.es_mensajeria) ? 1 : 0
        };

        // 4. Inserción en DB (Asegúrate que la función crear_Ticket_Pasaya reciba este objeto)
        const resultNew = await crear_Ticket_Pasaya(data);
        res.status(201).json({ success: true, ...resultNew });

    } catch (error) {
        console.error("Error en crear ticket:", error);
        res.status(500).json({ success: false, message: 'Error: ' + error.message });
    }
});




app.get(['/ticket-status/:id', '/api/ticket-status/:id'], async (req, res) => {
    try {
        const ticket = await obtener_Estado_Ticket(req.params.id);
        res.status(200).json({ success: !!ticket, data: ticket });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Error' });
    }
});

// 4. VIGILANTE
app.get(['/consultar-ticket/:termino', '/api/consultar-ticket/:termino'], verificarTokenPasaya, async (req, res) => {
    try {
        const ticket = await consultar_Ticket_Vigilante(req.params.termino, req.user.id_urbanizacion);
        if (!ticket) return res.status(404).json({ success: false, message: 'No encontrado' });
        res.status(200).json({ success: true, data: ticket });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Error' });
    }
});



app.post(['/registrar-salida', '/api/registrar-salida'], verificarTokenPasaya, async (req, res) => {
    try {
        const success = await registrar_Salida_Ticket(req.body.id_ticket);
        res.status(200).json({ success });
    } catch (error) {
        res.status(500).json({ success: false });
    }
});

// 5. FAVORITOS
app.get(['/favoritos/:id_usuario', '/api/favoritos/:id_usuario'], verificarTokenPasaya, async (req, res) => {
    try {
        const data = await obtener_Favoritos(req.params.id_usuario);
        res.status(200).json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false });
    }
});

app.post(['/favoritos', '/api/favoritos'], verificarTokenPasaya, async (req, res) => {
    try {
        console.log(">>> [FAVORITOS] Datos recibidos para guardar:", req.body); 
        const id = await guardar_Favorito(req.body);
        res.status(201).json({ success: true, id_favorito: id });
    } catch (error) {
        res.status(500).json({ success: false });
    }
});

app.put(['/favoritos/:id', '/api/favoritos/:id'], verificarTokenPasaya, async (req, res) => {
    try {
        const success = await actualizar_Favorito(req.params.id, req.body);
        res.status(200).json({ success });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.delete(['/favoritos/:id', '/api/favoritos/:id'], verificarTokenPasaya, async (req, res) => {
    try {
        const success = await eliminar_Favorito(req.params.id);
        res.status(200).json({ success });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// 6. VISTAS
app.get('/registro-visitante', (req, res) => {
    res.sendFile(path.join(__dirname, 'public/admin/registro-visitante.html'));
});


app.post(['/api/pasaya-registro-publico', '/pasaya-registro-publico', '/lotoexpress/api/pasaya-registro-publico'], async (req, res) => {
    try {
        // Log de depuración para Dokasoft
        console.log(">>> [REGISTRO] Datos recibidos:", req.body);

        const { nombre_completo, username, password, id_urbanizacion, bloque, apto } = req.body;

        // 1. Validar que los campos obligatorios lleguen correctamente
        if (!nombre_completo || !username || !password) {
            return res.status(400).json({
                success: false,
                message: 'Faltan datos obligatorios (Nombre, Celular o Contraseña).'
            });
        }

        // 2. Ejecutar el registro
        // La función registrar_Usuario_Pasaya debe internamente verificar si el 'username' ya existe.
        const result = await registrar_Usuario_Pasaya(
            nombre_completo,
            username,
            password,
            id_urbanizacion || 1, // Por defecto Vivenza
            bloque,
            apto
        );

        // 3. Manejar el resultado del registro
        if (!result) {
            // Si result es null/false, asumimos que es por duplicidad de celular o error de DB
            return res.status(409).json({
                success: false,
                message: 'Este número de celular ya se encuentra registrado. Intenta iniciar sesión.'
            });
        }

        // 4. Respuesta exitosa
        res.status(201).json({
            success: true,
            message: '¡Registro exitoso! Ya puedes ingresar a la App.'
        });

    } catch (error) {
        console.error("Error en registro público:", error);
        res.status(500).json({
            success: false,
            message: 'Error interno en el servidor de PasaYa.'
        });
    }
});

app.get('/registro-domicilio.html', (req, res) => {
    // Usamos la variable publicPath que ya definiste
    const archivo = path.join(publicPath, 'registro-domicilio.html');

    res.sendFile(archivo, (err) => {
        if (err) {
            console.error("No se encontró el archivo en:", archivo);
            res.status(404).send("Error: El formulario de registro no existe en el servidor.");
        }
    });
});


app.get(['/test-ticket/:id', '/api/test-ticket/:id'], async (req, res) => {
    try {
        const idTicket = req.params.id;
        console.log("-> Consultando ticket para ID:", idTicket);

        const ticket = await obtener_Ticket_Por_Id(idTicket);

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: "Ticket no encontrado"
            });
        }

        // Normalizamos para evitar errores de minúsculas/mayúsculas en el ENUM
        const tipoVis = (ticket.tipo_visitante || '').toUpperCase();
        let nombreArchivo = 'registro-visitante.html';

        // Lógica de ruteo para PasaYa
        if (tipoVis === 'PLATAFORMA' || ticket.visitante_nombre === 'Uber') {
            nombreArchivo = 'registro-plataforma.html';
        } else if (tipoVis === 'DOMICILIO') {
            nombreArchivo = 'registro-domicilio.html';
        }

        res.json({
            success: true,
            debug_info: {
                id: idTicket,
                has_foto: !!ticket.foto_visitante,
                has_placa: !!ticket.placa_vehiculo,
                direccion_urbanizacion: ticket.direccion_urb || 'Dirección no disponible',
                nombre_unidad: ticket.nombre_urb || 'Unidad no identificada',
                coordenadas: {
                    lat: ticket.lat || 0,
                    lon: ticket.lon || 0
                },
                // Generamos la URL dinámicamente
                url_generada: `https://dokasoft.com/lotoexpress/admin/${nombreArchivo}?id_ticket=${idTicket}`,
                archivo_destino: nombreArchivo
            },
            full_data: ticket
        });

    } catch (e) {
        console.error("Error en test-ticket:", e);
        res.status(500).json({
            success: false,
            message: "Error al recuperar el ticket",
            error: e.message
        });
    }
});



// Endpoint para obtener el aforo actual de la copropiedad
app.get(['/aforo', '/api/aforo'], async (req, res) => {
    try {
        // Consultamos la vista que centraliza los conteos de psya_tickets
        // y los límites de psya_configuracion_copropiedad
        const query = 'SELECT * FROM vista_aforo_actual LIMIT 1';

        const [rows] = await pool.query(query);

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No se encontró configuración de aforo."
            });
        }

        // Enviamos la data limpia para que Flutter la procese
        res.json({
            success: true,
            data: {
                nombre_unidad: rows[0].nombre_unidad,
                cupo_max_carros: rows[0].cupo_max_carros,
                cupo_max_motos: rows[0].cupo_max_motos,
                carros_adentro: rows[0].carros_adentro,
                motos_adentro: rows[0].motos_adentro
            }
        });

    } catch (error) {
        console.error('Error al obtener aforo:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor al calcular el aforo'
        });
    }
});

app.post(['/actualizar-estado-ticket', '/api/actualizar-estado-ticket'], async (req, res) => {
    const { id_ticket, estado, es_mensajeria } = req.body;

    // 1. Mapeo de estados (Igual que antes)
    let estadoDB = 'EN_PROCESO';
    if (estado === 'dentro') estadoDB = 'VALIDADO';
    if (estado === 'DENEGADO') estadoDB = 'DENEGADO';

    try {
        // 2. LLAMAMOS A TU FUNCIÓN EXPORTADA (La que tiene el log y la fecha_ingreso)
        const éxito = await actualizar_Estado_Ticket(id_ticket, estadoDB, es_mensajeria || 0);

        if (éxito) {
            res.json({ success: true, message: `Ticket actualizado a ${estadoDB} y aforo registrado.` });
        } else {
            res.status(404).json({ success: false, message: "No se encontró el ticket para actualizar." });
        }
    } catch (error) {
        console.error("Error en el endpoint de actualizar-estado:", error.message);
        res.status(500).json({ success: false, message: error.message });
    }
});

// pasaya recuperar contraseña
app.post("/send-code-reset", async (req, res) => {
    const { email } = req.body;
    console.log(`[RECUPERAR] Solicitud para: ${email}`);

    let correoSinGuion = email;
    let codigoReferido = "00";
    const contieneGuion = email.includes("-");

    if (contieneGuion) {
        const partes = email.split("-");
        correoSinGuion = partes[0].trim();
        codigoReferido = partes[1] && /^\d+$/.test(partes[1]) ? partes[1] : "00";
    }

    try {
        const userExists = await checkIfUserExistsInPasaya(correoSinGuion);

        // --- CAMBIO CLAVE: Invertimos la lógica ---
        if (!userExists) {
            console.warn(`[RECUPERAR] Intento fallido: El correo ${correoSinGuion} no existe.`);
            return res.status(404).json({
                success: false,
                message: "No existe una cuenta registrada con este correo."
            });
        }
    } catch (error) {
        console.error("Error al verificar usuario:", error.message);
        return res.status(500).json({ success: false, message: "Error en el servidor." });
    }

    // --- REUTILIZAMOS TU GENERACIÓN DE CÓDIGOS ---
    let verificationCodeEmail;
    if (contieneGuion) {
        verificationCodeEmail = `${Math.floor(100 + Math.random() * 900)}-${codigoReferido}`;
        verificationCodes[correoSinGuion] = verificationCodeEmail;
    } else {
        // Si ya hay un código pendiente, lo reutilizamos como en tu código original
        if (correoSinGuion in verificationCodes && verificationCodes[correoSinGuion].includes("-")) {
            verificationCodeEmail = verificationCodes[correoSinGuion];
        } else {
            verificationCodeEmail = Math.floor(100000 + Math.random() * 900000).toString();
            verificationCodes[correoSinGuion] = verificationCodeEmail;
        }
    }

    const mailOptions = {
        from: "dokasoft.com@gmail.com",
        to: correoSinGuion,
        subject: "Recuperar Contraseña - PasaYa",
        text: `Tu código para restablecer la contraseña es: ${verificationCodeEmail}`,
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`[RECUPERAR] Código ${verificationCodeEmail} enviado a ${correoSinGuion}`);
        res.json({ success: true, message: "Código de recuperación enviado." });
    } catch (error) {
        console.error("Error al enviar email", error);
        res.status(500).json({ success: false, message: "Error al enviar el código." });
    }
});

app.post('/completar-reset-pasaya', async (req, res) => {
    const { email, resetCode, newPassword } = req.body;
    
    console.table( req.body);
    console.log(`[PASAYA] Intento de cambio de clave para: ${email}`);

    try {
        // 1. Verificamos los datos de entrada
        if (!email || !resetCode || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Faltan datos requeridos."
            });
        }

        // 2. Verificamos que el código sea correcto en el objeto de memoria
        if (verificationCodes[email] && verificationCodes[email] === resetCode) {
            
            // 3. Llamamos a la función externa que usa el pool de conexión
            const success = await actualizarPasswordPasaya(email, newPassword);

            if (success) {
                // 4. Limpiar el código para que no se use de nuevo
                delete verificationCodes[email]; 
                
                res.json({ 
                    success: true, 
                    message: "Contraseña de PasaYa actualizada con éxito." 
                });
            } else {
                // Si la función retorna false, es porque no encontró el username en psya_usuarios
                res.status(404).json({ 
                    success: false, 
                    message: "Usuario no encontrado en la tabla de PasaYa." 
                });
            }
        } else {
            res.status(400).json({ 
                success: false, 
                message: "Código de verificación inválido o expirado." 
            });
        }
    } catch (error) {
        console.error('Error en el proceso de PasaYa:', error.message);
        res.status(500).json({ 
            success: false, 
            message: "Error interno en el servidor." 
        });
    }
});

// --- RUTA DE ÉXITO DE REGISTRO ---
app.get('/registro-exitoso', (req, res) => {
    // Obtenemos los datos de la URL o sesión
    const { b, a } = req.query; // Ejemplo: /registro-exitoso?b=5&a=1105

    // Si faltan datos, redirigimos por seguridad
    if (!b || !a) {
        return res.redirect('/'); 
    }

    // 3. Renderizar la plantilla pasando los datos reales
    res.render('success_page', { 
        bloque: b, 
        apto: a 
    });
});

app.get('/download/pasaya-apk', (req, res) => {
    // Si este script está dentro de 'src', debemos subir un nivel (..) 
    // para llegar a 'public_pasaya'.
    // Si el script está en la raíz, quita el '..'
    console.log("Ruta actual del script:", __dirname); // Verifica esto en tu consola para asegurarte de la Ruta
    const apkPath = path.join(__dirname, '..', 'public_pasaya', 'app-release.apk');

    console.log("Intentando descargar desde:", apkPath); // Verifica esto en tu consola

    res.download(apkPath, 'PasaYa.apk', (err) => {
        if (err) {
            console.error("Error al descargar el archivo:", err);
            if (!res.headersSent) {
                res.status(404).send("El archivo no se encuentra en el servidor.");
            }
        }
    });
});


// Ruta para mostrar la página de éxito después del registro
app.get('/finalizado', (req, res) => {
    // Obtenemos bloque y apto de la URL (ej: /finalizado?b=5&a=402)
    const { b, a } = req.query;

    console.log("Datos recibidos en /finalizado:", { b, a });

    if (!b || !a) {
        return res.redirect('/lotoexpress/admin/pasaya_admin.html');
    }

    // Renderizamos el archivo exito.ejs pasándole las variables
    res.render('exito', { 
        bloque: b, 
        apto: a 
    });
});