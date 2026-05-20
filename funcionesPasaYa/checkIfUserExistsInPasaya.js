import { pool } from "../src/database/connection.js"; 

export async function checkIfUserExistsInPasaya(email) {
    // Usamos 'username' porque en tu tabla psya_usuarios es el campo UNIQUE
    const querySQL = "SELECT id_usuario FROM psya_usuarios WHERE email = ? LIMIT 1";
    
    console.log("Verificando existencia del usuario en PasaYa con email:", email);  
    try {
        // Cambiamos 'db.execute' por 'pool.execute' para usar tu importación
        const [rows] = await pool.execute(querySQL, [email]);
        return rows.length > 0;
    } catch (error) {
        console.error("Error al verificar usuario en PasaYa:", error.message);
        throw error;
    }
}