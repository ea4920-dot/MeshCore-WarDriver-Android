
import { BleClient } from "@capacitor-community/bluetooth-le";
import { Capacitor } from "@capacitor/core";

const SERVICE = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
const RX = "6e400003-b5a3-f393-e0a9-e50e24dcca9e";

let deviceId = null;
let connected = false;
let notificationHandler = null;
let disconnectHandler = null;

async function initialize() {
  await BleClient.initialize();
}

async function connect() {
  if (connected) return;

  await initialize();

  const device = await BleClient.requestDevice({
    services: [SERVICE]
  });

  if (!device) throw new Error("No device selected");

  deviceId = device.deviceId;

  await BleClient.connect(deviceId, () => {
    connected = false;
    notificationHandler = null;
    disconnectHandler?.();
  });

  connected = true;

  await BleClient.startNotifications(
    deviceId,
    SERVICE,
    RX,
    value => {
      notificationHandler?.(value);
    }
  );

  return {
    id: deviceId,
    name: device.name || "MeshCore companion"
  };
}

async function disconnect() {
  if (!deviceId) return;

  const id = deviceId;
  deviceId = null;

  try {
    await BleClient.stopNotifications(id, SERVICE, RX);
  } catch {
    // Device may already be disconnected.
  }

  await BleClient.disconnect(id);
  connected = false;
}

window.AndroidBLE = {
  available: Capacitor.isNativePlatform(),
  connect,
  disconnect,
  isConnected: () => connected,
  onNotification(callback) {
    notificationHandler = callback;
  },
  onDisconnect(callback) {
    disconnectHandler = callback;
  }
};
