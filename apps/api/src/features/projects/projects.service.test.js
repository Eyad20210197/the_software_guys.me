import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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
    clientName: 'Al Noor Clinics',
    clientIndustry: 'Healthcare',
    liveUrl: 'https://alnoor.example.com',
    presentationUrl: 'https://pitch.com/v/alnoor-showcase',
    translations: [translation('ar', { title: 'العنوان' }), translation('en', { title: 'English title' })],
    media: [record({ id: 'media-id', storageKey: 'image.webp', mimeType: 'image/webp', byteSize: 20, altAr: 'وصف', altEn: 'Description', captionAr: '', captionEn: '', attribution: '', position: 0 })],
  });
  const service = createProjectsService(repositoryFor(item), identity, storage);
  const response = await service.getPublic(item.slug, 'ar');
  assert.equal(response.title, 'العنوان');
  assert.equal(response.clientName, 'Al Noor Clinics');
  assert.equal(response.clientIndustry, 'Healthcare');
  assert.equal(response.liveUrl, 'https://alnoor.example.com');
  assert.equal(response.presentationUrl, 'https://pitch.com/v/alnoor-showcase');
  assert.equal(response.media[0].alt, 'وصف');
  assert.equal(response.translations, undefined);
  assert.equal(response.media[0].altEn, undefined);
});

test('addMedia deduplicates identical image files by SHA-256 and skips cloud storage upload', async () => {
  let saveCalls = 0;
  const mockStorage = {
    accepts(mime) { return mime === 'image/webp'; },
    async save() {
      saveCalls++;
      return { storageKey: '654321::/softwareguys/projects/hash123.webp', url: 'https://ik.imagekit.io/test/hash123.webp' };
    },
    url(key) { return `https://ik.imagekit.io/test/${key}`; },
  };
  const buffer = Buffer.from('identical-image-bytes');
  const hash = createHash('sha256').update(buffer).digest('hex').slice(0, 32);
  const existingMedia = record({
    id: 'media-existing',
    storageKey: `654321::/softwareguys/projects/${hash}.webp`,
    mimeType: 'image/webp',
    byteSize: buffer.length,
    altAr: 'وصف',
    altEn: 'Description',
    captionAr: '',
    captionEn: '',
    attribution: '',
    position: 0,
    isArchived: false,
  });
  const item = project({ media: [existingMedia] });
  const repo = repositoryFor(item);
  const service = createProjectsService(repo, identity, mockStorage);

  const file = { buffer, mimetype: 'image/webp', size: buffer.length };
  const input = { altAr: 'جديد', altEn: 'New', captionAr: '', captionEn: '', attribution: '' };
  const res = await service.addMedia(admin, item.id, input, file);

  assert.equal(res.id, 'media-existing');
  assert.equal(saveCalls, 0); // Verified: storage.save was never called!
});

test('setHeroVideo uploads, replaces previous video, and removeHeroVideo cleans up storage', async () => {
  const removed = [];
  let counter = 0;
  const mockStorage = {
    acceptsVideo(mime) { return mime === 'video/mp4' || mime === 'video/webm'; },
    async save() {
      counter++;
      return { storageKey: `vid-${counter}.mp4`, url: `http://localhost/media/vid-${counter}.mp4` };
    },
    url(key) { return `http://localhost/media/${key}`; },
    async remove(key) { removed.push(key); },
  };
  const item = project({ heroVideoStorageKey: '', heroVideoMimeType: '', heroVideoByteSize: 0 });
  const service = createProjectsService(repositoryFor(item), identity, mockStorage);

  const first = await service.setHeroVideo(admin, item.id, { buffer: Buffer.from('mp4-a'), mimetype: 'video/mp4', size: 1200 });
  assert.equal(first.heroVideo.url, 'http://localhost/media/vid-1.mp4');
  assert.equal(removed.length, 0);

  const second = await service.setHeroVideo(admin, item.id, { buffer: Buffer.from('mp4-b'), mimetype: 'video/webm', size: 2400 });
  assert.equal(second.heroVideo.url, 'http://localhost/media/vid-2.mp4');
  assert.deepEqual(removed, ['vid-1.mp4']);

  const cleared = await service.removeHeroVideo(admin, item.id);
  assert.equal(cleared.heroVideo, null);
  assert.deepEqual(removed, ['vid-1.mp4', 'vid-2.mp4']);
});

