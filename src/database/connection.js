 import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const pool = mysql.createPool({
  // Configuración de red y credenciales desde el .env
  host: process.env.DB_HOST, 
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,

  // Parámetros de rendimiento y estabilidad
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  
  // Configuración de Keep Alive para evitar desconexiones con el servidor remoto
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000, // 10 segundos
});

export { pool };