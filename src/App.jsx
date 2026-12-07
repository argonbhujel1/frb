import React, { useEffect, useMemo, useState } from "react";
import { Activity, Cable, Smartphone, Usb, RefreshCw, ShieldCheck, AlertTriangle, Info, Wifi, MonitorSmartphone, ArrowUpRight, CheckCircle2 } from "lucide-react";

const BRANDS = ["Samsung", "Xiaomi / Redmi", "Vivo", "Oppo", "Realme", "Motorola", "Tecno / Infinix"];

function identify(device) {
  const text = ((device?.manufacturerName || "") + " " + (device?.productName || "")).toLowerCase();
  if (text.includes("samsung")) return "Samsung";
  if (text.includes("xiaomi") || text.includes("redmi") || text.includes("poco")) return "Xiaomi / Redmi";
  if (text.includes("vivo")) return "Vivo";
  if (text.includes("oppo")) return "Oppo";
  if (text.includes("realme")) return "Realme";
  if (text.includes("motorola") || text.includes("moto")) return "Motorola";
  if (text.includes("tecno") || text.includes("infinix") || text.includes("itel")) return "Tecno / Infinix";
  return "Brand not identified";
}

function getPlatform() {
  if (typeof navigator === "undefined") return "unknown";
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

export default function App() {
  const platform = useMemo(getPlatform, []);
  const isIOS = platform === "ios";
  const [health, setHealth] = useState("Checking");
  const [supported] = useState(typeof navigator !== "undefined" && "usb" in navigator);
  const [device, setDevice] = useState(null);
  const [status, setStatus] = useState("Connect an Android phone using a USB data cable.");
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [nearbyBluetooth, setNearbyBluetooth] = useState([]);
  const [bluetoothStatus, setBluetoothStatus] = useState("Bluetooth discovery has not been started.");
  const [bluetoothBusy, setBluetoothBusy] = useState(false);
  const [bridgeUrl, setBridgeUrl] = useState("http://127.0.0.1:8765");
  const [bridgeToken, setBridgeToken] = useState("");
  const [bridgeDevices, setBridgeDevices] = useState([]);
  const [bridgeStatus, setBridgeStatus] = useState("Start the FRB bridge on this Windows 11 computer, then pair it here.");
  const [bridgeBusy, setBridgeBusy] = useState(false);
  const bluetoothAvailable = typeof navigator !== "undefined" && "bluetooth" in navigator;

  useEffect(() => {
    fetch("/api/health").then(r => setHealth(r.ok ? "Online" : "Unavailable")).catch(() => setHealth("API unavailable"));
  }, []);

  useEffect(() => {
    if (!supported) return;
    const usb = navigator.usb;
    const onConnect = () => setStatus("USB device attached. Select Connect to grant browser permission.");
    const onDisconnect = event => {
      setDevice(current => event.device === current ? null : current);
      setStatus("USB device disconnected.");
    };
    usb.addEventListener("connect", onConnect);
    usb.addEventListener("disconnect", onDisconnect);
    return () => {
      usb.removeEventListener("connect", onConnect);
      usb.removeEventListener("disconnect", onDisconnect);
    };
  }, [supported]);

  async function scanBluetooth() {
    if (!bluetoothAvailable) {
      setBluetoothStatus("Bluetooth scanning is not available in this browser. iPhone Safari does not expose the Web Bluetooth API.");
      return;
    }
    setBluetoothBusy(true);
    try {
      // Web Bluetooth requires a user gesture and only returns devices the user selects.
      const selected = await navigator.bluetooth.requestDevice({ acceptAllDevices: true });
      setNearbyBluetooth(current => current.some(item => item.id === selected.id) ? current : [...current, selected]);
      setBluetoothStatus("A Bluetooth device was selected and added. Browser permissions limit discovery; this is not a silent scan of every nearby device.");
    } catch (error) {
      setBluetoothStatus(error.name === "NotFoundError" ? "No Bluetooth device selected." : (error.message || "Bluetooth discovery failed."));
    } finally {
      setBluetoothBusy(false);
    }
  }

  async function connect() {
    if (!supported) {
      setStatus(isIOS
        ? "iPhone Safari does not support WebUSB. Use this iPhone as the FRB dashboard/controller; connect the Android phone to a supported computer running the FRB USB bridge."
        : "WebUSB is unavailable in this browser. Use recent Chrome or Edge on HTTPS.");
      return;
    }
    setBusy(true);
    try {
      const selected = await navigator.usb.requestDevice({ filters: [{}] });
      setDevice(selected);
      setStatus("Browser permission granted. USB descriptors are available; no phone changes have been made.");
    } catch (error) {
      setStatus(error.name === "NotFoundError" ? "No device selected. Check the data cable and USB mode." : (error.message || "USB connection failed."));
    } finally {
      setBusy(false);
    }
  }

  async function pairBridge() {
    setBridgeBusy(true);
    try {
      const base = bridgeUrl.trim().replace(/\/$/, "");
      const response = await fetch(base + "/devices", { headers: { Authorization: "Bearer " + bridgeToken.trim() } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Bridge pairing failed.");
      setBridgeDevices(data.devices || []);
      setBridgeStatus("Bridge connected. " + (data.devices?.length || 0) + " Android device(s) reported by ADB.");
    } catch (error) {
      setBridgeStatus((error.message || "Could not connect to the local bridge.") + " Check that the bridge is running and the URL/token are correct.");
      setBridgeDevices([]);
    } finally {
      setBridgeBusy(false);
    }
  }

  async function smartFRB() {
    const ready = bridgeDevices.filter(item => item.state === "device");
    if (ready.length !== 1) {
      setBridgeStatus("Smart FRB needs exactly one ADB-authorized Android phone. Check the USB connection and approve the RSA prompt on the phone.");
      return;
    }
    const accepted = window.confirm("Do Smart FRB will request a reboot into the phone's official recovery menu. This step does NOT erase data. If you later choose Wipe data/factory reset on the phone, all local data will be permanently erased and Google account verification may still be required. Continue?");
    if (!accepted) return;
    setBridgeBusy(true);
    try {
      const base = bridgeUrl.trim().replace(/\/$/, "");
      const response = await fetch(base + "/recovery/reboot", {
        method: "POST",
        headers: { Authorization: "Bearer " + bridgeToken.trim(), "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Recovery request failed.");
      setBridgeStatus("Recovery reboot requested. Follow the phone's on-screen official recovery menu. FRB has NOT erased data. Only choose factory reset after confirming owner consent and backup status.");
    } catch (error) {
      setBridgeStatus(error.message || "Could not request recovery reboot.");
    } finally {
      setBridgeBusy(false);
    }
  }

  async function refresh() {
    if (!supported) {
      setStatus(isIOS ? "iPhone mode is ready. USB phone access is not supported by iOS Safari." : "USB access is unavailable in this browser.");
      return;
    }
    try {
      const devices = await navigator.usb.getDevices();
      setDevice(devices[0] || null);
      setStatus(devices.length ? "Previously authorized USB device found." : "No previously authorized USB device.");
    } catch (error) {
      setStatus(error.message || "Could not refresh USB devices.");
    }
  }

  return <div className="app">
    <aside className="side">
      <div className="logo"><b>F</b><span><strong>FRB</strong><small>FIELD REPAIR BRIDGE</small></span></div>
      <p className="navcap">WORKSPACE</p>
      <button className={activeTab === "overview" ? "navactive" : "navitem"} onClick={() => setActiveTab("overview")}><Activity size={17}/> Overview</button>
      <button className={activeTab === "connection" ? "navactive" : "navitem"} onClick={() => setActiveTab("connection")}><Cable size={17}/> Device connection</button>
      <button className={activeTab === "nearby" ? "navactive" : "navitem"} onClick={() => setActiveTab("nearby")}><Wifi size={17}/> Nearby devices</button>
      <button className={activeTab === "recovery" ? "navactive" : "navitem"} onClick={() => setActiveTab("recovery")}><ShieldCheck size={17}/> Recovery guide</button>
      <div className="sidebottom"><ShieldCheck size={17}/><b>Authorized servicing</b><p>Service only devices with the owner's permission. FRB never asks for a PIN, pattern or account password.</p></div>
    </aside>
    <main>
      <header><span>FRB <b>/ {isIOS ? "iPhone workspace" : "Mobile repair workspace"}</b></span><label className="health"><i/> API {health}</label></header>
      <section className="wrap">
        <div className="heading"><div><small>FIELD REPAIR BRIDGE · MOBILE WORKSPACE</small><h1>{isIOS ? "Your repair workspace, on iPhone." : "A clearer way to diagnose phones."}</h1><p>Open FRB in your browser. No account or login required for this workspace.</p></div><span className="version">FRB · 1.2</span></div>

        {isIOS && <div className="iosbanner"><div className="iosicon"><Wifi size={22}/></div><div><b>iPhone controller mode is active</b><p>Use this iPhone to open FRB, view service information and guide a repair. iOS Safari does not provide WebUSB access to a connected Android phone.</p></div></div>}

        <div className="warning"><AlertTriangle size={19}/><div><b>Recovery and security notice</b><p>A factory reset erases local data but does not remove Google Factory Reset Protection (FRP) or Apple Activation Lock. The device owner may still need to verify their account.</p></div></div>

        {activeTab === "nearby" && <section className="usbpanel nearby-panel">
          <div className="usbhead"><div><small>LOCAL DEVICE DISCOVERY</small><h2><Wifi size={18}/> Nearby devices</h2><p>Discover devices only through browser-approved capabilities or a paired local bridge.</p></div><span className="usb-unavailable">LIMITED BY IOS</span></div>
          <div className="usbbody">
            <div className="nearby-method">
              <div className="nearby-method-icon"><Wifi size={19}/></div>
              <div className="nearby-method-copy"><b>Nearby Wi-Fi devices</b><small>Wi-Fi scanning is blocked for ordinary iPhone websites. Safari cannot list nearby Wi-Fi clients or scan local IP addresses.</small></div>
              <span className="method-state">Not available</span>
            </div>
            <div className="nearby-method">
              <div className="nearby-method-icon"><MonitorSmartphone size={19}/></div>
              <div className="nearby-method-copy"><b>Nearby Bluetooth devices</b><small>{bluetoothAvailable ? "Your browser exposes Web Bluetooth. Select a device using the button below." : "iPhone Safari does not support Web Bluetooth discovery. A native iOS app or external bridge is required."}</small></div>
              <span className="method-state">{bluetoothAvailable ? "Browser API" : "Not supported"}</span>
            </div>
            <div className="nearby-actions"><button className="btn usbbtn" onClick={scanBluetooth} disabled={bluetoothBusy || !bluetoothAvailable}><Wifi size={15}/>{bluetoothBusy ? "Searching…" : "Discover Bluetooth device"}</button></div>
            <p className="usbmessage">{bluetoothStatus}</p>
            <div className="nearby-list">
              <b>Selected nearby devices</b>
              {nearbyBluetooth.length ? nearbyBluetooth.map(item => <div className="nearby-device" key={item.id}><div className="nearby-device-icon"><Smartphone size={18}/></div><div><b>{item.name || "Bluetooth device"}</b><small>Bluetooth · Browser permission granted</small></div><span className="connected-dot"/></div>) : <div className="nearby-empty"><Wifi size={22}/><b>No devices selected yet</b><small>On iPhone, Bluetooth discovery requires a native app or a compatible external bridge. No fake devices are shown.</small></div>}
            </div>
            <div className="companion-card"><div><b>Use the native iPhone companion</b><p>For real Bluetooth discovery and Wi-Fi discovery of FRB-advertised local services, use the native iOS companion app source. It requests Apple's Bluetooth and Local Network permissions.</p><a href="https://github.com/argonbhujel1/frb/tree/main/ios" target="_blank" rel="noreferrer">View iOS companion source <ArrowUpRight size={13}/></a></div><span className="companion-icon"><Smartphone size={20}/></span></div><div className="usbnotice"><Info size={15}/><p>The companion app requires a Mac with Xcode to build and install. Wi-Fi discovery is limited to devices or bridges advertising the FRB Bonjour service (_frb._tcp); Bluetooth discovery shows BLE peripherals visible to iOS. It cannot list every phone or every Wi-Fi client.</p></div>
          </div>
        </section>}

        {activeTab !== "recovery" && activeTab !== "nearby" && <section className="usbpanel">
          <div className="usbhead"><div><small>DEVICE CONNECTION</small><h2>{isIOS ? <Wifi size={18}/> : <Usb size={18}/>} {isIOS ? "iPhone wireless workspace" : "Android USB connection"}</h2><p>{isIOS ? "FRB is running in your iPhone browser." : "Connect an Android phone to this computer using a USB data cable."}</p></div><span className={isIOS ? "usb-ready" : supported ? "usb-ready" : "usb-unavailable"}>{isIOS ? "IPHONE MODE" : supported ? "WEBUSB AVAILABLE" : "WEBUSB UNAVAILABLE"}</span></div>
          <div className="usbbody">
            {isIOS ? <div className="ios-workspace">
              <div className="ios-device"><Smartphone size={28}/><div><b>iPhone detected as browser device</b><small>FRB dashboard is ready on this device</small></div><CheckCircle2 size={18}/></div>
              <div className="ios-grid"><span>Workspace<b>Ready</b></span><span>Browser<b>Safari / iOS</b></span><span>Connection<b>Web session</b></span></div>
              <p className="usbmessage">To inspect an Android phone, connect that phone by USB to a supported Windows/Linux computer running a local FRB bridge. This iPhone can remain open as your control dashboard.</p>
            </div> : <>
              <div className="usbstatus"><div className="usbicon"><Smartphone size={25}/></div><div><b>{device ? (device.productName || "USB device connected") : "No Android phone selected"}</b><small>{device ? identify(device) : status}</small></div><span className={device ? "connected-dot" : "waiting-dot"}/></div>
              {device && <div className="usbdetails">
                <span>Brand estimate<b>{identify(device)}</b></span>
                <span>Manufacturer<b>{device.manufacturerName || "Not exposed"}</b></span>
                <span>Vendor ID<b>0x{device.vendorId.toString(16).padStart(4, "0")}</b></span>
                <span>Product ID<b>0x{device.productId.toString(16).padStart(4, "0")}</b></span>
              </div>}
              <div className="usbactions"><button className="btn usbbtn" onClick={connect} disabled={busy || !supported}><Cable size={15}/>{busy ? "Connecting…" : "Connect Android via USB"}</button><button className="refreshbtn" onClick={refresh}><RefreshCw size={14}/> Refresh</button></div>
              <p className="usbmessage">{status}</p>
              <div className="smartfrb">
                <div className="smartfrb-title"><div><b>Smart FRB · Windows 11 bridge</b><small>Pair the local bridge to identify ADB-authorized Android phones and request official recovery mode.</small></div><span>LOCAL</span></div>
                <label>Bridge address<input value={bridgeUrl} onChange={event => setBridgeUrl(event.target.value)} placeholder="http://127.0.0.1:8765" /></label>
                <label>Private pairing token<input value={bridgeToken} onChange={event => setBridgeToken(event.target.value)} placeholder="Paste token printed by Start-FRB.ps1" type="password" /></label>
                <div className="usbactions"><button className="btn usbbtn" onClick={pairBridge} disabled={bridgeBusy || !bridgeToken.trim()}><Cable size={15}/>{bridgeBusy ? "Connecting…" : "Pair Windows bridge"}</button></div>
                {bridgeDevices.map((item, index) => <div className="nearby-device" key={item.serial || index}><div className="nearby-device-icon"><Smartphone size={18}/></div><div><b>{item.model || "Android device"}</b><small>ADB · {item.state} · {item.serial}</small></div><span className={item.state === "device" ? "connected-dot" : "waiting-dot"}/></div>)}
                <button className="btn smartfrb-action" onClick={smartFRB} disabled={bridgeBusy || bridgeDevices.filter(item => item.state === "device").length !== 1}> <ShieldCheck size={16}/> {bridgeBusy ? "Working…" : "Do Smart FRB"}</button>
                <p className="usbmessage">{bridgeStatus}</p>
                <div className="usbnotice"><Info size={15}/><p>Do Smart FRB only requests a reboot to the manufacturer's recovery interface. It does not silently wipe the phone, unlock it, or bypass Google FRP. A factory reset must be selected manually on the phone by its owner.</p></div>
              </div>

              {!supported && <p className="usbmessage">Use recent Chrome or Edge on HTTPS. WebUSB support depends on the operating system, browser, device and USB mode.</p>}
            </>}
            <div className="brandrow"><b>Initial Android targets</b><div>{BRANDS.map(brand => <span key={brand}>{brand}</span>)}</div></div>
            <div className="usbnotice"><Info size={15}/><p>USB browser access currently reads device descriptors only. It does not execute ADB/Fastboot commands, reset or unlock a phone. Model-specific diagnostics need a compatible local bridge and manufacturer-supported service workflow.</p></div>
          </div>
        </section>}

        {activeTab === "recovery" ? <div className="panel guide"><div className="paneltitle"><div><h2>Safe recovery guide</h2><p>Owner-authorized recovery only</p></div></div><ul><li>Confirm device ownership and obtain explicit permission before servicing.</li><li>Back up data where possible. A factory reset permanently erases local user data.</li><li>Use the manufacturer's official recovery instructions for the exact model.</li><li>After reset, the previously synced Google account may be required by FRP.</li><li>Never attempt to bypass screen security, FRP or Activation Lock.</li></ul></div> : activeTab === "nearby" ? <div className="panel guide"><div className="paneltitle"><div><h2>How nearby discovery works</h2><p>iPhone browser security restrictions</p></div></div><ul><li>Wi-Fi: iOS Safari does not let websites enumerate nearby access points or devices on the LAN.</li><li>Bluetooth: iOS Safari does not currently expose Web Bluetooth scanning.</li><li>Real iPhone-based discovery needs a native iOS companion app or an external device/bridge with explicit pairing.</li><li>FRB will only display devices that actually pair or report themselves; it will not invent nearby device entries.</li></ul></div> : <div className="panel guide"><div className="paneltitle"><div><h2>Getting started</h2><p>{isIOS ? "Using iPhone as your FRB control screen" : "Prepare an Android phone for USB diagnostics"}</p></div></div><ul>{isIOS ? <><li>Keep this FRB page open in Safari as your repair dashboard.</li><li>For Android diagnostics, connect the Android phone to a Windows or Linux computer.</li><li>Run a compatible FRB local bridge on that computer and connect it to the same network.</li><li>Use only owner-authorized diagnostics and official recovery options.</li></> : <><li>Use a USB cable that supports data, not charging only.</li><li>Use Chrome or Edge on HTTPS and approve the browser's USB permission prompt.</li><li>Some recovery and bootloader modes are not exposed through WebUSB.</li><li>For deeper diagnostics, a separate local USB bridge and compatible drivers may be required.</li></>}</ul></div>}

        <footer>FRB · FIELD REPAIR BRIDGE · OWNER-AUTHORIZED SERVICE</footer>
      </section>
    </main>
  </div>;
}
