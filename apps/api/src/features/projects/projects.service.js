import { createHash, randomUUID } from 'node:crypto';
import { ApiError } from '../identity/identity.errors.js';

const CONTENT_ROLES = new Set(['platform-admin', 'marketing-manager']);
const REQUIRED_TRANSLATION_FIELDS = ['title', 'summary', 'challenge', 'solution', 'outcome'];

function assertCanManage(actor) {
  if (!actor || !CONTENT_ROLES.has(actor.role)) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to manage projects.');
  }
}

function mediaResponse(media, storage, locale) {
  return {
    id: media.id,
    url: storage.url(media.storageKey),
    mimeType: media.mimeType,
    byteSize: media.byteSize,
    alt: locale ? (locale === 'ar' ? media.altAr : media.altEn) : undefined,
    altAr: locale ? undefined : media.altAr,
    altEn: locale ? undefined : media.altEn,
    caption: locale ? (locale === 'ar' ? media.captionAr : media.captionEn) : undefined,
    captionAr: locale ? undefined : media.captionAr,
    captionEn: locale ? undefined : media.captionEn,
    attribution: media.attribution,
    position: media.position,
  };
}

function heroVideoResponse(project, storage) {
  if (!project.heroVideoStorageKey) return null;
  return {
    url: storage.url(project.heroVideoStorageKey),
    mimeType: project.heroVideoMimeType || 'video/mp4',
    byteSize: project.heroVideoByteSize || 0,
  };
}

function staffResponse(project, storage) {
  return {
    id: project.id,
    slug: project.slug,
    developmentStatus: project.developmentStatus,
    publicationStatus: project.publicationStatus,
    isFeatured: project.isFeatured,
    clientName: project.clientName || '',
    clientIndustry: project.clientIndustry || '',
    liveUrl: project.liveUrl || '',
    presentationUrl: project.presentationUrl || '',
    heroVideo: heroVideoResponse(project, storage),
    services: project.services || [],
    technologies: project.technologies || [],
    publishedAt: project.publishedAt,
    translations: Object.fromEntries(project.translations.map(item => [item.locale, {
      title: item.title, summary: item.summary, challenge: item.challenge, solution: item.solution,
      outcome: item.outcome, seoTitle: item.seoTitle, seoDescription: item.seoDescription,
    }])),
    media: [...project.media].sort((a, b) => a.position - b.position).map(item => mediaResponse(item, storage)),
  };
}

function publicResponse(project, storage) {
  const translation = project.translations[0];
  return {
    id: project.id,
    slug: project.slug,
    developmentStatus: project.developmentStatus,
    isFeatured: project.isFeatured,
    clientName: project.clientName || '',
    clientIndustry: project.clientIndustry || '',
    liveUrl: project.liveUrl || '',
    presentationUrl: project.presentationUrl || '',
    heroVideo: heroVideoResponse(project, storage),
    services: project.services || [],
    technologies: project.technologies || [],
    publishedAt: project.publishedAt,
    title: translation.title,
    summary: translation.summary,
    challenge: translation.challenge,
    solution: translation.solution,
    outcome: translation.outcome,
    seoTitle: translation.seoTitle,
    seoDescription: translation.seoDescription,
    media: [...project.media].sort((a, b) => a.position - b.position).map(item => mediaResponse(item, storage, translation.locale)),
  };
}

function publicationProblems(project) {
  const translations = Object.fromEntries(project.translations.map(item => [item.locale, item]));
  const problems = [];
  for (const locale of ['ar', 'en']) {
    if (!translations[locale]) {
      problems.push(`translations.${locale}`);
      continue;
    }
    for (const field of REQUIRED_TRANSLATION_FIELDS) {
      if (!translations[locale][field]?.trim()) problems.push(`translations.${locale}.${field}`);
    }
  }
  if (!project.media.length) problems.push('media');
  for (const media of project.media) {
    if (!media.altAr.trim()) problems.push(`media.${media.id}.altAr`);
    if (!media.altEn.trim()) problems.push(`media.${media.id}.altEn`);
  }
  return problems;
}

