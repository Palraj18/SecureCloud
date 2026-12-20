const assert = require('node:assert/strict');
const Module = require('node:module');
const test = require('node:test');

const controllerPath = require.resolve('../server/controllers/file-controller');
const ownerId = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const readUserId = 'bbbbbbbbbbbbbbbbbbbbbbbb';
const downloadUserId = 'cccccccccccccccccccccccc';
const outsiderId = 'dddddddddddddddddddddddd';
const fileId = 'eeeeeeeeeeeeeeeeeeeeeeee';
const versionOnePath = `${ownerId}/${fileId}/report.pdf`;
const versionTwoPath = `${ownerId}/${fileId}/versions/2/report.pdf`;

let currentFile;
let updateImplementation;
let existsImplementation;
let uploadError;
const uploadedPaths = [];
const removedPaths = [];
const previewPaths = [];
const downloadPaths = [];
const fileModel = {
  findById: async () => currentFile,
  findOne: async () => currentFile,
  updateOne: async (...args) => updateImplementation(...args),
  exists: async (...args) => existsImplementation(...args)
};
const recipientUser = {
  _id: downloadUserId,
  email: 'recipient@example.test'
};
const userModel = {
  findOne() {
    return { select: async () => recipientUser };
  }
};
const storageService = {
  async uploadFile(buffer, path) {
    if (uploadError) throw uploadError;
    uploadedPaths.push(path);
  },
  async removeFile(path) {
    removedPaths.push(path);
  },
  async createPreviewUrl(path) {
    previewPaths.push(path);
    return 'https://signed.invalid/preview';
  },
  async createDownloadUrl(path) {
    downloadPaths.push(path);
    return 'https://signed.invalid/download';
  }
};
const originalLoad = Module._load;
Module._load = function loadWithVersionStubs(request, parent, isMain) {
  if (parent?.filename === controllerPath) {
    if (request === '../models/file') return fileModel;
    if (request === '../models/user') return userModel;
    if (request === '../services/storage-service') return storageService;
    if (request === '../services/activity-service') return { recordActivity: async () => {} };
    if (request === '../utils/safe-diagnostics') {
      return { createDiagnosticError: (_operation, error) => error };
    }
  }

  return originalLoad.call(this, request, parent, isMain);
};

const {
  downloadVersion,
  listFileVersions,
  previewVersion,
  revokeShare,
  restoreFileVersion,
  shareFile,
  uploadVersion
} = require(controllerPath);
Module._load = originalLoad;

function makeFile({ sharedWith = [], versions, currentVersionNumber } = {}) {
  return {
    _id: fileId,
    owner: ownerId,
    originalFilename: 'report.pdf',
    storagePath: versionOnePath,
    mimeType: 'application/pdf',
    size: 100,
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    sharedWith,
    versions,
    currentVersionNumber,
    async save() {}
  };
}

function makeVersion(number, path = `${ownerId}/${fileId}/versions/${number}/report.pdf`) {
  return {
    originalFilename: `report-v${number}.pdf`,
    storagePath: path,
    size: number * 100,
    mimeType: 'application/pdf',
    versionNumber: number,
    uploadedAt: new Date(`2025-01-0${number}T00:00:00.000Z`),
    uploadedBy: number === 1 ? ownerId : downloadUserId
  };
}

function makeResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

async function invoke(handler, userId, params = { id: fileId }, requestProperties = {}) {
  const response = makeResponse();
  let forwardedError;
  await handler(
    { ...requestProperties, params, user: { _id: userId } },
    response,
    (error) => { forwardedError = error; }
  );
  return { response, forwardedError };
}

test.beforeEach(() => {
  currentFile = makeFile();
  updateImplementation = async () => ({ matchedCount: 1 });
  existsImplementation = async () => false;
  uploadError = null;
  uploadedPaths.length = 0;
  removedPaths.length = 0;
  previewPaths.length = 0;
  downloadPaths.length = 0;
});

test('legacy files appear as virtual Version 1 without mutating metadata', async () => {
  currentFile = makeFile();
  const { response, forwardedError } = await invoke(listFileVersions, ownerId);

  assert.equal(forwardedError, undefined);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.currentVersionNumber, 1);
  assert.equal(response.body.versions.length, 1);
  assert.equal(response.body.versions[0].versionNumber, 1);
  assert.equal(response.body.versions[0].isCurrent, true);
  assert.equal(Object.hasOwn(response.body.versions[0], 'storagePath'), false);
  assert.equal(currentFile.versions, undefined);
});

