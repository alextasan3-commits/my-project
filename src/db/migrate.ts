import { initializeDatabase } from "./index";

const { dbPath } = initializeDatabase();
console.log(`Base de datos SQLite migrada y lista en: ${dbPath}`);
