import Foundation
import CoreBluetooth
import Network

struct BluetoothDevice: Identifiable {
    let id: UUID
    let name: String
    let rssi: Int
}

@MainActor
final class DiscoveryViewModel: NSObject, ObservableObject, CBCentralManagerDelegate {
    @Published private(set) var bluetoothDevices: [BluetoothDevice] = []
    @Published private(set) var networkServices: [String] = []
    @Published private(set) var bluetoothStatus = "Permission pending"
    @Published private(set) var networkStatus = "Not started"
    @Published private(set) var isScanning = false

    private var central: CBCentralManager?
    private var browser: NWBrowser?
    private var scanStopTask: Task<Void, Never>?

    func prepare() {
        guard central == nil else { return }
        central = CBCentralManager(delegate: self, queue: .main)
    }

    func startDiscovery() {
        prepare()
        guard central?.state == .poweredOn else {
            bluetoothStatus = "Turn Bluetooth on or allow permission"
            startNetworkDiscovery()
            return
        }
        bluetoothDevices.removeAll()
        networkServices.removeAll()
        isScanning = true
        bluetoothStatus = "Scanning…"
        central?.scanForPeripherals(withServices: nil, options: [CBCentralManagerScanOptionAllowDuplicatesKey: false])
        startNetworkDiscovery()
        scanStopTask?.cancel()
        scanStopTask = Task {
            try? await Task.sleep(for: .seconds(15))
            guard !Task.isCancelled else { return }
            central?.stopScan()
            isScanning = false
            if bluetoothDevices.isEmpty { bluetoothStatus = "No peripherals found" }
        }
    }

    func centralManagerDidUpdateState(_ central: CBCentralManager) {
        switch central.state {
        case .poweredOn: bluetoothStatus = "Ready"
        case .poweredOff: bluetoothStatus = "Bluetooth off"
        case .unauthorized: bluetoothStatus = "Permission denied"
        case .unsupported: bluetoothStatus = "Not supported"
        case .resetting: bluetoothStatus = "Resetting"
        case .unknown: bluetoothStatus = "Unavailable"
        @unknown default: bluetoothStatus = "Unavailable"
        }
    }

    nonisolated func centralManager(_ central: CBCentralManager, didDiscover peripheral: CBPeripheral,
        advertisementData: [String: Any], rssi RSSI: NSNumber) {
        let identifier = peripheral.identifier
        let displayName = peripheral.name ?? advertisementData[CBAdvertisementDataLocalNameKey] as? String ?? "Unnamed Bluetooth device"
        let strength = RSSI.intValue
        Task { @MainActor in
            let item = BluetoothDevice(id: identifier, name: displayName, rssi: strength)
            if let index = self.bluetoothDevices.firstIndex(where: { $0.id == identifier }) {
                self.bluetoothDevices[index] = item
            } else {
                self.bluetoothDevices.append(item)
            }
        }
    }

    private func startNetworkDiscovery() {
        browser?.cancel()
        networkServices.removeAll()
        networkStatus = "Searching for FRB services…"
        let parameters = NWParameters.tcp
        parameters.includePeerToPeer = true
        let newBrowser = NWBrowser(for: .bonjour(type: "_frb._tcp", domain: nil), using: parameters)
        browser = newBrowser
        newBrowser.stateUpdateHandler = { [weak self] state in
            Task { @MainActor in
                switch state {
                case .ready: self?.networkStatus = "Searching local network"
                case .failed: self?.networkStatus = "Network discovery failed"
                case .cancelled: self?.networkStatus = "Stopped"
                default: break
                }
            }
        }
        newBrowser.browseResultsChangedHandler = { [weak self] results, _ in
            let names = results.map { String(describing: $0.endpoint) }.sorted()
            Task { @MainActor in
                self?.networkServices = names
                self?.networkStatus = names.isEmpty ? "No FRB service found" : "\(names.count) service(s) found"
            }
        }
        newBrowser.start(queue: .main)
    }
}
