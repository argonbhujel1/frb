# FRB — Field Repair Bridge

A browser-based mobile repair workspace with an iPhone controller interface and Android USB device discovery.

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
5. Apply `migrations/001_initial.sql` to your Neon database using the Neon SQL Editor before enabling production mode.
6. Add environment variables:
   - `DATABASE_URL`: PostgreSQL connection string (Neon recommended)
   - `JWT_SECRET_KEY`: long random secret
   - `APP_ENV`: `production`
   - `ALLOWED_ORIGINS`: deployed frontend origin(s), comma-separated
8. Deploy and verify `/api/health`.

## Device connection modes

- **iPhone:** Open the deployed site in Safari. iPhone mode provides the FRB dashboard and service guidance. iOS Safari does not expose WebUSB, so it cannot directly control an Android phone over USB.
- **Android:** Open FRB on a supported desktop browser (Chrome/Edge over HTTPS) and connect an Android phone with a data-capable USB cable. The current WebUSB panel reads exposed USB descriptors only.
- **Deeper Android diagnostics:** A separately installed local Windows/Linux bridge and compatible drivers are required. A website hosted on Vercel cannot directly access a remote computer's physical USB ports.

## USB browser connection

The dashboard includes a first-phase WebUSB connection panel. It requests explicit browser permission and displays only browser-exposed USB descriptors (manufacturer/product strings and vendor/product IDs). Use a recent Chrome or Edge browser on HTTPS with a data-capable cable. Device discovery varies by model, operating system drivers, USB mode, and browser support. This is not an ADB/Fastboot bridge and does not send commands to, reset, unlock, or modify a phone. A later authorized companion/driver workflow is needed for model-specific diagnostics.

## Security and scope
This application supports shop workflows, diagnostics and owner-authorized recovery. It does not defeat screen locks, decrypt user data, bypass FRP/account verification, or exploit device security. Forgotten credentials may require manufacturer-supported recovery or a factory reset that erases local data. Obtain proof of ownership and explicit consent before servicing.

## Release status
Initial repository foundation. Before commercial launch, add rate limiting and account verification, move JWTs to secure HttpOnly cookies with CSRF protection, add audit logging and staff roles, validate all inputs, configure monitoring/backups, review privacy/retention obligations, and complete independent security testing. This initial commit is a deployment foundation, not a production-certified release. Do not store customer passwords, PINs, patterns, Google credentials, or device unlock secrets.


## Nearby Wi-Fi and Bluetooth discovery

The Nearby Devices workspace explains and uses only browser capabilities that are actually available:
- iOS Safari does not expose an API for scanning nearby Wi-Fi networks, enumerating LAN clients, or Web Bluetooth device discovery.
- On browsers that expose Web Bluetooth, the user can explicitly select a discoverable Bluetooth device through the browser permission picker. This is not a silent scan of every nearby device.
- Real nearby discovery on iPhone requires a native iOS companion app or an external local bridge/accessory that advertises devices and pairs with user consent. A normal hosted website cannot bypass iOS networking and Bluetooth privacy restrictions.

\n## Native iPhone companion\n\nThe iOS source is in [ios/](ios/README.md). It uses CoreBluetooth for user-permission-based BLE discovery and Network.framework Bonjour browsing for FRB-enabled services advertising \\_frb._tcp on the same local network. It does not enumerate all nearby Wi-Fi clients. Building and installing the native app requires macOS, Xcode, and an Apple signing identity. The website cannot perform these scans from iPhone Safari.\n

## Windows 11 USB bridge

For local Android ADB detection on Windows 11, follow [windows/README.md](windows/README.md) and start the bridge with `windows/Start-FRB.ps1`. The bridge requires Google's official Android Platform-Tools and explicit USB debugging authorization on the phone. It reports device state only; it does not perform an automatic wipe, unlock, or account-protection bypass. A factory reset must be confirmed and completed through the manufacturer's supported recovery flow.


## Smart FRB on Windows 11

1. Install Python 3 and Google's official [Android Platform-Tools](https://developer.android.com/tools/releases/platform-tools).
2. Add the folder containing `adb.exe` to Windows PATH.
3. Connect an Android phone using a data-capable USB cable. Enable USB debugging only with the owner's permission and approve the computer's RSA prompt on the phone.
4. In PowerShell, run `Set-ExecutionPolicy -Scope Process Bypass` and then `.windows\Start-FRB.ps1`.
5. Copy the private pairing token printed in PowerShell into FRB's Smart FRB panel. Use `http://127.0.0.1:8765` as the bridge address when FRB is open on the same Windows computer.
6. Pair the bridge and select **Do Smart FRB**. After a clear confirmation, FRB can request a reboot to the phone's official recovery interface.

**Important:** The Smart FRB action does not automatically erase the phone. The owner must manually choose the official factory-reset option on the phone. This permanently erases local data and may still require the previously synced Google account after restart. FRB does not bypass screen locks, FRP, or Activation Lock.
