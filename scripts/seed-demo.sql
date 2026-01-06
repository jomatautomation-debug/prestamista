-- Demo seed: admin + cobrador + cliente + préstamo + pago
-- Requires pgcrypto extension for crypt()/gen_salt('bf').
-- Idempotent inserts using ON CONFLICT DO NOTHING.

INSERT INTO users (id, email, password_hash, role, is_active, "mustChangePassword", "createdAt", "updatedAt", failed_login_attempts, locked_until)
VALUES (gen_random_uuid(), 'admin@prestamossecure.com', crypt('R9$kA7!qZ@F3mT#Lw8XvP2', gen_salt('bf')), 'admin', true, false, now(), now(), 0, NULL)
ON CONFLICT (email) DO UPDATE
SET password_hash = EXCLUDED.password_hash,
    role = 'admin',
    is_active = true,
    failed_login_attempts = 0,
    locked_until = NULL,
    "mustChangePassword" = false,
    "updatedAt" = now();

INSERT INTO users (id, email, password_hash, role, is_active, "mustChangePassword", "createdAt", "updatedAt", failed_login_attempts, locked_until)
VALUES (gen_random_uuid(), 'cobrador1@prestamossecure.com', crypt('CobR@dor#2025!Seguro', gen_salt('bf')), 'lender', true, false, now(), now(), 0, NULL)
ON CONFLICT (email) DO UPDATE
SET password_hash = EXCLUDED.password_hash,
    role = 'lender',
    is_active = true,
    failed_login_attempts = 0,
    locked_until = NULL,
    "mustChangePassword" = false,
    "updatedAt" = now();

-- 3) Cliente vinculado al cobrador
WITH lender AS (
  SELECT id FROM users WHERE email = 'cobrador1@prestamossecure.com' LIMIT 1
)
INSERT INTO clients (id, name, email, phone, "assignedLenderId", "createdAt", "updatedAt")
SELECT gen_random_uuid(), 'Cliente Demo', 'cliente.demo@example.com', '555-0000', lender.id, now(), now()
FROM lender
ON CONFLICT DO NOTHING;

-- 4) Préstamo activo
WITH cl AS (SELECT id FROM clients LIMIT 1),
     lender AS (SELECT id FROM users WHERE email = 'cobrador1@prestamossecure.com' LIMIT 1)
INSERT INTO loans (id, "clientId", "lenderId", amount, rate, installments, status, "createdAt", "updatedAt")
SELECT gen_random_uuid(), cl.id, lender.id, 100000, 0.1, 10, 'active', now(), now()
FROM cl, lender
ON CONFLICT DO NOTHING;

-- 5) Pago exitoso
WITH loan AS (SELECT id FROM loans LIMIT 1),
     lender AS (SELECT id FROM users WHERE email = 'cobrador1@prestamossecure.com' LIMIT 1)
INSERT INTO payments (id, "loanId", "lenderId", amount, status, "createdAt", "updatedAt")
SELECT gen_random_uuid(), loan.id, lender.id, 5000, 'paid', now(), now()
FROM loan, lender
ON CONFLICT DO NOTHING;

-- Output helpers (optional): list created/updated rows
SELECT 'admin' AS user_type, id, email, role FROM users WHERE email = 'admin@prestamossecure.com';
SELECT 'lender' AS user_type, id, email, role FROM users WHERE email = 'cobrador1@prestamossecure.com';
SELECT id AS client_id, name, email FROM clients WHERE email = 'cliente.demo@example.com';
SELECT id AS loan_id, "clientId", status, amount FROM loans ORDER BY "createdAt" DESC LIMIT 3;
SELECT id AS payment_id, "loanId", amount, status FROM payments ORDER BY "createdAt" DESC LIMIT 3;
