import { randomUUID } from "node:crypto";
import { ApiError } from "../identity/identity.errors.js";

const BRAND_ROLES = new Set(["platform-admin", "marketing-manager"]);

function assertCanManage(actor) {
  if (!actor || !BRAND_ROLES.has(actor.role)) {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "You do not have permission to manage brands.",
    );
  }
}

function brandResponse(brand, storage, isStaff = false) {
  const logo = brand.logoStorageKey ? storage.url(brand.logoStorageKey) : "";
  return {
    id: brand.id,
    name: brand.name,
    industry: brand.industry || "",
    href: brand.websiteUrl || "",
    logo,
    sortOrder: brand.sortOrder,
    ...(isStaff
      ? {
          isPublished: Boolean(brand.isPublished),
          logoMimeType: brand.logoMimeType || "",
          logoByteSize: brand.logoByteSize || 0,
        }
      : {}),
  };
}

export function createBrandsService(repository, identityService, storage) {
  async function loadManaged(actor, brandId, options = {}) {
    assertCanManage(actor);
    const brand = await repository.findById(brandId, options);
    if (!brand) {
      throw new ApiError(404, "BRAND_NOT_FOUND", "Brand was not found.");
    }
    return brand;
  }

  return {
    async listPublic() {
      const items = await repository.listPublished();
      return items.map((brand) => brandResponse(brand, storage, false));
    },

    async listStaff(actor) {
      assertCanManage(actor);
      const items = await repository.listAll();
      return items.map((brand) => brandResponse(brand, storage, true));
    },

    async create(actor, input, context = {}) {
      assertCanManage(actor);
      const brandId = randomUUID();
      await repository.transaction(async (transaction) => {
        const sortOrder =
          typeof input.sortOrder === "number"
            ? input.sortOrder
            : await repository.nextSortOrder({ transaction });
        await repository.createBrand(
          {
            id: brandId,
            name: input.name,
            industry: input.industry || "",
            websiteUrl: input.href || "",
            sortOrder,
            isPublished: input.isPublished ?? true,
            createdByUserId: actor.id,
            updatedByUserId: actor.id,
          },
          { transaction },
        );
        await identityService.recordAudit(
          actor,
          { action: "brand.created", entityType: "brand", entityId: brandId },
          context,
          { transaction },
        );
      });
      return brandResponse(await repository.findById(brandId), storage, true);
    },

    async update(actor, brandId, input, context = {}) {
      assertCanManage(actor);
      await repository.transaction(async (transaction) => {
        const brand = await loadManaged(actor, brandId, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        await repository.updateBrand(
          brand,
          {
            name: input.name,
            industry: input.industry ?? brand.industry ?? "",
            websiteUrl: input.href ?? brand.websiteUrl ?? "",
            isPublished: input.isPublished ?? brand.isPublished,
            ...(typeof input.sortOrder === "number"
              ? { sortOrder: input.sortOrder }
              : {}),
            updatedByUserId: actor.id,
          },
          { transaction },
        );
        await identityService.recordAudit(
          actor,
          { action: "brand.updated", entityType: "brand", entityId: brandId },
          context,
          { transaction },
        );
      });
      return brandResponse(await repository.findById(brandId), storage, true);
    },

    async setLogo(actor, brandId, file, context = {}) {
      const existing = await loadManaged(actor, brandId);
      const accepts = storage.acceptsLogo || storage.accepts;
      if (!file || !accepts?.(file.mimetype)) {
        throw new ApiError(
          422,
          "INVALID_MEDIA",
          "Upload a PNG, SVG, WebP, or JPEG logo image.",
        );
      }
      const previousKey = existing.logoStorageKey || "";
      const stored = await storage.save(file.buffer, file.mimetype, {
        subfolder: "brands",
      });
      try {
        await repository.transaction(async (transaction) => {
          const brand = await loadManaged(actor, brandId, {
            transaction,
            lock: transaction.LOCK?.UPDATE,
          });
          await repository.updateBrand(
            brand,
            {
              logoStorageKey: stored.storageKey,
              logoMimeType: file.mimetype,
              logoByteSize: file.size,
              updatedByUserId: actor.id,
            },
            { transaction },
          );
          await identityService.recordAudit(
            actor,
            {
              action: "brand-logo.uploaded",
              entityType: "brand",
              entityId: brandId,
            },
            context,
            { transaction },
          );
        });
      } catch (error) {
        await storage.remove(stored.storageKey).catch(() => {});
        throw error;
      }
      if (previousKey && previousKey !== stored.storageKey) {
        await storage.remove(previousKey).catch(() => {});
      }
      return brandResponse(await repository.findById(brandId), storage, true);
    },

    async removeLogo(actor, brandId, context = {}) {
      const existing = await loadManaged(actor, brandId);
      const previousKey = existing.logoStorageKey || "";
      await repository.transaction(async (transaction) => {
        const brand = await loadManaged(actor, brandId, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        await repository.updateBrand(
          brand,
          {
            logoStorageKey: "",
            logoMimeType: "",
            logoByteSize: 0,
            updatedByUserId: actor.id,
          },
          { transaction },
        );
        await identityService.recordAudit(
          actor,
          {
            action: "brand-logo.removed",
            entityType: "brand",
            entityId: brandId,
          },
          context,
          { transaction },
        );
      });
      if (previousKey) {
        await storage.remove(previousKey).catch(() => {});
      }
      return brandResponse(await repository.findById(brandId), storage, true);
    },

    async reorder(actor, brandIds, context = {}) {
      assertCanManage(actor);
      await repository.transaction(async (transaction) => {
        const all = await repository.listAll();
        const existingIds = all.map((b) => b.id);
        if (
          brandIds.length !== existingIds.length ||
          brandIds.some((id) => !existingIds.includes(id))
        ) {
          throw new ApiError(
            422,
            "INVALID_BRAND_ORDER",
            "The brand order must include every brand once.",
          );
        }
        for (const [position, id] of brandIds.entries()) {
          const brand = all.find((item) => item.id === id);
          await repository.updateBrand(
            brand,
            { sortOrder: position, updatedByUserId: actor.id },
            { transaction },
          );
        }
        await identityService.recordAudit(
          actor,
          {
            action: "brand.reordered",
            entityType: "brand",
            entityId: brandIds[0] || "brands",
          },
          context,
          { transaction },
        );
      });
      return this.listStaff(actor);
    },

    async remove(actor, brandId, context = {}) {
      const existing = await loadManaged(actor, brandId);
      const previousKey = existing.logoStorageKey || "";
      await repository.transaction(async (transaction) => {
        const brand = await loadManaged(actor, brandId, {
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        await repository.deleteBrand(brand, { transaction });
        await identityService.recordAudit(
          actor,
          { action: "brand.deleted", entityType: "brand", entityId: brandId },
          context,
          { transaction },
        );
      });
      if (previousKey) {
        await storage.remove(previousKey).catch(() => {});
      }
    },
  };
}
