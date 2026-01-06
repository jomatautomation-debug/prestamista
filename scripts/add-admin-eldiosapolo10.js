const { Pool } = require('pg');

const {
  DB_URL,
  DB_HOST = 'localhost',
  DB_PORT = 5432,
  DB_USER = 'prestamos_user',
  DB_PASSWORD = process.env.DB_PASS || 'prestamos_pass',
  DB_NAME = 'prestamo_app',
} = process.env;

const pool = DB_URL
  ? new Pool({ connectionString: DB_URL })
  : new Pool({ host: DB_HOST, port: Number(DB_PORT), user: DB_USER, password: DB_PASSWORD, database: DB_NAME });

const email = 'eldiosapolo10@gmail.com';
const passwordHash = '$2b$10$klwohUTI.MRsKdnboj0xiO5kE1HYOPFZnl5928Cy4todmt9oZMyJK'; // bcrypt hash for "eldiosapolo1"

(async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO users (
        email, "fullName", phone, zone, "documentId", address, "startDate", "profilePhotoUrl",
        "vehicleType", "vehiclePlate", "vehicleColor", "vehicleNotes",
        "passwordHash", role, "deviceBinding", "isActive", "mustChangePassword", "passwordUpdatedAt",
        "lastLoginAt", "isDeletable", "failedLoginAttempts", "lockedUntil"
      ) VALUES (
        $1, $2, NULL, NULL, NULL, NULL, NULL, NULL,
        NULL, NULL, NULL, NULL,
        $3, 'admin', NULL, TRUE, FALSE, NOW(),
        NULL, FALSE, 0, NULL
      )
      ON CONFLICT (email) DO UPDATE
      SET "passwordHash" = EXCLUDED."passwordHash",
          role = 'admin',
          "isActive" = TRUE,
          "mustChangePassword" = FALSE,
          "passwordUpdatedAt" = NOW(),
          "isDeletable" = FALSE,
          "failedLoginAttempts" = 0,
          "lockedUntil" = NULL;`,
      [email, 'Admin Apolo', passwordHash],
    );
    await client.query('COMMIT');
    console.log(`Admin user ensured: ${email}`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Failed to upsert admin:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
})();
