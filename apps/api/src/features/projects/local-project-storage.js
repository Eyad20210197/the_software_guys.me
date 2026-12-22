import path from "node:path";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const imageExtensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};
const logoExtensions = {
  ...imageExtensions,
  "image/svg+xml": ".svg",
};
const videoExtensions = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
};
const allExtensions = { ...logoExtensions, ...videoExtensions };

export function createLocalProjectStorage({ rootDirectory, publicApiUrl }) {
  return {
    accepts(mimeType) {
      return Object.hasOwn(imageExtensions, mimeType);
    },
    acceptsLogo(mimeType) {
      return Object.hasOwn(logoExtensions, mimeType);
    },
    acceptsVideo(mimeType) {
      return Object.hasOwn(videoExtensions, mimeType);
    },
    async save(buffer, mimeType) {
      await mkdir(rootDirectory, { recursive: true });
      const ext = allExtensions[mimeType];
      if (!ext) throw new Error(`Unsupported media type: ${mimeType}`);
      const storageKey = `${randomUUID()}${ext}`;
      await writeFile(path.join(rootDirectory, storageKey), buffer, {
        flag: "wx",
      });
      return { storageKey, url: `${publicApiUrl}/media/projects/${storageKey}` };
    },
    url(storageKey) {
      return `${publicApiUrl}/media/projects/${storageKey}`;
    },
    async remove(storageKey) {
      await unlink(path.join(rootDirectory, path.basename(storageKey))).catch(
        (error) => {
          if (error.code !== "ENOENT") throw error;
        },
      );
    },
  };
}
