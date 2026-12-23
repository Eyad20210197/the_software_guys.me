import test from "node:test";
import assert from "node:assert/strict";
import { generateVAPIDKeys } from "web-push";
import {
  createNotificationsService,
  isSafePushEndpoint,
} from "./notifications.service.js";

const KEYS = generateVAPIDKeys();
const SAMPLE_P256DH = "B" + "a".repeat(86);
const SAMPLE_AUTH = "A".repeat(22);

function createMemoryRepository(initialUsers = []) {
  const users = new Map(initialUsers.map((user) => [user.id, { ...user }]));
  const subscriptions = [];

  return {
    users,
    subscriptions,
    async upsertSubscription(values) {
      const existing = subscriptions.find(
        (item) => item.endpoint === values.endpoint,
      );
      if (existing) {
        Object.assign(existing, {
          userId: values.userId,
          p256dh: values.p256dh,
          auth: values.auth,
          locale: values.locale,
          userAgent: values.userAgent,
          lastSeenAt: values.lastSeenAt,
        });
        return existing;
      }
      const created = { ...values };
      subscriptions.push(created);
      return created;
    },
    async deleteByUserAndEndpoint(userId, endpoint) {
      const index = subscriptions.findIndex(
        (item) => item.userId === userId && item.endpoint === endpoint,
      );
      if (index >= 0) {
        subscriptions.splice(index, 1);
        return 1;
      }
      return 0;
    },
    async deleteByIds(ids) {
      const idSet = new Set(ids);
      let removed = 0;
      for (let index = subscriptions.length - 1; index >= 0; index -= 1) {
        if (idSet.has(subscriptions[index].id)) {
          subscriptions.splice(index, 1);
          removed += 1;
        }
      }
      return removed;
    },
    async countForUser(userId) {
      return subscriptions.filter((item) => item.userId === userId).length;
    },
    async findActiveByRoles(roles) {
      const roleSet = new Set(roles);
      return subscriptions.filter((item) => {
        const user = users.get(item.userId);
        return user?.isActive && roleSet.has(user.role);
      });
    },
    async findActiveByUserId(userId, allowedRoles) {
      const roleSet = new Set(allowedRoles);
      return subscriptions.filter((item) => {
        const user = users.get(item.userId);
        return item.userId === userId && user?.isActive && roleSet.has(user.role);
      });
    },
  };
}

const admin = {
  id: "10000000-0000-4000-8000-000000000001",
  displayName: "Admin",
  role: "platform-admin",
  isActive: true,
};
const manager = {
  id: "10000000-0000-4000-8000-000000000002",
  displayName: "Sales Lead",
  role: "sales-manager",
  isActive: true,
};
const employee = {
  id: "10000000-0000-4000-8000-000000000003",
  displayName: "Sales Rep",
  role: "sales-employee",
  isActive: true,
};
const inactiveManager = {
  id: "10000000-0000-4000-8000-000000000004",
  displayName: "Former Lead",
  role: "sales-manager",
  isActive: false,
};
const marketing = {
  id: "10000000-0000-4000-8000-000000000005",
  displayName: "Marketing",
  role: "marketing-manager",
  isActive: true,
};

function createSetup(options = {}) {
  const repository = createMemoryRepository([
    admin,
    manager,
    employee,
    inactiveManager,
    marketing,
  ]);
  const sent = [];
  const errors = [];
  const service = createNotificationsService(repository, {
    vapidPublicKey: KEYS.publicKey,
    vapidPrivateKey: KEYS.privateKey,
    vapidSubject: "mailto:ops@thesoftwareguys.tech",
    now: () => new Date("2026-12-23T12:00:00Z"),
    logger: { error: (entry) => errors.push(entry) },
    sendPush:
      options.sendPush ||
      (async (subscription, payload, pushOptions) => {
        sent.push({
          endpoint: subscription.endpoint,
          payload: JSON.parse(payload),
          options: pushOptions,
        });
      }),
    ...options,
  });
  return { repository, service, sent, errors };
}

