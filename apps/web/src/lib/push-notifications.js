import { apiRequest } from "./api-client.js";

export const PUSH_NOTIFICATION_ROLES = new Set([
  "platform-admin",
  "sales-manager",
  "sales-employee",
]);

export function canUsePushNotifications(role) {
  return PUSH_NOTIFICATION_ROLES.has(role);
}

export function isPushSupported() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function isIosNonStandalone() {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent || "";
  const isIosDevice =
    /iPad|iPhone|iPod/i.test(ua) ||
    (window.navigator.platform === "MacIntel" &&
      window.navigator.maxTouchPoints > 1);
  if (!isIosDevice) return false;
  const isStandalone =
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    window.navigator.standalone === true;
  return !isStandalone;
}

export function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let index = 0; index < rawData.length; index += 1) {
    outputArray[index] = rawData.charCodeAt(index);
  }
  return outputArray;
}

function keysMatch(existingBuffer, expectedBytes) {
  if (!existingBuffer) return true;
  const existingBytes = new Uint8Array(existingBuffer);
  if (existingBytes.length !== expectedBytes.length) return false;
  for (let index = 0; index < expectedBytes.length; index += 1) {
    if (existingBytes[index] !== expectedBytes[index]) return false;
  }
  return true;
}

function serializeSubscription(subscription, locale) {
  const json = subscription.toJSON();
  if (!json?.endpoint || !json?.keys?.p256dh || !json?.keys?.auth) {
    throw new Error("Push subscription keys are unavailable.");
  }
  return {
    endpoint: json.endpoint,
    keys: {
      p256dh: json.keys.p256dh,
      auth: json.keys.auth,
    },
    locale: locale === "ar" ? "ar" : "en",
  };
}

export async function getPushConfig() {
  return apiRequest("/notifications/config");
}

export async function getExistingPushSubscription() {
  if (!isPushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration("/");
  if (!registration) return null;
  return registration.pushManager.getSubscription();
}

export async function syncExistingPushSubscription({ publicKey, locale }) {
  if (!isPushSupported() || !publicKey) return false;
  const existing = await getExistingPushSubscription();
  if (!existing) return false;
  const expectedKey = urlBase64ToUint8Array(publicKey);
  if (!keysMatch(existing.options?.applicationServerKey, expectedKey)) {
    return false;
  }
  await apiRequest("/notifications/subscriptions", {
    method: "POST",
    body: JSON.stringify(serializeSubscription(existing, locale)),
  });
  return true;
}

export async function subscribeToPush({ publicKey, locale }) {
  if (!isPushSupported()) {
    throw new Error("Push notifications are not supported in this browser.");
  }
  const permission =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();
  if (permission !== "granted") {
    return { status: permission };
  }

  const registration = await navigator.serviceWorker.register("/sw.js", {
    scope: "/",
    updateViaCache: "none",
  });
  await navigator.serviceWorker.ready;

  const expectedKey = urlBase64ToUint8Array(publicKey);
  let subscription = await registration.pushManager.getSubscription();
  if (
    subscription &&
    !keysMatch(subscription.options?.applicationServerKey, expectedKey)
  ) {
    await subscription.unsubscribe();
    subscription = null;
  }
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: expectedKey,
    });
  }

  await apiRequest("/notifications/subscriptions", {
    method: "POST",
    body: JSON.stringify(serializeSubscription(subscription, locale)),
  });

  return { status: "subscribed", subscription };
}

export async function unsubscribeFromPush() {
  if (!isPushSupported()) return;
  const subscription = await getExistingPushSubscription();
  if (!subscription) return;
  const endpoint = subscription.endpoint;
  try {
    await apiRequest("/notifications/subscriptions", {
      method: "DELETE",
      body: JSON.stringify({ endpoint }),
    });
  } catch {
    // Still unsubscribe locally even if the session expired or network failed.
  }
  await subscription.unsubscribe().catch(() => {});
}

export async function sendTestPushNotification() {
  return apiRequest("/notifications/test", { method: "POST" });
}
