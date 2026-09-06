import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createProjectsRouter } from './projects.routes.js';

test('media upload accepts one file with all five metadata fields', async () => {
  let received;
  const projectsService = {
    async addMedia(actor, projectId, input, file) {
      received = { actor, projectId, input, file };
      return { id: 'media-id' };
    },
  };
  const identityService = {
    async authenticate() {
      return { user: { id: 'admin-id', role: 'platform-admin' } };
    },
  };
  const app = express();
  app.use(createProjectsRouter(projectsService, identityService, { cookieName: 'session' }));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));

  try {
    const form = new FormData();
    form.append('file', new Blob(['image'], { type: 'image/png' }), 'project.png');
    form.append('altAr', 'وصف الصورة');
    form.append('altEn', 'Image description');
    form.append('captionAr', 'تعليق');
    form.append('captionEn', 'Caption');
    form.append('attribution', 'The Software Guys');
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/staff/projects/b39976f4-9e8c-4c69-a94c-2fce8a76e54d/media`, {
      method: 'POST',
      headers: { cookie: 'session=test-token' },
      body: form,
    });

    assert.equal(response.status, 201);
    assert.equal(received.file.mimetype, 'image/png');
    assert.equal(received.input.attribution, 'The Software Guys');
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
