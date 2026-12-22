import test from "node:test";
import assert from "node:assert/strict";
import { createBrandsService } from "./brands.service.js";

function record(values) {
  return {
    ...values,
    async update(changes) {
      Object.assign(this, changes);
      return this;
    },
    async destroy() {
      this._deleted = true;
    },
  };
}

test("only platform administrators and marketing managers can manage brands", async () => {
  const store = [];
  const repo = {
    async transaction(cb) {
      return cb({ LOCK: { UPDATE: "UPDATE" } });
    },
    async listAll() {
      return store;
    },
    async listPublished() {
      return store.filter((b) => b.isPublished);
    },
    async findById(id) {
      return store.find((b) => b.id === id) || null;
    },
    async nextSortOrder() {
      return store.length;
    },
    async createBrand(values) {
      const item = record(values);
      store.push(item);
      return item;
    },
    async updateBrand(item, changes) {
      return item.update(changes);
    },
    async deleteBrand(item) {
      const idx = store.indexOf(item);
      if (idx >= 0) store.splice(idx, 1);
      return item.destroy();
    },
  };
  const removed = [];
  const storage = {
    acceptsLogo(mime) {
      return mime === "image/png" || mime === "image/svg+xml";
    },
    async save() {
      return { storageKey: "brands/logo.svg", url: "http://localhost/media/brands/logo.svg" };
    },
    url(key) {
      return `http://localhost/media/${key}`;
    },
    async remove(key) {
      removed.push(key);
    },
  };
  const identity = { events: [], async recordAudit(actor, event) { this.events.push({ actor, event }); } };
  const service = createBrandsService(repo, identity, storage);
  const admin = { id: "admin-1", role: "platform-admin" };

  for (const role of ["sales-manager", "sales-employee"]) {
    await assert.rejects(
      () => service.listStaff({ id: role, role }),
      (error) => error.code === "FORBIDDEN",
    );
  }

  const created = await service.create(admin, {
    name: "Cairo Roasters",
    industry: "Food & Beverage",
    href: "https://cairoroasters.example.com",
    isPublished: true,
  });
  assert.equal(created.name, "Cairo Roasters");

  const withLogo = await service.setLogo(admin, created.id, {
    buffer: Buffer.from("<svg/>"),
    mimetype: "image/svg+xml",
    size: 6,
  });
  assert.equal(withLogo.logo, "http://localhost/media/brands/logo.svg");

  const pub = await service.listPublic();
  assert.equal(pub.length, 1);
  assert.equal(pub[0].logo, "http://localhost/media/brands/logo.svg");
  assert.equal(pub[0].isPublished, undefined);

  await service.remove(admin, created.id);
  assert.deepEqual(removed, ["brands/logo.svg"]);
  assert.equal((await service.listPublic()).length, 0);
});