test('owner can preview and download a historical version', async () => {
  currentFile = makeFile({ versions: [makeVersion(1), makeVersion(2)], currentVersionNumber: 2 });
  const previewResult = await invoke(previewVersion, ownerId, { id: fileId, versionNumber: '1' });
  const downloadResult = await invoke(downloadVersion, ownerId, { id: fileId, versionNumber: '1' });

  assert.equal(previewResult.response.statusCode, 200);
  assert.equal(downloadResult.response.statusCode, 200);
  assert.equal(previewPaths[0], makeVersion(1).storagePath);
  assert.equal(downloadPaths[0], makeVersion(1).storagePath);
  assert.equal(Object.hasOwn(previewResult.response.body, 'storagePath'), false);
  assert.equal(Object.hasOwn(downloadResult.response.body, 'storagePath'), false);
});

test('read share can preview a version but cannot download it', async () => {
  currentFile = makeFile({
    versions: [makeVersion(1), makeVersion(2)],
    currentVersionNumber: 2,
    sharedWith: [{ user: readUserId, permission: 'read' }]
  });
  const previewResult = await invoke(previewVersion, readUserId, { id: fileId, versionNumber: '1' });
  const downloadResult = await invoke(downloadVersion, readUserId, { id: fileId, versionNumber: '1' });

  assert.equal(previewResult.response.statusCode, 200);
  assert.equal(downloadResult.response.statusCode, 403);
  assert.equal(previewPaths.length, 1);
  assert.equal(downloadPaths.length, 0);
});

test('download share can preview and download a version', async () => {
  currentFile = makeFile({
    versions: [makeVersion(1)],
    currentVersionNumber: 1,
    sharedWith: [{ user: downloadUserId, permission: 'download' }]
  });
  const previewResult = await invoke(previewVersion, downloadUserId, { id: fileId, versionNumber: '1' });
  const downloadResult = await invoke(downloadVersion, downloadUserId, { id: fileId, versionNumber: '1' });

  assert.equal(previewResult.response.statusCode, 200);
  assert.equal(downloadResult.response.statusCode, 200);
});

test('outsiders and expired shares cannot preview or download versions', async () => {
  currentFile = makeFile({ versions: [makeVersion(1)], currentVersionNumber: 1 });
  const outsiderPreview = await invoke(previewVersion, outsiderId, { id: fileId, versionNumber: '1' });
  const outsiderDownload = await invoke(downloadVersion, outsiderId, { id: fileId, versionNumber: '1' });

  currentFile.sharedWith = [{
    user: downloadUserId,
    permission: 'download',
    expiresAt: new Date(Date.now() - 1000)
  }];
  const expiredPreview = await invoke(previewVersion, downloadUserId, { id: fileId, versionNumber: '1' });
  const expiredDownload = await invoke(downloadVersion, downloadUserId, { id: fileId, versionNumber: '1' });

  assert.equal(outsiderPreview.response.statusCode, 404);
  assert.equal(outsiderDownload.response.statusCode, 404);
  assert.equal(expiredPreview.response.statusCode, 404);
  assert.equal(expiredDownload.response.statusCode, 404);
  assert.equal(previewPaths.length, 0);
  assert.equal(downloadPaths.length, 0);
});

test('legacy share without expiry remains valid', async () => {
  currentFile = makeFile({
    versions: [makeVersion(1)],
    currentVersionNumber: 1,
    sharedWith: [{ user: readUserId, permission: 'read' }]
  });

  const previewResult = await invoke(previewVersion, readUserId, { id: fileId, versionNumber: '1' });
  assert.equal(previewResult.response.statusCode, 200);
  assert.equal(previewPaths.length, 1);
});

test('share durations are calculated and stored using server time', async () => {
  currentFile = makeFile();
  const startedAt = Date.now();
  const { response, forwardedError } = await invoke(
    shareFile,
    ownerId,
    { id: fileId },
    { body: { email: recipientUser.email, permission: 'read', expiresIn: '24h' } }
  );

  const share = currentFile.sharedWith.find((entry) => entry.user === recipientUser._id);
  assert.equal(forwardedError, undefined);
  assert.equal(response.statusCode, 200);
  assert.ok(share.expiresAt instanceof Date);
  assert.ok(Math.abs(share.expiresAt.getTime() - startedAt - 24 * 60 * 60 * 1000) < 5000);
});

test('No Expiry is stored explicitly and invalid duration is rejected', async () => {
  currentFile = makeFile();
  const permanent = await invoke(
    shareFile,
    ownerId,
    { id: fileId },
    { body: { email: recipientUser.email, permission: 'download', expiresIn: 'never' } }
  );

  assert.equal(permanent.response.statusCode, 200);
  assert.equal(currentFile.sharedWith[0].expiresAt, null);

  const invalid = await invoke(
    shareFile,
    ownerId,
    { id: fileId },
    { body: { email: recipientUser.email, permission: 'read', expiresIn: '2h' } }
  );
  assert.equal(invalid.response.statusCode, 400);
});

