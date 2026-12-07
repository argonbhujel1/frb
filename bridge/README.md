# FRB Local Bridge

This optional Windows/Linux helper advertises an FRB service on the local network so the native iPhone companion can discover the workstation through Bonjour. It can also report Android devices that the workstation already sees through ADB.

## Setup

1. Install Python 3.10+ and Android Platform Tools (ADB).
2. In this directory install dependencies: `py -m pip install -r requirements.txt` on Windows or `python3 -m pip install -r requirements.txt` on Linux.
3. Set a private pairing token:
   - PowerShell: `$env:FRB_BRIDGE_TOKEN = "use-a-long-random-secret"`
   - Linux/macOS: `export FRB_BRIDGE_TOKEN="use-a-long-random-secret"`
4. Run `py agent.py` on Windows or `python3 agent.py` on Linux.
5. Keep the iPhone and bridge computer on the same Wi-Fi network, then run discovery in FRB Companion.

The bridge advertises _frb._tcp on TCP port 8765 by default. /health is a local health check. /devices requires the bearer token and returns only ADB devices already connected to that computer. Do not expose this port to the public internet; use a trusted private LAN and a strong token.

## Scope

This is a local discovery/diagnostic bridge, not an unlock tool. It does not bypass screen locks, Google FRP, Apple Activation Lock, or device encryption. ADB only lists devices for which USB debugging and authorization have already been configured. It does not attempt to enable debugging or change device security.


## Smart FRB recovery request

The local bridge exposes:
- `GET /devices` — requires `Authorization: Bearer <token>`; lists ADB-visible devices and their serial/state.
- `POST /recovery/reboot` — requires the same token and JSON body `{"confirm":true}`. It only accepts exactly one ADB-authorized device and requests `adb -s <serial> reboot recovery`.

This only reboots the phone into its recovery interface. It does **not** wipe data. The owner must manually select the manufacturer's official factory-reset option on the device after reviewing the warning. The previously synced Google account may still be required after reset. The bridge is intended for a trusted local computer/network; do not forward its port to the internet.
