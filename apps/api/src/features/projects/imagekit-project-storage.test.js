import test from "node:test";
import assert from "node:assert/strict";
import { createImageKitProjectStorage } from "./imagekit-project-storage.js";

test("ImageKit storage validates configuration, uploads files, generates URLs, and deletes files", async () => {
  assert.throws(
    () => createImageKitProjectStorage({ publicKey: "", privateKey: "priv", urlEndpoint: "https://ik.imagekit.io/test" }),
    /ImageKit storage requires publicKey, privateKey, and urlEndpoint/,
  );

  const calls = [];
  const mockClient = {
    async upload(options) {
      calls.push(["upload", options]);
      return {
        fileId: "654321abcdef",
        name: options.fileName,
        filePath: `${options.folder}/${options.fileName}`,
        url: `https://ik.imagekit.io/test${options.folder}/${options.fileName}`,
      };
    },
    url(options) {
      calls.push(["url", options]);
      return `https://ik.imagekit.io/test/tr:q-auto${options.path}`;
    },
    async deleteFile(fileId) {
      calls.push(["deleteFile", fileId]);
      return { status: "deleted" };
    },
  };

  const storage = createImageKitProjectStorage({
    publicKey: "test-pub",
    privateKey: "test-priv",
    urlEndpoint: "https://ik.imagekit.io/test",
    folder: "softwareguys/projects",
    client: mockClient,
  });

  assert.equal(storage.accepts("image/webp"), true);
  assert.equal(storage.accepts("image/jpeg"), true);
  assert.equal(storage.accepts("image/png"), true);
  assert.equal(storage.accepts("image/svg+xml"), false);

  const buffer = Buffer.from("fake-image-bytes");
  const result = await storage.save(buffer, "image/webp");

  assert.ok(result.storageKey.startsWith("654321abcdef::/softwareguys/projects/"));
  assert.ok(result.url.includes("https://ik.imagekit.io/test/softwareguys/projects/"));

  const generatedUrl = storage.url(result.storageKey);
  assert.ok(generatedUrl.includes("tr:q-auto"));
  assert.ok(generatedUrl.includes("/softwareguys/projects/"));

  await storage.remove(result.storageKey);
  const deleteCall = calls.find((c) => c[0] === "deleteFile");
  assert.ok(deleteCall);
  assert.equal(deleteCall[1], "654321abcdef");

  // Video support: uploads into /videos subfolder and serves URL without image-only transforms
  assert.equal(storage.acceptsVideo("video/mp4"), true);
  assert.equal(storage.acceptsVideo("video/webm"), true);
  assert.equal(storage.acceptsVideo("image/png"), false);
  const videoResult = await storage.save(Buffer.from("fake-mp4-bytes"), "video/mp4");
  assert.ok(videoResult.storageKey.includes("/softwareguys/projects/videos/"));
  const urlCallsBefore = calls.length;
  storage.url(videoResult.storageKey);
  const lastUrlCall = calls[urlCallsBefore];
  assert.equal(lastUrlCall[0], "url");
  assert.equal(lastUrlCall[1].transformation, undefined);
});
