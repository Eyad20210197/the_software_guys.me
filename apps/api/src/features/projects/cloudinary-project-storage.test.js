import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { createCloudinaryProjectStorage } from "./cloudinary-project-storage.js";

test("Cloudinary storage uploads privately signed by the API and serves optimized CDN URLs", async () => {
  const calls = [];
  const client = {
    config(value) { calls.push(["config", value]); },
    url(key, options) { calls.push(["url", key, options]); return `https://cdn.example/${key}`; },
    uploader: {
      upload_stream(options, callback) {
        calls.push(["upload", options]);
        const stream = new EventEmitter();
        stream.end = (buffer) => { calls.push(["bytes", buffer.length]); callback(null, { public_id: "softwareguys/projects/asset", secure_url: "https://cdn.example/asset" }); };
        return stream;
      },
      async destroy(key, options) { calls.push(["destroy", key, options]); },
    },
  };
  const storage = createCloudinaryProjectStorage({ cloudinaryUrl: "cloudinary://key:secret@demo", client });
  assert.equal(storage.accepts("image/webp"), true);
  assert.equal(storage.accepts("image/svg+xml"), false);
  assert.deepEqual(await storage.save(Buffer.from("image")), { storageKey: "softwareguys/projects/asset", url: "https://cdn.example/asset" });
  assert.equal(storage.url("softwareguys/projects/asset"), "https://cdn.example/softwareguys/projects/asset");
  await storage.remove("softwareguys/projects/asset");
  assert.equal(calls.find((call) => call[0] === "url")[2].quality, "auto");
  assert.equal(calls.find((call) => call[0] === "destroy")[2].invalidate, true);
});

