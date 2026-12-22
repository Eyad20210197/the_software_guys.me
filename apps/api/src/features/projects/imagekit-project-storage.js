import ImageKit from "imagekit";
import { createHash } from "node:crypto";

const imageMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const logoMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
]);
const videoMimeTypes = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const extensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
};
const RAW_PASSTHROUGH_PATTERN = /\.(mp4|webm|mov|svg)$/i;

function normalizeFolder(folder) {
  if (!folder) return "/softwareguys/projects";
  return folder.startsWith("/") ? folder : `/${folder}`;
}

function normalizePath(filePath) {
  if (!filePath) return "/";
  return filePath.startsWith("/") ? filePath : `/${filePath}`;
}

export function createImageKitProjectStorage({
  publicKey,
  privateKey,
  urlEndpoint,
  folder = "/softwareguys/projects",
  client = null,
}) {
  if (!publicKey || !privateKey || !urlEndpoint) {
    throw new Error("ImageKit storage requires publicKey, privateKey, and urlEndpoint.");
  }
  const ik =
    client ||
    new ImageKit({
      publicKey,
      privateKey,
      urlEndpoint,
    });
  const normalizedFolder = normalizeFolder(folder);

  return {
    accepts(mimeType) {
      return imageMimeTypes.has(mimeType);
    },
    acceptsLogo(mimeType) {
      return logoMimeTypes.has(mimeType);
    },
    acceptsVideo(mimeType) {
      return videoMimeTypes.has(mimeType);
    },
    async save(buffer, mimeType, options = {}) {
      const ext = extensions[mimeType] || ".jpg";
      const isVideo = videoMimeTypes.has(mimeType);
      const hash = createHash("sha256").update(buffer).digest("hex").slice(0, 32);
      const fileName = `${hash}${ext}`;
      const subFolder = options.subfolder
        ? `${normalizedFolder}/${options.subfolder.replace(/^\/+|\/+$/g, "")}`
        : isVideo
          ? `${normalizedFolder}/videos`
          : normalizedFolder;
      const response = await ik.upload({
        file: buffer,
        fileName,
        folder: subFolder,
        useUniqueFileName: false,
      });
      const filePath = normalizePath(
        response.filePath || `${subFolder}/${response.name || fileName}`,
      );
      const storageKey = `${response.fileId}::${filePath}`;
      return {
        storageKey,
        url: response.url || ik.url({ path: filePath }),
      };
    },
    url(storageKey) {
      if (!storageKey) return "";
      if (
        storageKey.startsWith("http://") ||
        storageKey.startsWith("https://")
      ) {
        return storageKey;
      }
      const rawPath = storageKey.includes("::")
        ? storageKey.slice(storageKey.indexOf("::") + 2)
        : storageKey;
      const filePath = normalizePath(rawPath);
      if (RAW_PASSTHROUGH_PATTERN.test(filePath)) {
        return ik.url({ path: filePath });
      }
      return ik.url({
        path: filePath,
        transformation: [{ quality: "auto" }],
      });
    },
    async remove(storageKey) {
      if (!storageKey) return;
      const fileId = storageKey.includes("::")
        ? storageKey.split("::")[0]
        : storageKey;
      await ik.deleteFile(fileId);
    },
  };
}
