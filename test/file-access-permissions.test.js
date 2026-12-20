const assert = require('node:assert/strict');
const Module = require('node:module');
const test = require('node:test');

const controllerPath = require.resolve('../server/controllers/file-controller');
const ownerId = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const readUserId = 'bbbbbbbbbbbbbbbbbbbbbbbb';
const downloadUserId = 'cccccccccccccccccccccccc';
const unrelatedUserId = 'dddddddddddddddddddddddd';
const fileId = 'eeeeeeeeeeeeeeeeeeeeeeee';

let currentFile;
const previewCalls = [];
const downloadCalls = [];
const fileModel = {
  findById: async () => currentFile,
  findOne: async () => currentFile
};
const storageService = {
  createPreviewUrl: async (path) => {
    previewCalls.push(path);
    return 'https://signed.example/preview';
  },
  createDownloadUrl: async (path) => {
    downloadCalls.push(path);
    return 'https://signed.example/download';
  },
  removeFile: async () => {},
  uploadFile: async () => {}
};

const originalLoad = Module._load;
Module._load = function loadWithFileAccessStubs(request, parent, isMain) {
  if (parent?.filename === controllerPath) {
    if (request === '../models/file') return fileModel;
    if (request === '../models/user') return {};
    if (request === '../services/storage-service') return storageService;
    if (request === '../services/activity-service') {
      return { recordActivity: async () => {} };
    }
  }

  return originalLoad.call(this, request, parent, isMain);
};

const { download, preview, revokeShare } = require(controllerPath);
Module._load = originalLoad;

function makeFile(sharedWith = []) {
  return {
    _id: fileId,
    owner: ownerId,
    originalFilename: 'report.pdf',
    storagePath: `${ownerId}/${fileId}/report.pdf`,
    mimeType: 'application/pdf',
    size: 1024,
    sharedWith,
    async save() {}
  };
}

function makeResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

async function invoke(handler, userId, params = { id: fileId }) {
  const response = makeResponse();
  let forwardedError;
  await handler(
    { params, user: { _id: userId } },
    response,
    (error) => { forwardedError = error; }
  );
  if (forwardedError) throw forwardedError;
  return response;
}

test.beforeEach(() => {
  previewCalls.length = 0;
  downloadCalls.length = 0;
});

test('owner can preview and download their PDF', async () => {
  currentFile = makeFile();

  const previewResponse = await invoke(preview, ownerId);
  const downloadResponse = await invoke(download, ownerId);

  assert.equal(previewResponse.statusCode, 200);
  assert.equal(downloadResponse.statusCode, 200);
  assert.equal(previewCalls.length, 1);
  assert.equal(downloadCalls.length, 1);
});

test('read-only shared user can preview but cannot download', async () => {
  currentFile = makeFile([{ user: readUserId, permission: 'read' }]);

  const previewResponse = await invoke(preview, readUserId);
  const downloadResponse = await invoke(download, readUserId);

  assert.equal(previewResponse.statusCode, 200);
  assert.equal(downloadResponse.statusCode, 403);
  assert.equal(previewCalls.length, 1);
  assert.equal(downloadCalls.length, 0);
});

test('download-permission shared user can preview and download', async () => {
  currentFile = makeFile([{ user: downloadUserId, permission: 'download' }]);

  const previewResponse = await invoke(preview, downloadUserId);
  const downloadResponse = await invoke(download, downloadUserId);

  assert.equal(previewResponse.statusCode, 200);
  assert.equal(downloadResponse.statusCode, 200);
  assert.equal(previewCalls.length, 1);
  assert.equal(downloadCalls.length, 1);
});

test('unrelated user cannot preview or download', async () => {
  currentFile = makeFile();

  const previewResponse = await invoke(preview, unrelatedUserId);
  const downloadResponse = await invoke(download, unrelatedUserId);

  assert.equal(previewResponse.statusCode, 404);
  assert.equal(downloadResponse.statusCode, 404);
  assert.equal(previewCalls.length, 0);
  assert.equal(downloadCalls.length, 0);
});

test('revoked user cannot make new preview or download requests', async () => {
  currentFile = makeFile([{ user: readUserId, permission: 'download' }]);

  const revokeResponse = await invoke(
    revokeShare,
    ownerId,
    { id: fileId, userId: readUserId }
  );
  const previewResponse = await invoke(preview, readUserId);
  const downloadResponse = await invoke(download, readUserId);

  assert.equal(revokeResponse.statusCode, 200);
  assert.equal(previewResponse.statusCode, 404);
  assert.equal(downloadResponse.statusCode, 404);
  assert.equal(previewCalls.length, 0);
  assert.equal(downloadCalls.length, 0);
});
