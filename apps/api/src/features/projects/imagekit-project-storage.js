import ImageKit from "imagekit";
import { createHash, randomUUID } from "node:crypto";

const mimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const extensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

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
      return mimeTypes.has(mimeType);
    },
    async save(buffer, mimeType) {
      const ext = extensions[mimeType] || ".jpg";
      const hash = createHash("sha256").update(buffer).digest("hex").slice(0, 32);
      const fileName = `${hash}${ext}`;
      const response = await ik.upload({
        file: buffer,
        fileName,
        folder: normalizedFolder,
        useUniqueFileName: false,
      });
      const filePath = normalizePath(
        response.filePath || `${normalizedFolder}/${response.name || fileName}`,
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
