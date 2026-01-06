/* Seed admin + lender + client + loan + payment using pg (no psql required) */
const { Client } = require('pg');
const bcrypt = require('bcrypt');

const run = async () => {
  const url = process.env.DB_URL;
  if (!url) {
    console.error('DB_URL is required');
    process.exit(1);
  }
  const c = new Client({ connectionString: url });
  await c.connect();

  const adminPass = await bcrypt.hash('R9$kA7!qZ@F3mT#Lw8XvP2', 10);
  const lendPass = await bcrypt.hash('Cobrador@Demo2025!', 10);

  await c.query(
    `INSERT INTO users (id,email,password_hash,role,is_active,"mustChangePassword","createdAt","updatedAt",failed_login_attempts,locked_until)
     VALUES (gen_random_uuid(),'admin@prestamossecure.com',$1,'admin',true,false,now(),now(),0,NULL)
     ON CONFLICT (email) DO UPDATE
     SET password_hash=EXCLUDED.password_hash,
         role='admin',
         is_active=true,
         failed_login_attempts=0,
         locked_until=NULL,
         "mustChangePassword"=false,
         "updatedAt"=now();`,
    [adminPass],
  );

  await c.query(
    `INSERT INTO users (id,email,password_hash,role,is_active,"mustChangePassword","createdAt","updatedAt",failed_login_attempts,locked_until)
     VALUES (gen_random_uuid(),'cobrador1@prestamossecure.com',$1,'lender',true,false,now(),now(),0,NULL)
     ON CONFLICT (email) DO UPDATE
     SET password_hash=EXCLUDED.password_hash,
         role='lender',
         is_active=true,
         failed_login_attempts=0,
         locked_until=NULL,
         "mustChangePassword"=false,
         "updatedAt"=now();`,
    [lendPass],
  );

  await c.query(
    `WITH lender AS (SELECT id FROM users WHERE email='cobrador1@prestamossecure.com' LIMIT 1)
     INSERT INTO clients (id,name,email,phone,"assignedLenderId","createdAt","updatedAt")
     SELECT gen_random_uuid(),'Cliente Demo','cliente.demo@example.com','555-0000',lender.id,now(),now()
     FROM lender
     ON CONFLICT DO NOTHING;`,
  );

  await c.query(
    `WITH cl AS (SELECT id FROM clients LIMIT 1),
           lender AS (SELECT id FROM users WHERE email='cobrador1@prestamossecure.com' LIMIT 1)
     INSERT INTO loans (id,"clientId","lenderId",amount,rate,installments,status,"createdAt","updatedAt")
     SELECT gen_random_uuid(), cl.id, lender.id, 100000, 0.1, 10, 'active', now(), now()
     FROM cl, lender
     ON CONFLICT DO NOTHING;`,
  );

  await c.query(
    `WITH loan AS (SELECT id FROM loans LIMIT 1),
           lender AS (SELECT id FROM users WHERE email='cobrador1@prestamossecure.com' LIMIT 1)
     INSERT INTO payments (id,"loanId","lenderId",amount,status,"createdAt","updatedAt")
     SELECT gen_random_uuid(), loan.id, lender.id, 5000, 'paid', now(), now()
     FROM loan, lender
     ON CONFLICT DO NOTHING;`,
  );

  await c.end();
  console.log('Seed OK: admin, cobrador, cliente, préstamo, pago');
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
