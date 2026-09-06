import { v2 as cloudinary } from "cloudinary";

const mimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function credentials(cloudinaryUrl) {
  const value = new URL(cloudinaryUrl);
  if (value.protocol !== "cloudinary:" || !value.hostname || !value.username || !value.password) {
    throw new Error("CLOUDINARY_URL must contain a cloud name, API key, and API secret.");
  }
  return {
    cloud_name: value.hostname,
    api_key: decodeURIComponent(value.username),
    api_secret: decodeURIComponent(value.password),
    secure: true,
  };
}

export function createCloudinaryProjectStorage({ cloudinaryUrl, folder = "softwareguys/projects", client = cloudinary }) {
  client.config(credentials(cloudinaryUrl));
  return {
    accepts(mimeType) { return mimeTypes.has(mimeType); },
    save(buffer) {
      return new Promise((resolve, reject) => {
        const stream = client.uploader.upload_stream({
          resource_type: "image",
          folder,
          unique_filename: true,
          overwrite: false,
        }, (error, result) => {
          if (error) return reject(error);
          return resolve({ storageKey: result.public_id, url: result.secure_url });
        });
        stream.end(buffer);
      });
    },
    url(storageKey) {
      return client.url(storageKey, {
        secure: true,
        fetch_format: "auto",
        quality: "auto",
      });
    },
    async remove(storageKey) {
      await client.uploader.destroy(storageKey, { resource_type: "image", invalidate: true });
    },
  };
}

