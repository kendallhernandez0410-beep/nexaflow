/**
 * Script seguro para asignar o rotar la contraseña de las cuentas semilla en desarrollo.
 * Lee exclusivamente process.env.SEED_DEFAULT_PASSWORD (sin ningún valor por defecto en el repo).
 */
const bcrypt = require('bcrypt');
const db = require('../src/config/db');
const env = require('../src/config/env');

async function main() {
  const seedPassword = process.env.SEED_DEFAULT_PASSWORD;
  if (!seedPassword || seedPassword.length < 8) {
    console.error(
      '[Error] Debes definir la variable de entorno SEED_DEFAULT_PASSWORD (mínimo 8 caracteres) antes de ejecutar este script.'
    );
    process.exit(1);
  }

  const hash = await bcrypt.hash(seedPassword, env.auth.bcryptSaltRounds);
  await db.query('UPDATE usuarios SET hash_clave = ? WHERE id_usuario BETWEEN 1 AND 12', [hash]);
  console.log('[Seed] Contraseñas de las cuentas de desarrollo actualizadas con hash bcrypt.');
  process.exit(0);
}

main().catch((err) => {
  console.error('[Seed] Error actualizando contraseñas:', err.message);
  process.exit(1);
});
