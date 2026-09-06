import test from 'node:test';
import assert from 'node:assert/strict';
import { createProjectsService } from './projects.service.js';

function record(values) {
  return { ...values, async update(changes) { Object.assign(this, changes); return this; } };
}

function translation(locale, overrides = {}) {
  return record({ locale, title: 'Title', summary: 'Summary', challenge: 'Challenge', solution: 'Solution', outcome: 'Outcome', seoTitle: '', seoDescription: '', ...overrides });
}

function project(overrides = {}) {
  return record({
    id: '20000000-0000-4000-8000-000000000001', slug: 'sample-project', developmentStatus: 'completed',
    publicationStatus: 'draft', isFeatured: false, publishedAt: null,
    translations: [translation('ar'), translation('en')], media: [], ...overrides,
  });
}

function repositoryFor(item) {
  return {
    async transaction(callback) { return callback({ LOCK: { UPDATE: 'UPDATE' } }); },
    async findProjectById(id) { return id === item.id ? item : null; },
    async findPublishedProject(slug, locale) {
      if (item.slug !== slug || item.publicationStatus !== 'published') return null;
      return { ...item, translations: item.translations.filter(value => value.locale === locale) };
    },
    async listPublishedProjects(locale) {
      return item.publicationStatus === 'published' ? [{ ...item, translations: item.translations.filter(value => value.locale === locale) }] : [];
    },
    async listProjects() { return [item]; },
    async updateProject(value, changes) { return value.update(changes); },
  };
}

const admin = { id: 'admin-id', role: 'platform-admin' };
const storage = { url: key => `http://localhost/media/${key}` };
const identity = { events: [], async recordAudit(actor, event) { this.events.push({ actor, event }); } };

test('only platform administrators and marketing managers can manage projects', async () => {
  const service = createProjectsService(repositoryFor(project()), identity, storage);
  assert.equal((await service.listStaff(admin)).length, 1);
  assert.equal((await service.listStaff({ id: 'marketer', role: 'marketing-manager' })).length, 1);
  for (const role of ['sales-manager', 'sales-employee']) {
    await assert.rejects(() => service.listStaff({ id: role, role }), error => error.code === 'FORBIDDEN');
  }
});

test('publication requires complete bilingual copy and accessible media', async () => {
  const item = project({ translations: [translation('ar'), translation('en', { outcome: '' })] });
  const service = createProjectsService(repositoryFor(item), identity, storage);
  await assert.rejects(() => service.publish(admin, item.id), error => {
    assert.equal(error.code, 'PROJECT_INCOMPLETE');
    assert.deepEqual(error.issues.map(issue => issue.path), ['translations.en.outcome', 'media']);
    return true;
  });

  item.translations[1].outcome = 'Outcome';
  item.media.push(record({ id: 'media-id', storageKey: 'image.webp', mimeType: 'image/webp', byteSize: 20, altAr: 'وصف', altEn: 'Description', captionAr: '', captionEn: '', attribution: '', position: 0 }));
  const published = await service.publish(admin, item.id);
  assert.equal(published.publicationStatus, 'published');
  assert.ok(published.publishedAt instanceof Date);
});

test('public project responses contain only the requested locale', async () => {
  const item = project({
    publicationStatus: 'published',
    translations: [translation('ar', { title: 'العنوان' }), translation('en', { title: 'English title' })],
    media: [record({ id: 'media-id', storageKey: 'image.webp', mimeType: 'image/webp', byteSize: 20, altAr: 'وصف', altEn: 'Description', captionAr: '', captionEn: '', attribution: '', position: 0 })],
  });
  const service = createProjectsService(repositoryFor(item), identity, storage);
  const response = await service.getPublic(item.slug, 'ar');
  assert.equal(response.title, 'العنوان');
  assert.equal(response.media[0].alt, 'وصف');
  assert.equal(response.translations, undefined);
  assert.equal(response.media[0].altEn, undefined);
});
