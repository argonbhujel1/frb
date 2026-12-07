# FRB on Windows 11

## One-time setup

1. Install Python 3 from https://www.python.org/downloads/windows/ (enable **Add Python to PATH**).
2. Download Google's official Android Platform-Tools: https://developer.android.com/tools/releases/platform-tools
3. Extract the folder, add its path (the folder containing `adb.exe`) to Windows PATH, and reopen PowerShell.
4. On an Android phone, enable Developer options and USB debugging only when the owner has explicitly authorized this computer.
5. Connect the phone with a data-capable USB cable. Unlock it and approve the computer's RSA authorization prompt.

## Start FRB bridge

Open PowerShell in the cloned FRB repository and run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\windows\Start-FRB.ps1
```

The bridge prints a local address and a private pairing token. Keep the token secret and do not expose port 8765 to the public internet. Press Ctrl+C to stop it.

## What it does

- Detects ADB-connected Android devices and reports their ADB state.
- An `unauthorized` device means its owner has not approved this computer.
- An `offline` device is not currently available to ADB.
- It does not unlock a phone, bypass Google FRP, remove Activation Lock, or erase data.
- Factory reset must use the device manufacturer's official recovery process and requires explicit owner consent. A reset may still require the previously synced Google account during setup.

## Troubleshooting

- Run `adb devices -l` in PowerShell to inspect the connection.
- Try another USB data cable/port and install the manufacturer's USB driver if needed.
- If PowerShell cannot find `adb`, reopen it after updating PATH.