test("only platform-admin, sales-manager, and sales-employee can access push notifications", async () => {
  const { service } = createSetup();
  for (const user of [admin, manager, employee]) {
    const config = await service.getClientConfig(user);
    assert.equal(config.enabled, true);
    assert.equal(config.publicKey, KEYS.publicKey);
  }
  await assert.rejects(
    () => service.getClientConfig(marketing),
    (error) => error.status === 403 && error.code === "FORBIDDEN",
  );
  await assert.rejects(
    () =>
      service.subscribe(marketing, {
        endpoint: "https://fcm.googleapis.com/fcm/send/marketing",
        keys: { p256dh: SAMPLE_P256DH, auth: SAMPLE_AUTH },
        locale: "en",
      }),
    (error) => error.status === 403 && error.code === "FORBIDDEN",
  );
  await assert.rejects(
    () => service.sendTestNotification(marketing),
    (error) => error.status === 403 && error.code === "FORBIDDEN",
  );
});

test("push endpoint validation blocks SSRF targets and accepts standard push gateways", () => {
  for (const valid of [
    "https://fcm.googleapis.com/fcm/send/abc123",
    "https://web.push.apple.com/QBS123",
    "https://updates.push.services.mozilla.com/wpush/v2/token",
    "https://wns2-bl2p.notify.windows.com/w/?token=xyz",
  ]) {
    assert.equal(isSafePushEndpoint(valid), true, valid);
  }
  for (const unsafe of [
    "http://fcm.googleapis.com/fcm/send/abc",
    "https://localhost/push",
    "https://127.0.0.1/push",
    "https://169.254.169.254/latest/meta-data/",
    "https://[::1]/push",
    "https://api:4000/api/v1/health",
    "https://postgres/secret",
    "https://internal.local/hook",
    "https://user:pass@fcm.googleapis.com/send/abc",
  ]) {
    assert.equal(isSafePushEndpoint(unsafe), false, unsafe);
  }
});

test("new inquiry alerts notify only active intake roles in their locale and skip spam", async () => {
  const { repository, service, sent } = createSetup();
  await service.subscribe(admin, {
    endpoint: "https://fcm.googleapis.com/fcm/send/admin-device",
    keys: { p256dh: SAMPLE_P256DH, auth: SAMPLE_AUTH },
    locale: "ar",
  });
  await service.subscribe(manager, {
    endpoint: "https://web.push.apple.com/manager-device",
    keys: { p256dh: SAMPLE_P256DH, auth: SAMPLE_AUTH },
    locale: "en",
  });
  await service.subscribe(employee, {
    endpoint: "https://updates.push.services.mozilla.com/wpush/v2/emp",
    keys: { p256dh: SAMPLE_P256DH, auth: SAMPLE_AUTH },
    locale: "en",
  });
  repository.subscriptions.push({
    id: "inactive-sub",
    userId: inactiveManager.id,
    endpoint: "https://fcm.googleapis.com/fcm/send/inactive",
    p256dh: SAMPLE_P256DH,
    auth: SAMPLE_AUTH,
    locale: "en",
  });

  const spamResult = await service.notifyNewInquiry({
    id: "inq-spam",
    projectType: "website",
    reviewStatus: "spam-review",
  });
  assert.equal(spamResult.attempted, 0);
  assert.equal(sent.length, 0);

  const result = await service.notifyNewInquiry({
    id: "inq-1",
    projectType: "web-app",
    reviewStatus: "new",
    email: "private@client.example",
    phone: "+201000000000",
  });
  assert.deepEqual(result, { attempted: 2, delivered: 2, removed: 0 });
  assert.equal(sent.length, 2);

  const arPush = sent.find((item) => item.endpoint.includes("admin-device"));
  const enPush = sent.find((item) => item.endpoint.includes("manager-device"));
  assert.equal(arPush.payload.url, "/ar/staff#customers");
  assert.equal(arPush.payload.dir, "rtl");
  assert.equal(enPush.payload.url, "/en/staff#customers");
  assert.equal(JSON.stringify(sent).includes("private@client.example"), false);
  assert.equal(JSON.stringify(sent).includes("+201000000000"), false);

  const callbackResult = await service.notifyNewInquiry({
    id: "cb-1",
    projectType: null,
    reviewStatus: "new",
    isQuickCallback: true,
  });
  assert.equal(callbackResult.delivered, 2);
  const enCallback = sent
    .slice(2)
    .find((item) => item.endpoint.includes("manager-device"));
  assert.equal(enCallback.payload.title, "Quick callback request");
  assert.equal(enCallback.payload.url, "/en/staff#customers");
});

