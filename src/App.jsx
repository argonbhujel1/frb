import React, { useEffect, useState } from "react";
import { Activity, Cable, Smartphone, Usb, RefreshCw, ShieldCheck, AlertTriangle, Info } from "lucide-react";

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

export default function App() {
  const [health, setHealth] = useState("Checking");
  const [supported] = useState(typeof navigator !== "undefined" && "usb" in navigator);
  const [device, setDevice] = useState(null);
  const [status, setStatus] = useState("Connect a phone with a USB data cable.");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/health").then(r => setHealth(r.ok ? "Online" : "Unavailable")).catch(() => setHealth("API unavailable"));
    if (!supported) return;
    const usb = navigator.usb;
    const onConnect = () => setStatus("USB device attached. Choose Connect to grant browser permission.");
    const onDisconnect = event => {
      if (device && event.device === device) setDevice(null);
      setStatus("USB device disconnected.");
    };
    usb.addEventListener("connect", onConnect);
    usb.addEventListener("disconnect", onDisconnect);
    return () => {
      usb.removeEventListener("connect", onConnect);
      usb.removeEventListener("disconnect", onDisconnect);
    };
  }, [supported, device]);

  async function connect() {
    if (!supported) {
      setStatus("WebUSB is not available. Open this site in Chrome or Edge using HTTPS.");
      return;
    }
    setBusy(true);
    try {
      const selected = await navigator.usb.requestDevice({ acceptAllDevices: true });
      setDevice(selected);
      setStatus("Browser permission granted. Only USB descriptor information is displayed.");
    } catch (error) {
      setStatus(error.name === "NotFoundError" ? "No device selected. Check the cable and USB mode." : (error.message || "USB connection failed."));
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    if (!supported) return;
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
      <div className="logo"><b>F</b><span><strong>FRB</strong><small>USB MOBILE REPAIR</small></span></div>
      <p className="navcap">TOOLS</p>
      <div className="navactive"><Usb size={17}/> USB connection</div>
      <div className="navitem"><Smartphone size={17}/> Device information</div>
      <div className="navitem"><ShieldCheck size={17}/> Safe recovery guide</div>
      <div className="sidebottom"><ShieldCheck size={17}/><b>Authorized servicing</b><p>Only service devices with the owner's permission. Never request their PIN or account password.</p></div>
    </aside>
    <main>
      <header><span>FRB / <b>USB Repair Tool</b></span><label className="health"><i/> API {health}</label></header>
      <section className="wrap">
        <div className="heading"><div><small>PHONE REPAIR WORKSPACE</small><h1>Connect your Android phone</h1><p>No account or login required. Connect with a USB data cable to begin.</p></div><span className="version">PUBLIC TOOL · 1.1</span></div>
        <div className="warning"><AlertTriangle size={19}/><div><b>Important recovery notice</b><p>Factory reset can erase all local data, but it does not remove Google FRP or Apple Activation Lock. Account verification may still be required after reset.</p></div></div>
        <section className="usbpanel">
          <div className="usbhead"><div><small>HARDWARE BRIDGE</small><h2><Usb size={18}/> USB device connection</h2><p>Allow this browser to access the connected phone.</p></div><span className={supported ? "usb-ready" : "usb-unavailable"}>{supported ? "WEBUSB AVAILABLE" : "WEBUSB UNAVAILABLE"}</span></div>
          <div className="usbbody">
            <div className="usbstatus"><div className="usbicon"><Smartphone size={25}/></div><div><b>{device ? (device.productName || "USB device connected") : "No phone selected"}</b><small>{device ? identify(device) : status}</small></div><span className={device ? "connected-dot" : "waiting-dot"}/></div>
            {device && <div className="usbdetails">
              <span>Brand estimate<b>{identify(device)}</b></span>
              <span>Manufacturer<b>{device.manufacturerName || "Not exposed"}</b></span>
              <span>Vendor ID<b>0x{device.vendorId.toString(16).padStart(4, "0")}</b></span>
              <span>Product ID<b>0x{device.productId.toString(16).padStart(4, "0")}</b></span>
            </div>}
            <div className="usbactions"><button className="btn usbbtn" onClick={connect} disabled={busy || !supported}><Cable size={15}/>{busy ? "Connecting…" : "Connect phone via USB"}</button><button className="refreshbtn" onClick={refresh}><RefreshCw size={14}/> Refresh</button></div>
            <p className="usbmessage">{status}</p>
            {!supported && <p className="usbmessage">Use a recent Chrome or Edge browser on HTTPS. WebUSB is not supported in every browser or operating system.</p>}
            <div className="brandrow"><b>Initial target brands</b><div>{BRANDS.map(brand => <span key={brand}>{brand}</span>)}</div></div>
            <div className="usbnotice"><Info size={15}/><p>This first phase reads browser-exposed USB descriptors only. It does not run ADB/Fastboot commands or modify a phone. Model-specific diagnostics and manufacturer-authorized reset workflows require separate compatibility work. A USB cable alone cannot guarantee detection.</p></div>
          </div>
        </section>
        <div className="panel guide"><div className="paneltitle"><div><h2>Before connecting</h2><p>Quick checklist for reliable detection</p></div></div><ul><li>Use a USB cable that supports data, not charging only.</li><li>Unlock the phone normally if possible and choose File Transfer (MTP) when prompted.</li><li>Use Chrome or Edge on the deployed HTTPS website.</li><li>Some recovery/bootloader modes are not visible through WebUSB.</li></ul></div>
        <footer>FRB · MOBILE REPAIR TOOLS</footer>
      </section>
    </main>
  </div>;
}
