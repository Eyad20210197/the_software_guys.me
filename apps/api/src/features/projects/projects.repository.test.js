import test from 'node:test';
import assert from 'node:assert/strict';
import { createProjectsRepository } from './projects.repository.js';

test('project row locks do not lock nullable media joins', async () => {
  let receivedOptions;
  const Project = {
    async findByPk(id, options) {
      assert.equal(id, 'project-id');
      receivedOptions = options;
      return null;
    },
  };
  const repository = createProjectsRepository(
    { transaction: callback => callback({}) },
    { Project, ProjectTranslation: {}, ProjectMedia: {} },
  );

  await repository.findProjectById('project-id', { transaction: {}, lock: 'UPDATE' });

  assert.deepEqual(receivedOptions.lock, { level: 'UPDATE', of: Project });
});
