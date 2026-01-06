# Prestamistas Backend (MVP)

NestJS + PostgreSQL backend for controlled lending operations. MVP scope:
- Roles: admin, lender.
- Entities: users, clients, loans, payments, daily closures, audit logs, storage (S3-compatible).
- Auth: JWT with role guards.
- Audit: append-only; payments and closures immutable.

## Environment files
- Backend (Nest): copy `.env.example` to `.env` for dev and `.env.production` for prod. Set PostgreSQL, JWT secrets, `CORS_ORIGINS`, `LOG_LEVEL`, and throttling limits (`THROTTLE_*`, `LOGIN_THROTTLE_*`, `PAYMENTS_THROTTLE_*`).
- Web (Vite): set `frontend/web/.env.production` with `VITE_API_BASE=https://api.prestamos.com/api` (adjust hostname per deploy).
- Mobile (Expo): set `frontend/mobile/.env.production` with `EXPO_PUBLIC_API_BASE=https://api.prestamos.com/api` so the app uses the prod backend.

### L-1.2 staging/prod launch (no secrets)
- **Prepare env:** Fill the placeholders in [.env.staging](.env.staging) and export them to the shell (PowerShell example):
	```powershell
	$env:DB_URL="postgresql://USER:PASS@HOST:PORT/DBNAME"
	$env:JWT_ACCESS_SECRET="<strong-secret>"
	$env:JWT_REFRESH_SECRET="<strong-secret>"
	$env:STORAGE_S3_BUCKET="optional-bucket"
	$env:STORAGE_S3_REGION="optional-region"
	$env:RATE_LIMIT_LOGIN="10"
	$env:RATE_LIMIT_PAYMENTS="20"
	$env:CORS_ORIGINS="https://admin.example.com,https://app.example.com"
	$env:LOG_LEVEL="info"
	$env:NODE_ENV="production"
	```
- **Run migrations + start backend (prod):** With env vars loaded, execute the fail-fast helper [scripts/start-prod.ps1](scripts/start-prod.ps1). It checks required envs (DB_URL, JWT secrets), runs `npm run migration:run`, builds, and starts `node dist/main.js` with `NODE_ENV=production`.
- **Schema spot-check:** Use the read-only SQL in [scripts/verify-risk-snapshots.sql](scripts/verify-risk-snapshots.sql) to confirm `client_risk_snapshots`, indexes `IDX_risk_client` and `IDX_risk_calculatedAt`, and the FK to `clients(id)` are present.
- **Endpoint validation:** Set `API_BASE` (defaults to `http://localhost:3000/api`), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `LENDER_EMAIL`, and `LENDER_PASSWORD` in your shell, then run [scripts/verify-prod.ps1](scripts/verify-prod.ps1). It calls `/health/db`, logs in as admin for `/dashboard/overview`, logs in as lender for `/dashboard/lender/overview`, and fails on any non-200.

## Setup
1. Backend deps: `npm install` in repo root.
2. Database: ensure PostgreSQL is running with the DB from `.env`, then run migrations: `npm run migration:run`.
3. Backend dev: `npm run start:dev` (watches). Prod: `NODE_ENV=production npm run start` with `.env.production` present.
4. Web app: `cd frontend/web && npm install`; dev `npm run dev`; prod build `npm run build && npm run preview` or serve `dist` via your CDN/server pointing to `index.html`.
5. Mobile app (Expo): `cd frontend/mobile && npm install`; dev `npx expo start`; prod builds through EAS (`eas build -p android/ios`) using `.env.production`.

### Auth quickstart
- Admin root is seeded by migration: email `admin@tuempresa.com`, password `Admin@2025!Seguro`. It cannot be deleted or recreated via API.
- Login: POST `/auth/login` with normalized email and password; on 5 failed attempts the account locks for 15 minutes.
- Token rotation: use `/auth/refresh` with the rotating refresh token; all errors return `Credenciales invalidas` for anti-enumeration.
- Lender provisioning: POST `/admin/lenders` (role Admin) with `email` to issue an activation token.
- Account activation: POST `/auth/activate-account` with activation token and new password (bcrypt 12+). Activation revokes prior refresh tokens and clears `mustChangePassword`.

### Navegador y bloqueadores
- Extensiones tipo AdBlock/uBlock pueden bloquear `/api/auth/login` en `http://localhost:3000`; desactívalas para `localhost` al probar el login del administrador.

## Manual test flow (Paso 3)
High-level manual checks without internal details:
- Crear cliente con GPS (lat/lon) y evidencia requerida.
- Crear préstamo activo para ese cliente (monto, tasas, cuotas) y confirmar status `active`.
- Pago exitoso: POST /payments con `amount > 0`, GPS dentro de ~300m y `x-device-id`; esperar status `paid` y registro en auditoría.
- Intento fallido por GPS: mismo payload con coordenadas lejanas; esperar 400 “GPS too far from client location”.
- Pago missed: `amount = 0` con `reason` y metadatos de video completos; esperar status `missed` y auditoría.

## Notes
- All business logic and validations live in backend.
- Mobile app is Expo/React Native for capture/UX; no business logic.
- Strict uniqueness and validations enforced via DB + services.
# prestamista
# prestamista
