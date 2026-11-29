import { BleClient } from "@capacitor-community/bluetooth-le";
import { Capacitor } from "@capacitor/core";

const SERVICE = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
const RX = "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
let deviceId = null;
let deviceName = "MeshCore companion";
let connected = false;
let initialized = false;
let notificationHandler = null;
let disconnectHandler = null;
let intentionalDisconnect = false;

async function initialize() {
  if (!initialized) {
    await BleClient.initialize();
    initialized = true;
  }
}

async function connect(reuse = true) {
  await initialize();
  if (connected && deviceId) return {id: deviceId, name: deviceName};
  let id = reuse ? deviceId : null;
  if (!id) {
    const selected = await BleClient.requestDevice({services: [SERVICE]});
    if (!selected?.deviceId) throw new Error("No device selected");
    id = selected.deviceId;
    deviceName = selected.name || "MeshCore companion";
  }
  intentionalDisconnect = false;
  try {
    await BleClient.connect(id, () => {
      connected = false;
      if (!intentionalDisconnect) disconnectHandler?.();
    });
    deviceId = id;
    await BleClient.startNotifications(id, SERVICE, RX, value => {
      notificationHandler?.(value);
    });
    connected = true;
    return {id, name: deviceName};
  } catch (error) {
    connected = false;
    try { await BleClient.disconnect(id); } catch {}
    throw error;
  }
}

async function disconnect() {
  if (!deviceId) return;
  intentionalDisconnect = true;
  const id = deviceId;
  connected = false;
  try { await BleClient.stopNotifications(id, SERVICE, RX); } catch {}
  try { await BleClient.disconnect(id); }
  finally { intentionalDisconnect = false; }
}

window.AndroidBLE = {
  available: Capacitor.isNativePlatform(),
  connect,
  disconnect,
  isConnected: () => connected,
  onNotification(handler) { notificationHandler = handler; },
  onDisconnect(handler) { disconnectHandler = handler; }
};
