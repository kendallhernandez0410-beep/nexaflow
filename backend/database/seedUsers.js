/**
 * Script seguro para aprovisionar o rotar cuentas en MySQL sin quemar usuarios ni contraseñas en el repo.
 *
 * Variables de entorno admitidas:
 * - SEED_DEFAULT_PASSWORD (obligatoria, mínimo 8 caracteres): clave a hashear con bcrypt.
 * - Opcionales para crear/actualizar cuentas específicas:
 *   * SEED_ADMIN_EMAIL / SEED_ADMIN_NAME (rol admin, id_empresa = NULL por defecto o SEED_ADMIN_COMPANY_ID)
 *   * SEED_RECRUITER_EMAIL / SEED_RECRUITER_NAME (rol reclutador, id_empresa = 1 o SEED_RECRUITER_COMPANY_ID)
 *   * SEED_CANDIDATE_EMAIL / SEED_CANDIDATE_NAME (rol candidato)
 * - Si no se pasan correos, rota el hash bcrypt de las cuentas existentes (id_usuario BETWEEN 1 AND 12).
 */
const bcrypt = require('bcrypt');
const db = require('../src/config/db');
const env = require('../src/config/env');

async function upsertUser({ email, name, roleId, companyId, hash }) {
  await db.query(
    `INSERT INTO usuarios (id_rol, id_empresa, nombre, correo, hash_clave, estado)
     VALUES (?, ?, ?, ?, ?, 'activo')
     ON DUPLICATE KEY UPDATE
       id_rol = VALUES(id_rol),
       id_empresa = VALUES(id_empresa),
       nombre = VALUES(nombre),
       hash_clave = VALUES(hash_clave),
       estado = 'activo'`,
    [roleId, companyId, name, email.trim().toLowerCase(), hash]
  );
}

async function main() {
  const seedPassword = process.env.SEED_DEFAULT_PASSWORD;
  if (!seedPassword || seedPassword.length < 8) {
    console.error(
      '[Error] Debes definir la variable de entorno SEED_DEFAULT_PASSWORD (mínimo 8 caracteres) antes de ejecutar este script.'
    );
    process.exit(1);
  }

  const hash = await bcrypt.hash(seedPassword, env.auth.bcryptSaltRounds);

  const envAccounts = [
    process.env.SEED_CANDIDATE_EMAIL
      ? {
          email: process.env.SEED_CANDIDATE_EMAIL,
          name: process.env.SEED_CANDIDATE_NAME || 'Candidato',
          roleId: 1,
          companyId: null,
        }
      : null,
    process.env.SEED_RECRUITER_EMAIL
      ? {
          email: process.env.SEED_RECRUITER_EMAIL,
          name: process.env.SEED_RECRUITER_NAME || 'Reclutador',
          roleId: 2,
          companyId: Number(process.env.SEED_RECRUITER_COMPANY_ID || 1),
        }
      : null,
    process.env.SEED_ADMIN_EMAIL
      ? {
          email: process.env.SEED_ADMIN_EMAIL,
          name: process.env.SEED_ADMIN_NAME || 'Administrador',
          roleId: 3,
          companyId: process.env.SEED_ADMIN_COMPANY_ID
            ? Number(process.env.SEED_ADMIN_COMPANY_ID)
            : null,
        }
      : null,
  ].filter(Boolean);

  if (envAccounts.length > 0) {
    for (const acc of envAccounts) {
      await upsertUser({ ...acc, hash });
    }
    console.log(`[Seed] ${envAccounts.length} cuenta(s) aprovisionadas/actualizadas con hash bcrypt.`);
  } else {
    await db.query('UPDATE usuarios SET hash_clave = ? WHERE id_usuario BETWEEN 1 AND 12', [hash]);
    console.log('[Seed] Contraseñas de las cuentas de desarrollo actualizadas con hash bcrypt.');
  }

  process.exit(0);
}

main().catch((err) => {
  console.error('[Seed] Error actualizando contraseñas:', err.message);
  process.exit(1);
});