test("assignment and follow-up alerts target only the owner and skip self-assignment", async () => {
  const { service, sent } = createSetup();
  await service.subscribe(employee, {
    endpoint: "https://fcm.googleapis.com/fcm/send/emp-device",
    keys: { p256dh: SAMPLE_P256DH, auth: SAMPLE_AUTH },
    locale: "en",
  });
  await service.subscribe(manager, {
    endpoint: "https://fcm.googleapis.com/fcm/send/mgr-device",
    keys: { p256dh: SAMPLE_P256DH, auth: SAMPLE_AUTH },
    locale: "en",
  });

  const selfAssigned = await service.notifyInquiryAssigned({
    inquiry: { id: "inq-1", projectType: "mobile-app" },
    assigneeId: manager.id,
    assignedBy: manager,
  });
  assert.equal(selfAssigned.attempted, 0);

  const assigned = await service.notifyInquiryAssigned({
    inquiry: { id: "inq-1", projectType: null },
    assigneeId: employee.id,
    assignedBy: manager,
  });
  assert.equal(assigned.delivered, 1);
  assert.equal(sent[0].endpoint.includes("emp-device"), true);
  assert.equal(sent[0].payload.url, "/en/staff#customers");
  assert.match(sent[0].payload.body, /lead/);

  const bulkAssigned = await service.notifyLeadsAssignedBulk({
    count: 5,
    assigneeId: employee.id,
    assignedBy: manager,
  });
  assert.equal(bulkAssigned.delivered, 1);
  assert.match(sent[1].payload.body, /5 customers/);
  assert.equal(sent[1].payload.url, "/en/staff#customers");

  const reminder = await service.notifyFollowUpReminder({
    id: "fu-1",
    ownerId: employee.id,
    kind: "call",
    dueAt: new Date("2026-12-23T12:05:00Z"),
  });
  assert.equal(reminder.delivered, 1);
  assert.equal(sent[2].payload.tag, "follow-up-fu-1");
  assert.equal(sent[2].payload.url, "/en/staff#sales");
});

test("expired push endpoints (404/410) are pruned while transient failures keep subscriptions", async () => {
  const { repository, service, errors } = createSetup({
    sendPush: async (subscription) => {
      if (subscription.endpoint.includes("gone")) {
        const error = new Error("Gone");
        error.statusCode = 410;
        throw error;
      }
      if (subscription.endpoint.includes("flaky")) {
        const error = new Error("Service Unavailable");
        error.statusCode = 503;
        throw error;
      }
    },
  });

  await service.subscribe(employee, {
    endpoint: "https://fcm.googleapis.com/fcm/send/gone-device",
    keys: { p256dh: SAMPLE_P256DH, auth: SAMPLE_AUTH },
    locale: "en",
  });
  await service.subscribe(employee, {
    endpoint: "https://fcm.googleapis.com/fcm/send/flaky-device",
    keys: { p256dh: SAMPLE_P256DH, auth: SAMPLE_AUTH },
    locale: "en",
  });
  await service.subscribe(employee, {
    endpoint: "https://fcm.googleapis.com/fcm/send/healthy-device",
    keys: { p256dh: SAMPLE_P256DH, auth: SAMPLE_AUTH },
    locale: "en",
  });

  const result = await service.sendTestNotification(employee);
  assert.deepEqual(result, { attempted: 3, delivered: 1, removed: 1 });
  assert.equal(errors.length, 1);
  assert.deepEqual(
    repository.subscriptions.map((sub) => sub.endpoint),
    [
      "https://fcm.googleapis.com/fcm/send/flaky-device",
      "https://fcm.googleapis.com/fcm/send/healthy-device",
    ],
  );
});

test("re-subscribing the same endpoint reassigns ownership on shared devices", async () => {
  const { repository, service } = createSetup();
  const endpoint = "https://fcm.googleapis.com/fcm/send/shared-laptop";
  await service.subscribe(manager, {
    endpoint,
    keys: { p256dh: SAMPLE_P256DH, auth: SAMPLE_AUTH },
    locale: "en",
  });
  await service.subscribe(employee, {
    endpoint,
    keys: { p256dh: SAMPLE_P256DH, auth: SAMPLE_AUTH },
    locale: "ar",
  });
  assert.equal(repository.subscriptions.length, 1);
  assert.equal(repository.subscriptions[0].userId, employee.id);
  assert.equal(repository.subscriptions[0].locale, "ar");
});