test('owner can manually revoke an already-expired share', async () => {
  currentFile = makeFile({
    sharedWith: [{
      user: readUserId,
      permission: 'read',
      expiresAt: new Date(Date.now() - 1000)
    }]
  });

  const result = await invoke(
    revokeShare,
    ownerId,
    { id: fileId, userId: readUserId }
  );

  assert.equal(result.response.statusCode, 200);
  assert.equal(currentFile.sharedWith.length, 0);
});

test('restore switches current metadata but retains every version and object', async () => {
  const firstVersion = makeVersion(1);
  const secondVersion = makeVersion(2);
  currentFile = makeFile({ versions: [firstVersion, secondVersion], currentVersionNumber: 2 });
  updateImplementation = async (_filter, update) => {
    Object.assign(currentFile, update.$set);
    return { matchedCount: 1 };
  };
  const result = await invoke(restoreFileVersion, ownerId, { id: fileId, versionNumber: '1' });

  assert.equal(result.response.statusCode, 200);
  assert.equal(currentFile.currentVersionNumber, 1);
  assert.equal(currentFile.storagePath, firstVersion.storagePath);
  assert.equal(currentFile.versions.length, 2);
  assert.equal(removedPaths.length, 0);
});

test('new version upload appends Version 1 and Version 2 without replacing old storage', async () => {
  currentFile = makeFile();
  updateImplementation = async (_filter, update) => {
    Object.assign(currentFile, update.$set);
    currentFile.versions = update.$push.versions.$each;
    return { matchedCount: 1 };
  };

  const result = await invoke(uploadVersion, ownerId, { id: fileId }, {
    file: {
      originalname: 'new-report.pdf',
      mimetype: 'application/pdf',
      size: 200,
      buffer: Buffer.from('mock PDF bytes')
    }
  });

  assert.equal(result.response.statusCode, 201);
  assert.equal(currentFile.currentVersionNumber, 2);
  assert.equal(currentFile.versions.length, 2);
  assert.equal(currentFile.versions[0].versionNumber, 1);
  assert.equal(currentFile.versions[0].storagePath, versionOnePath);
  assert.equal(currentFile.versions[1].versionNumber, 2);
  assert.equal(currentFile.storagePath, currentFile.versions[1].storagePath);
  assert.equal(removedPaths.length, 0);
});

test('concurrent version conflict returns 409 and cleans only its unreferenced upload', async () => {
  currentFile = makeFile();
  updateImplementation = async () => ({ matchedCount: 0 });
  existsImplementation = async () => false;

  const result = await invoke(uploadVersion, ownerId, { id: fileId }, {
    file: {
      originalname: 'new-report.pdf',
      mimetype: 'application/pdf',
      size: 200,
      buffer: Buffer.from('mock PDF bytes')
    }
  });

  assert.equal(result.response.statusCode, 409);
  assert.equal(currentFile.storagePath, versionOnePath);
  assert.deepEqual(removedPaths, uploadedPaths);
  assert.equal(currentFile.versions, undefined);
});

test('metadata update failure cleans only the unreferenced newly uploaded version', async () => {
  currentFile = makeFile();
  const originalError = new Error('simulated metadata update failure');
  updateImplementation = async () => { throw originalError; };
  existsImplementation = async () => false;
  const result = await invoke(uploadVersion, ownerId, { id: fileId }, {
    file: {
      originalname: 'new-report.pdf',
      mimetype: 'application/pdf',
      size: 200,
      buffer: Buffer.from('mock PDF bytes')
    }
  });

  assert.equal(result.forwardedError, originalError);
  assert.equal(uploadedPaths.length, 1);
  assert.deepEqual(removedPaths, uploadedPaths);
  assert.equal(currentFile.storagePath, versionOnePath);
  assert.equal(currentFile.versions, undefined);
});

test('metadata update failure retains the uploaded object if MongoDB already references it', async () => {
  currentFile = makeFile();
  updateImplementation = async () => { throw new Error('ambiguous write failure'); };
  existsImplementation = async () => true;
  const result = await invoke(uploadVersion, ownerId, { id: fileId }, {
    file: {
      originalname: 'new-report.pdf',
      mimetype: 'application/pdf',
      size: 200,
      buffer: Buffer.from('mock PDF bytes')
    }
  });

  assert.ok(result.forwardedError);
  assert.equal(uploadedPaths.length, 1);
  assert.equal(removedPaths.length, 0);
});
