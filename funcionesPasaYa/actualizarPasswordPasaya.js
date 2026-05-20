import { pool } from '../src/database/connection.js';   
import bcrypt from 'bcrypt';

export async function actualizarPasswordPasaya(email, newPassword) {
    try {
        // 1. Generar el salt y crear el hash de forma segura
        const saltRounds = 10; 
        const passwordHash = await bcrypt.hash(newPassword, saltRounds);

        // 2. Definir la consulta SQL
        // Según tu tabla, usamos password_hash y filtramos por email o username
        const querySQL = "UPDATE psya_usuarios SET password_hash = ? WHERE email = ?";
        
        // 3. Ejecutar la actualización usando el pool
        const [result] = await pool.execute(querySQL, [passwordHash, email]);
        
        // Retornamos true si se encontró al usuario y se actualizó (affectedRows > 0)
        return result.affectedRows > 0;
    } catch (error) {
        console.error("Error al actualizar password en PasaYa:", error.message);
        return false;
    }
}