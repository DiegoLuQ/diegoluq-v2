import { inicializarBaseDeDatos, obtenerPool } from '../src/db.js';

async function ejecutarMigracion() {
  console.log('⏳ Ejecutando migración de base de datos MySQL...');
  await inicializarBaseDeDatos();
  const pool = await obtenerPool();
  if (pool) {
    await pool.end();
  }
  console.log('✅ Proceso de migración finalizado.');
}

ejecutarMigracion();

