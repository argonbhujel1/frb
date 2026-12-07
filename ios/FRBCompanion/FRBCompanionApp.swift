import SwiftUI

@main
struct FRBCompanionApp: App {
    @StateObject private var discovery = DiscoveryViewModel()
    var body: some Scene {
        WindowGroup {
            ContentView().environmentObject(discovery).preferredColorScheme(.light)
        }
    }
}

struct ContentView: View {
    @EnvironmentObject private var discovery: DiscoveryViewModel
    var body: some View {
        NavigationStack {
            List {
                Section {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("FRB Nearby Devices").font(.largeTitle.bold())
                        Text("Discover Bluetooth devices and FRB services on your local network.")
                            .font(.subheadline).foregroundStyle(.secondary)
                    }.padding(.vertical, 8)
                }
                Section("Discovery") {
                    HStack {
                        Label("Bluetooth", systemImage: "dot.radiowaves.left.and.right")
                        Spacer()
                        Text(discovery.bluetoothStatus).foregroundStyle(.secondary).font(.caption)
                    }
                    HStack {
                        Label("Local network", systemImage: "wifi")
                        Spacer()
                        Text(discovery.networkStatus).foregroundStyle(.secondary).font(.caption)
                    }
                    Button { discovery.startDiscovery() } label: {
                        Label("Scan nearby devices", systemImage: "arrow.clockwise")
                    }.disabled(discovery.isScanning)
                    if discovery.isScanning { ProgressView("Scanning with iOS permissions…") }
                }
                Section("Bluetooth devices") {
                    if discovery.bluetoothDevices.isEmpty {
                        Text("No Bluetooth devices discovered yet.").foregroundStyle(.secondary)
                    } else {
                        ForEach(discovery.bluetoothDevices) { item in
                            HStack {
                                Image(systemName: "wave.3.right").foregroundStyle(.green)
                                VStack(alignment: .leading) {
                                    Text(item.name)
                                    Text("Bluetooth · RSSI \(item.rssi) dBm").font(.caption).foregroundStyle(.secondary)
                                }
                                Spacer()
                                Text("Nearby").font(.caption2).foregroundStyle(.secondary)
                            }
                        }
                    }
                }
                Section("FRB network services") {
                    if discovery.networkServices.isEmpty {
                        Text("No FRB-advertised services found on this Wi-Fi network.").foregroundStyle(.secondary)
                    } else {
                        ForEach(discovery.networkServices, id: \.self) { service in
                            Label(service, systemImage: "network").font(.subheadline)
                        }
                    }
                }
                Section {
                    Text("iOS only discovers Bluetooth peripherals visible to CoreBluetooth and local-network services that explicitly advertise the _frb._tcp Bonjour service. It does not reveal every nearby phone, Wi-Fi client, or device MAC address.")
                        .font(.footnote).foregroundStyle(.secondary)
                }
            }.navigationTitle("FRB Companion").navigationBarTitleDisplayMode(.inline)
        }.task { discovery.prepare() }
    }
}
