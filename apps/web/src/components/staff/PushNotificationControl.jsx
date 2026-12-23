"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing, LoaderCircle, Send } from "lucide-react";
import {
  canUsePushNotifications,
  getExistingPushSubscription,
  getPushConfig,
  isIosNonStandalone,
  isPushSupported,
  sendTestPushNotification,
  subscribeToPush,
  syncExistingPushSubscription,
  unsubscribeFromPush,
} from "../../lib/push-notifications.js";

export default function PushNotificationControl({ user, locale, text }) {
  const allowed = canUsePushNotifications(user?.role);
  const [status, setStatus] = useState("loading");
  const [publicKey, setPublicKey] = useState(null);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notice, setNotice] = useState(null);

  async function loadPushState(isActive = () => true) {
    try {
      const config = await getPushConfig();
      if (!isActive()) return null;
      if (!config?.enabled || !config?.publicKey) {
        setStatus("not-configured");
        return { status: "not-configured", publicKey: null };
      }
      setPublicKey(config.publicKey);

      if (isIosNonStandalone()) {
        setStatus("ios-install");
        return { status: "ios-install", publicKey: config.publicKey };
      }
      if (!isPushSupported()) {
        setStatus("unsupported");
        return { status: "unsupported", publicKey: config.publicKey };
      }
      if (Notification.permission === "denied") {
        setStatus("denied");
        return { status: "denied", publicKey: config.publicKey };
      }

      const existing = await getExistingPushSubscription();
      if (!isActive()) return null;
      if (existing) {
        const synced = await syncExistingPushSubscription({
          publicKey: config.publicKey,
          locale,
        }).catch(() => false);
        if (!isActive()) return null;
        const nextStatus = synced ? "subscribed" : "idle";
        setStatus(nextStatus);
        return { status: nextStatus, publicKey: config.publicKey };
      }
      setStatus("idle");
      return { status: "idle", publicKey: config.publicKey };
    } catch {
      if (isActive()) setStatus("error");
      return { status: "error", publicKey: null };
    }
  }

  useEffect(() => {
    if (!allowed) return undefined;
    let active = true;
    loadPushState(() => active);
    return () => {
      active = false;
    };
  }, [allowed, locale, user?.id]);

  if (!allowed || status === "loading") return null;

  if (status === "not-configured") {
    if (user?.role !== "platform-admin") return null;
    return (
      <div className="push-control-wrap">
        <span className="push-status-pill muted" title={text.notConfiguredHint}>
          <BellOff size={15} />
          {text.notConfigured}
        </span>
      </div>
    );
  }

  if (status === "unsupported") {
    return null;
  }

  async function handleToggle() {
    setNotice(null);
    let currentStatus = status;
    let currentPublicKey = publicKey;

    if (currentStatus === "error") {
      setBusy(true);
      const reloaded = await loadPushState();
      setBusy(false);
      if (!reloaded || reloaded.status === "error") {
        setNotice({ tone: "error", message: text.actionError });
        return;
      }
      currentStatus = reloaded.status;
      currentPublicKey = reloaded.publicKey;
      if (currentStatus === "not-configured" || currentStatus === "unsupported") {
        return;
      }
    }

    if (currentStatus === "ios-install") {
      setNotice({ tone: "info", message: text.iosInstallHint });
      return;
    }
    if (currentStatus === "denied") {
      setNotice({ tone: "error", message: text.deniedHint });
      return;
    }

    setBusy(true);
    try {
      if (currentStatus === "subscribed") {
        await unsubscribeFromPush();
        setStatus("idle");
        setNotice({ tone: "info", message: text.disabledSuccess });
      } else {
        const result = await subscribeToPush({
          publicKey: currentPublicKey,
          locale,
        });
        if (result.status === "subscribed") {
          setStatus("subscribed");
          setNotice({ tone: "success", message: text.enabledSuccess });
        } else if (result.status === "denied") {
          setStatus("denied");
          setNotice({ tone: "error", message: text.deniedHint });
        } else {
          setNotice({ tone: "info", message: text.permissionDismissed });
        }
      }
    } catch {
      setNotice({ tone: "error", message: text.actionError });
    } finally {
      setBusy(false);
    }
  }

  async function handleTest() {
    setNotice(null);
    setTesting(true);
    try {
      const result = await sendTestPushNotification();
      if (result?.delivered > 0) {
        setNotice({ tone: "success", message: text.testSent });
      } else {
        setNotice({ tone: "error", message: text.testNoDelivery });
      }
    } catch {
      setNotice({ tone: "error", message: text.actionError });
    } finally {
      setTesting(false);
    }
  }

  const isSubscribed = status === "subscribed";
  const isDenied = status === "denied";

  return (
    <div className="push-control-wrap">
      <div className="push-control-actions">
        <button
          type="button"
          className={`push-toggle-button ${isSubscribed ? "active" : ""} ${isDenied ? "blocked" : ""}`}
          onClick={handleToggle}
          disabled={busy}
        >
          {busy ? (
            <LoaderCircle size={15} className="spin" />
          ) : isSubscribed ? (
            <BellRing size={15} />
          ) : isDenied ? (
            <BellOff size={15} />
          ) : (
            <Bell size={15} />
          )}
          <span>
            {isSubscribed
              ? text.enabledLabel
              : isDenied
                ? text.blockedLabel
                : status === "ios-install"
                  ? text.iosInstallLabel
                  : text.enableLabel}
          </span>
        </button>

        {isSubscribed && (
          <button
            type="button"
            className="push-test-button"
            onClick={handleTest}
            disabled={testing || busy}
            title={text.testButtonTitle}
          >
            {testing ? (
              <LoaderCircle size={14} className="spin" />
            ) : (
              <Send size={14} />
            )}
            <span>{text.testButton}</span>
          </button>
        )}
      </div>

      {notice && (
        <p className={`push-notice ${notice.tone}`} role="status">
          {notice.message}
        </p>
      )}
    </div>
  );
}
