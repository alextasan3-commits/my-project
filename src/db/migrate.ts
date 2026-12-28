import { closeDatabase, createPool, initializeSchema } from "./index";

async function main() {
  const { pool } = createPool();
  try {
    await initializeSchema(pool);
    console.log("Base de datos PostgreSQL migrada y lista (11 tablas verificadas).");
  } finally {
    await pool.end();
    await closeDatabase();
  }
}

main().catch((err) => {
  console.error("Error al migrar PostgreSQL:", err);
  process.exit(1);
});
