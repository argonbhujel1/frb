# UUCC Mobile Recovery Suite

A Vercel-deployable mobile repair shop platform for ownership-verified service intake, device diagnostics, repair tracking and legitimate recovery guidance.

## Stack
- React + Vite frontend
- Python Flask API on Vercel
- PostgreSQL (Neon) via SQLAlchemy
- JWT-based shop authentication

## Local development
```bash
npm install
npm run dev
```
Run the API separately:
```bash
python -m pip install -r requirements.txt
python -m flask --app api.index run --port 5000
```

## Vercel setup
1. Import this repository into Vercel.
2. Set the project root to the repository root.
3. Build command: `npm run build`
4. Output directory: `dist`
5. Apply `migrations/001_initial.sql` to your Neon database using the Neon SQL Editor before enabling production mode.\n6. Add environment variables:
   - `DATABASE_URL`: PostgreSQL connection string (Neon recommended)
   - `JWT_SECRET_KEY`: long random secret
   - `APP_ENV`: `production`
   - `ALLOWED_ORIGINS`: deployed frontend origin(s), comma-separated
6. Deploy and verify `/api/health`.

## USB browser connection

The dashboard includes a first-phase WebUSB connection panel. It requests explicit browser permission and displays only browser-exposed USB descriptors (manufacturer/product strings and vendor/product IDs). Use a recent Chrome or Edge browser on HTTPS with a data-capable cable. Device discovery varies by model, operating system drivers, USB mode, and browser support. This is not an ADB/Fastboot bridge and does not send commands to, reset, unlock, or modify a phone. A later authorized companion/driver workflow is needed for model-specific diagnostics.

## Security and scope
This application supports shop workflows, diagnostics and owner-authorized recovery. It does not defeat screen locks, decrypt user data, bypass FRP/account verification, or exploit device security. Forgotten credentials may require manufacturer-supported recovery or a factory reset that erases local data. Obtain proof of ownership and explicit consent before servicing.

## Release status
Initial repository foundation. Before commercial launch, add rate limiting and account verification, move JWTs to secure HttpOnly cookies with CSRF protection, add audit logging and staff roles, validate all inputs, configure monitoring/backups, review privacy/retention obligations, and complete independent security testing. This initial commit is a deployment foundation, not a production-certified release. Do not store customer passwords, PINs, patterns, Google credentials, or device unlock secrets.
