import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../../app.js";
import { createProjectsRouter } from "./projects.routes.js";

async function withProjectsServer(service, run) {
  const identityService = {
    async authenticate(token) {
      if (token !== "admin-token") return null;
      return { user: { id: "admin-1", role: "platform-admin" } };
    },
  };
  const router = createProjectsRouter(service, identityService, {
    cookieName: "tsg_session",
  });
  const app = createApp({
    webOrigin: "http://localhost:3000",
    checkDatabase: async () => {},
    projectsRouter: router,
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    await run("http://127.0.0.1:" + server.address().port);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

test("public projects endpoint defaults to English when locale is omitted", async () => {
  let requestedLocale = null;
  await withProjectsServer(
    {
      async listPublic(locale) {
        requestedLocale = locale;
        return [];
      },
    },
    async (url) => {
      const response = await fetch(`${url}/api/v1/projects`);
      assert.equal(response.status, 200);
      assert.equal(requestedLocale, "en");
    },
  );
});

test("staff project creation validates showcase metadata and rejects unsafe URLs", async () => {
  let capturedInput = null;
  await withProjectsServer(
    {
      async create(actor, input) {
        capturedInput = input;
        return { id: "proj-1", ...input };
      },
    },
    async (url) => {
      const basePayload = {
        slug: "cairo-roasters",
        developmentStatus: "completed",
        isFeatured: true,
        clientName: "Cairo Roasters",
        clientIndustry: "Food & Beverage",
        liveUrl: "https://cairoroasters.example.com",
        presentationUrl: "https://docs.google.com/presentation/d/demo/embed",
        services: ["Online Store", "Branch Inventory"],
        technologies: [],
        translations: {
          en: {
            title: "Cairo Roasters Store",
            summary: "Online ordering and branch inventory.",
            challenge: "Orders arrived over scattered WhatsApp threads.",
            solution: "Unified web store and branch order dashboard.",
            outcome: "Faster dispatch across 4 branches.",
            seoTitle: "Cairo Roasters",
            seoDescription: "Online ordering and inventory platform.",
          },
          ar: {
            title: "متجر كايرو روسترز",
            summary: "متجر إلكتروني وإدارة مخزون الفروع.",
            challenge: "الطلبات كانت بتضيع بين رسائل واتساب.",
            solution: "متجر موحد ولوحة إدارة للطلبات والمخزون.",
            outcome: "تجهيز أسرع للطلبات في 4 فروع.",
            seoTitle: "كايرو روسترز",
            seoDescription: "منصة طلبات وإدارة مخزون.",
          },
        },
      };

      const okRes = await fetch(`${url}/api/v1/staff/projects`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: "tsg_session=admin-token",
        },
        body: JSON.stringify(basePayload),
      });
      assert.equal(okRes.status, 201);
      assert.equal(capturedInput.clientName, "Cairo Roasters");
      assert.equal(capturedInput.liveUrl, "https://cairoroasters.example.com");
      assert.equal(
        capturedInput.presentationUrl,
        "https://docs.google.com/presentation/d/demo/embed",
      );

      const badRes = await fetch(`${url}/api/v1/staff/projects`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: "tsg_session=admin-token",
        },
        body: JSON.stringify({
          ...basePayload,
          liveUrl: "javascript:alert(1)",
        }),
      });
      assert.equal(badRes.status, 422);
      const body = await badRes.json();
      assert.equal(body.error.code, "VALIDATION_ERROR");
      assert.equal(body.error.issues[0].path, "liveUrl");
    },
  );
});
