import { connectToMySQL } from "./database/connection.js";

const probarConexion = async () => {
  try {
    // Intentamos adquirir y liberar la conexión (como lo hace connectToMySQL)
    await connectToMySQL();
    console.log("✅ Prueba de conexión exitosa. El Pool funciona correctamente.");
  } catch (error) {
    console.error("❌ Error en la prueba de conexión:", error.message);
  }
};

probarConexion();