export function createProjectsService(repository, identityService, storage) {
  async function loadManaged(actor, projectId, options = {}) {
    assertCanManage(actor);
    const project = await repository.findProjectById(projectId, options);
    if (!project) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.');
    return project;
  }

  return {
    async listPublic(locale) { return (await repository.listPublishedProjects(locale)).map(project => publicResponse(project, storage)); },
    async getPublic(slug, locale) {
      const project = await repository.findPublishedProject(slug, locale);
      if (!project) throw new ApiError(404, 'PROJECT_NOT_FOUND', 'Project was not found.');
      return publicResponse(project, storage);
    },
    async resolvePublishedReference(slug) {
      if (!slug) return null;
      const project = await repository.findPublishedProjectReference(slug);
      return project ? { id: project.id, slug: project.slug } : null;
    },
    async listStaff(actor) { assertCanManage(actor); return (await repository.listProjects()).map(project => staffResponse(project, storage)); },
    async getStaff(actor, projectId) { return staffResponse(await loadManaged(actor, projectId), storage); },

    async create(actor, input, context = {}) {
      assertCanManage(actor);
      try {
        const projectId = randomUUID();
        await repository.transaction(async transaction => {
          await repository.createProject({
            id: projectId, slug: input.slug, developmentStatus: input.developmentStatus,
            publicationStatus: 'draft', isFeatured: input.isFeatured,
            clientName: input.clientName || '', clientIndustry: input.clientIndustry || '',
            liveUrl: input.liveUrl || '', presentationUrl: input.presentationUrl || '',
            services: input.services,
            technologies: input.technologies, createdByUserId: actor.id, updatedByUserId: actor.id,
          }, { transaction });
          for (const locale of ['ar', 'en']) {
            await repository.createTranslation({ id: randomUUID(), projectId, locale, ...input.translations[locale] }, { transaction });
          }
          await identityService.recordAudit(actor, { action: 'project.created', entityType: 'project', entityId: projectId }, context, { transaction });
        });
        return staffResponse(await repository.findProjectById(projectId), storage);
      } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') throw new ApiError(409, 'SLUG_EXISTS', 'That project slug is already in use.');
        throw error;
      }
    },

    async update(actor, projectId, input, context = {}) {
      assertCanManage(actor);
      try {
        await repository.transaction(async transaction => {
          const project = await loadManaged(actor, projectId, { transaction, lock: transaction.LOCK?.UPDATE });
          if (project.publicationStatus === 'archived') throw new ApiError(409, 'PROJECT_ARCHIVED', 'Restore the project before editing it.');
          await repository.updateProject(project, {
            slug: input.slug, developmentStatus: input.developmentStatus, isFeatured: input.isFeatured,
            clientName: input.clientName ?? project.clientName ?? '',
            clientIndustry: input.clientIndustry ?? project.clientIndustry ?? '',
            liveUrl: input.liveUrl ?? project.liveUrl ?? '',
            presentationUrl: input.presentationUrl ?? project.presentationUrl ?? '',
            services: input.services, technologies: input.technologies, updatedByUserId: actor.id,
          }, { transaction });
          for (const locale of ['ar', 'en']) await repository.upsertTranslation(projectId, locale, input.translations[locale], { transaction });
          await identityService.recordAudit(actor, { action: 'project.updated', entityType: 'project', entityId: projectId }, context, { transaction });
        });
        return staffResponse(await repository.findProjectById(projectId), storage);
      } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') throw new ApiError(409, 'SLUG_EXISTS', 'That project slug is already in use.');
        throw error;
      }
    },

    async publish(actor, projectId, context = {}) {
      return repository.transaction(async transaction => {
        const project = await loadManaged(actor, projectId, { transaction, lock: transaction.LOCK?.UPDATE });
        const problems = publicationProblems(project);
        if (problems.length) {
          const error = new ApiError(422, 'PROJECT_INCOMPLETE', 'Complete both languages and media accessibility before publishing.');
          error.issues = problems.map(path => ({ path, message: 'Required for publication.' }));
          throw error;
        }
        await repository.updateProject(project, { publicationStatus: 'published', publishedAt: new Date(), updatedByUserId: actor.id }, { transaction });
        await identityService.recordAudit(actor, { action: 'project.published', entityType: 'project', entityId: projectId }, context, { transaction });
        return staffResponse(project, storage);
      });
    },

    async changeLifecycle(actor, projectId, action, context = {}) {
      const states = { unpublish: 'draft', archive: 'archived', restore: 'draft' };
      const publicationStatus = states[action];
      if (!publicationStatus) throw new ApiError(400, 'INVALID_ACTION', 'Invalid project action.');
      return repository.transaction(async transaction => {
        const project = await loadManaged(actor, projectId, { transaction, lock: transaction.LOCK?.UPDATE });
        await repository.updateProject(project, { publicationStatus, publishedAt: publicationStatus === 'draft' ? null : project.publishedAt, updatedByUserId: actor.id }, { transaction });
        const auditActions = { unpublish: 'project.unpublished', archive: 'project.archived', restore: 'project.restored' };
        await identityService.recordAudit(actor, { action: auditActions[action], entityType: 'project', entityId: projectId }, context, { transaction });
        return staffResponse(project, storage);
      });
    },

    async addMedia(actor, projectId, input, file, context = {}) {
      const project = await loadManaged(actor, projectId);
      if (project.publicationStatus === 'archived') throw new ApiError(409, 'PROJECT_ARCHIVED', 'Restore the project before editing it.');
      if (!file || !storage.accepts(file.mimetype)) throw new ApiError(422, 'INVALID_MEDIA', 'Upload a JPEG, PNG, or WebP image.');

      const contentHash = createHash('sha256').update(file.buffer).digest('hex').slice(0, 32);
      const duplicate = project.media.find(
        item => !item.isArchived && item.byteSize === file.size && item.storageKey.includes(contentHash),
      );
      if (duplicate) {
        return mediaResponse(duplicate, storage);
      }

      const stored = await storage.save(file.buffer, file.mimetype);
      try {
        const media = await repository.transaction(async transaction => {
          const created = await repository.createMedia({
            id: randomUUID(), projectId, storageKey: stored.storageKey, mimeType: file.mimetype, byteSize: file.size,
            altAr: input.altAr, altEn: input.altEn, captionAr: input.captionAr, captionEn: input.captionEn,
            attribution: input.attribution, position: await repository.nextMediaPosition(projectId, { transaction }), isArchived: false,
          }, { transaction });
          await identityService.recordAudit(actor, { action: 'project-media.created', entityType: 'project-media', entityId: created.id, metadata: { projectId } }, context, { transaction });
          return created;
        });
        return mediaResponse(media, storage);
      } catch (error) {
        await storage.remove(stored.storageKey);
        throw error;
      }
    },

    async archiveMedia(actor, projectId, mediaId, context = {}) {
      await loadManaged(actor, projectId);
      return repository.transaction(async transaction => {
        const media = await repository.findMediaById(mediaId, { transaction, lock: transaction.LOCK?.UPDATE });
        if (!media || media.projectId !== projectId) throw new ApiError(404, 'MEDIA_NOT_FOUND', 'Project media was not found.');
        await repository.updateMedia(media, { isArchived: true }, { transaction });
        await identityService.recordAudit(actor, { action: 'project-media.archived', entityType: 'project-media', entityId: mediaId, metadata: { projectId } }, context, { transaction });
      });
    },

    async reorderMedia(actor, projectId, mediaIds, context = {}) {
      assertCanManage(actor);
      await repository.transaction(async transaction => {
        const project = await loadManaged(actor, projectId, { transaction, lock: transaction.LOCK?.UPDATE });
        const activeIds = project.media.map(media => media.id);
        if (mediaIds.length !== activeIds.length || mediaIds.some(id => !activeIds.includes(id))) {
          throw new ApiError(422, 'INVALID_MEDIA_ORDER', 'The media order must contain every active project image once.');
        }
        for (const [position, mediaId] of mediaIds.entries()) {
          const media = project.media.find(item => item.id === mediaId);
          await repository.updateMedia(media, { position }, { transaction });
        }
        await identityService.recordAudit(actor, { action: 'project-media.reordered', entityType: 'project', entityId: projectId }, context, { transaction });
      });
      return staffResponse(await repository.findProjectById(projectId), storage);
    },

    async setHeroVideo(actor, projectId, file, context = {}) {
      const existing = await loadManaged(actor, projectId);
      if (existing.publicationStatus === 'archived') {
        throw new ApiError(409, 'PROJECT_ARCHIVED', 'Restore the project before editing it.');
      }
      if (!file || !storage.acceptsVideo?.(file.mimetype)) {
        throw new ApiError(422, 'INVALID_VIDEO', 'Upload an MP4, WebM, or MOV video file.');
      }
      const previousKey = existing.heroVideoStorageKey || '';
      const stored = await storage.save(file.buffer, file.mimetype);
      try {
        await repository.transaction(async transaction => {
          const project = await loadManaged(actor, projectId, { transaction, lock: transaction.LOCK?.UPDATE });
          await repository.updateProject(project, {
            heroVideoStorageKey: stored.storageKey,
            heroVideoMimeType: file.mimetype,
            heroVideoByteSize: file.size,
            updatedByUserId: actor.id,
          }, { transaction });
          await identityService.recordAudit(actor, {
            action: 'project-hero-video.uploaded',
            entityType: 'project',
            entityId: projectId,
            metadata: { mimeType: file.mimetype, byteSize: file.size },
          }, context, { transaction });
        });
      } catch (error) {
        await storage.remove(stored.storageKey).catch(() => {});
        throw error;
      }
      if (previousKey && previousKey !== stored.storageKey) {
        await storage.remove(previousKey).catch(() => {});
      }
      return staffResponse(await repository.findProjectById(projectId), storage);
    },

    async removeHeroVideo(actor, projectId, context = {}) {
      const existing = await loadManaged(actor, projectId);
      if (existing.publicationStatus === 'archived') {
        throw new ApiError(409, 'PROJECT_ARCHIVED', 'Restore the project before editing it.');
      }
      const previousKey = existing.heroVideoStorageKey || '';
      await repository.transaction(async transaction => {
        const project = await loadManaged(actor, projectId, { transaction, lock: transaction.LOCK?.UPDATE });
        await repository.updateProject(project, {
          heroVideoStorageKey: '',
          heroVideoMimeType: '',
          heroVideoByteSize: 0,
          updatedByUserId: actor.id,
        }, { transaction });
        await identityService.recordAudit(actor, {
          action: 'project-hero-video.removed',
          entityType: 'project',
          entityId: projectId,
        }, context, { transaction });
      });
      if (previousKey) {
        await storage.remove(previousKey).catch(() => {});
      }
      return staffResponse(await repository.findProjectById(projectId), storage);
    },
  };
}
