import test from "node:test";
import assert from "node:assert/strict";
import { generateVAPIDKeys } from "web-push";
import { createApp } from "../../app.js";
import { ApiError } from "../identity/identity.errors.js";
import { createNotificationsService } from "./notifications.service.js";
import { createNotificationsRouter } from "./notifications.routes.js";

const KEYS = generateVAPIDKeys();
const SAMPLE_P256DH = "B" + "a".repeat(86);
const SAMPLE_AUTH = "A".repeat(22);

async function withNotificationsServer(run) {
  const subscriptions = [];
  const users = new Map([
    [
      "sales-token",
      {
        id: "10000000-0000-4000-8000-000000000003",
        displayName: "Sales Rep",
        role: "sales-employee",
        isActive: true,
      },
    ],
    [
      "marketing-token",
      {
        id: "10000000-0000-4000-8000-000000000005",
        displayName: "Marketing",
        role: "marketing-manager",
        isActive: true,
      },
    ],
  ]);

  const identityService = {
    async authenticate(token) {
      const user = users.get(token);
      if (!user) {
        throw new ApiError(401, "UNAUTHENTICATED", "Sign in is required.");
      }
      return { user };
    },
  };

  const repository = {
    async upsertSubscription(values) {
      const existing = subscriptions.find(
        (item) => item.endpoint === values.endpoint,
      );
      if (existing) return Object.assign(existing, values);
      subscriptions.push(values);
      return values;
    },
    async deleteByUserAndEndpoint(userId, endpoint) {
      const index = subscriptions.findIndex(
        (item) => item.userId === userId && item.endpoint === endpoint,
      );
      if (index >= 0) subscriptions.splice(index, 1);
    },
    async deleteByIds() {
      return 0;
    },
    async countForUser(userId) {
      return subscriptions.filter((item) => item.userId === userId).length;
    },
    async findActiveByUserId(userId) {
      return subscriptions.filter((item) => item.userId === userId);
    },
    async findActiveByRoles() {
      return subscriptions;
    },
  };

  const notificationsService = createNotificationsService(repository, {
    vapidPublicKey: KEYS.publicKey,
    vapidPrivateKey: KEYS.privateKey,
    vapidSubject: "mailto:ops@thesoftwareguys.tech",
    sendPush: async () => {},
  });
  const notificationsRouter = createNotificationsRouter(
    notificationsService,
    identityService,
    { cookieName: "tsg_session" },
  );

  const app = createApp({
    webOrigin: "http://localhost:3000",
    checkDatabase: async () => {},
    notificationsRouter,
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

test("notifications routes enforce auth, role restrictions, and origin checks", async () => {
  await withNotificationsServer(async (url) => {
    const unauth = await fetch(`${url}/api/v1/notifications/config`);
    assert.equal(unauth.status, 401);

    const marketingRes = await fetch(`${url}/api/v1/notifications/config`, {
      headers: { Cookie: "tsg_session=marketing-token" },
    });
    assert.equal(marketingRes.status, 403);

    const configRes = await fetch(`${url}/api/v1/notifications/config`, {
      headers: { Cookie: "tsg_session=sales-token" },
    });
    assert.equal(configRes.status, 200);
    const configBody = await configRes.json();
    assert.equal(configBody.data.enabled, true);
    assert.equal(configBody.data.publicKey, KEYS.publicKey);

    const foreignOrigin = await fetch(
      `${url}/api/v1/notifications/subscriptions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: "tsg_session=sales-token",
          Origin: "https://evil.example",
        },
        body: JSON.stringify({
          endpoint: "https://fcm.googleapis.com/fcm/send/abc",
          keys: { p256dh: SAMPLE_P256DH, auth: SAMPLE_AUTH },
          locale: "en",
        }),
      },
    );
    assert.equal(foreignOrigin.status, 403);

    const subscribeRes = await fetch(
      `${url}/api/v1/notifications/subscriptions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: "tsg_session=sales-token",
          Origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          endpoint: "https://fcm.googleapis.com/fcm/send/abc",
          keys: { p256dh: SAMPLE_P256DH, auth: SAMPLE_AUTH },
          locale: "ar",
        }),
      },
    );
    assert.equal(subscribeRes.status, 201);

    const testRes = await fetch(`${url}/api/v1/notifications/test`, {
      method: "POST",
      headers: {
        Cookie: "tsg_session=sales-token",
        Origin: "http://localhost:3000",
      },
    });
    assert.equal(testRes.status, 200);
    assert.equal((await testRes.json()).data.delivered, 1);

    const deleteRes = await fetch(
      `${url}/api/v1/notifications/subscriptions`,
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Cookie: "tsg_session=sales-token",
          Origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          endpoint: "https://fcm.googleapis.com/fcm/send/abc",
        }),
      },
    );
    assert.equal(deleteRes.status, 204);
  });
});
