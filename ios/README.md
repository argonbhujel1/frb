# FRB iPhone Companion

This is the native iOS component for genuine, permission-based nearby discovery. The hosted FRB website alone cannot access iOS Bluetooth scanning or enumerate nearby Wi-Fi devices.

## What it discovers

- **Bluetooth:** BLE peripherals visible to Apple's CoreBluetooth framework after the user grants iOS Bluetooth permission.
- **Local network:** Bonjour services that explicitly advertise the _frb._tcp service on the same local network.
- **Not included:** arbitrary Wi-Fi client enumeration, silent scanning, device MAC addresses, screen-lock access, FRP/Activation Lock bypass, or access to private device data.

## Build on macOS

1. Install Xcode 15 or newer and XcodeGen (brew install xcodegen).
2. From this directory run xcodegen generate.
3. Open FRBCompanion.xcodeproj in Xcode.
4. Select your Apple developer team and a unique bundle identifier if required.
5. Connect your iPhone, select it as the run destination, then Build and Run.
6. Accept Bluetooth and Local Network permission prompts.

A Mac with Xcode and an Apple signing identity is required to build and install this app on a physical iPhone. This repository contains source code; it is not yet an App Store release.

## Advertise a FRB bridge

A local FRB bridge can be discovered only after it advertises Bonjour service _frb._tcp on the same LAN. Discovery returns service endpoints, not automatic trust. A separate authenticated pairing flow must verify the bridge before any device data is exchanged.
