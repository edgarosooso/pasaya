import express from "express";
import cors from "cors";

const app = express();

// 1. CONFIGURACIÓN DE LÍMITES (Evita que reboten las fotos de PasaYa)
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// 2. CONFIGURACIÓN DE CORS INTELIGENTE
const corsOptions = {
    // Si necesitas usar credenciales, mapeamos dinámicamente el origen de la petición
    origin: function (origin, callback) {
        // Permitimos peticiones sin origen (como apps móviles en Flutter o Postman) o cualquier origen en desarrollo
        callback(null, true);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With'],
    credentials: true, // Crucial para mantener sesiones seguras si se requiere
};

app.use(cors(corsOptions));

// 3. ARCHIVOS ESTÁTICOS (Comprobantes y Fotos)
const RUTA_FOTOS_ABSOLUTA = 'C:\\inetpub\\wwwroot\\dokasoft\\lotoexpress\\comprobantes'; 
app.use('/comprobantes', express.static(RUTA_FOTOS_ABSOLUTA));

// 4. PRE-FLIGHT OPTIONS FIX (Para responder rápido a las peticiones pre-flight del navegador)
app.options(/(.*)/, cors(corsOptions));

// 5. ENRUTADOR PRINCIPAL
// Aquí importas y conectas tus controladores de pasayaController
// import pasayaRouter from './routes/pasayaRoutes.js';
// app.use('/api', pasayaRouter);

export default app;