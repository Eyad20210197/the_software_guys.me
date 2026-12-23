self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }

  const title = payload.title || "The Software Guys";
  const locale = payload.locale === "ar" ? "ar" : "en";
  const url =
    typeof payload.url === "string" && payload.url.startsWith("/")
      ? payload.url
      : `/${locale}/staff#sales`;

  const options = {
    body: payload.body || "You have a new sales update.",
    icon: "/assets/tsg-icon-192.png",
    badge: "/assets/tsg-icon-192.png",
    tag: payload.tag || "tsg-sales-alert",
    renotify: true,
    dir: payload.dir === "rtl" || locale === "ar" ? "rtl" : "ltr",
    lang: locale,
    data: { url },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = event.notification.data?.url || "/en/staff#sales";
  const targetUrl = new URL(rawUrl, self.location.origin);
  if (targetUrl.origin !== self.location.origin) {
    return;
  }

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(async (windowClients) => {
        for (const client of windowClients) {
          if (new URL(client.url).origin === self.location.origin) {
            if ("navigate" in client) {
              try {
                await client.navigate(targetUrl.href);
              } catch {
                // Focus the existing tab even if navigation is blocked.
              }
            }
            if ("focus" in client) {
              return client.focus();
            }
          }
        }
        return self.clients.openWindow(targetUrl.href);
      }),
  );
});
