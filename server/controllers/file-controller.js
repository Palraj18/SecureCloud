
const mongoose = require('mongoose');
const validator = require('validator');

const File = require('../models/file');
const User = require('../models/user');
const {
  createDownloadUrl,
  createPreviewUrl,
  removeFile,
  uploadFile
} = require('../services/storage-service');
const { createDiagnosticError } = require('../utils/safe-diagnostics');
const {
  canUserDownload,
  findAnyUserShareEntry,
  findUserShareEntry,
  isShareExpired,
  isFileOwner
} = require('../utils/file-permissions');
const { recordActivity } = require('../services/activity-service');

async function recordActivitySafely(activity) {
  try {
    await recordActivity(activity);
  } catch {
  }
}

async function cleanupUnreferencedVersion(fileId, ownerId, storagePath) {
  let isReferenced;

  try {
    isReferenced = await File.exists({
      _id: fileId,
      owner: ownerId,
      $or: [
        { storagePath },
        { 'versions.storagePath': storagePath }
      ]
    });
  } catch (error) {
    console.error('Version object cleanup check failed', {
      operation: 'version-storage-reference-check',
      name: error.name || 'Error',
      code: error.code || 'UNKNOWN',
      status: error.status || error.statusCode || 'UNKNOWN',
      message: 'New version object was retained because its reference status could not be verified'
    });
    return;
  }

  if (isReferenced) return;

  try {
    await removeFile(storagePath);
  } catch (error) {
    console.error('Version object cleanup failed', {
      operation: 'version-storage-cleanup',
      name: error.name || 'Error',
      code: error.code || 'UNKNOWN',
      status: error.status || error.statusCode || 'UNKNOWN',
      message: 'The unreferenced new version object could not be removed'
    });
  }
}

const allowedMimeTypes = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
  'text/csv',
  'text/plain'
]);

const shareDurations = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  never: null
};

function sanitizeFilename(filename) {
  const baseFilename = filename.replace(/\\/g, '/').split('/').pop();
  const sanitizedFilename = baseFilename
    .normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[^a-zA-Z0-9._ -]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '');

  if (!sanitizedFilename || sanitizedFilename === '.' || sanitizedFilename === '..') {
    return null;
  }

  return sanitizedFilename.slice(0, 255);
}

function getFileVersions(fileRecord) {
  const versions = Array.isArray(fileRecord.versions)
    ? fileRecord.versions.map((version) => (
      typeof version.toObject === 'function' ? version.toObject() : version
    ))
    : [];
  const currentVersionNumber = Number(fileRecord.currentVersionNumber) || 1;

  if (!versions.some((version) => version.versionNumber === currentVersionNumber)) {
    versions.push({
      originalFilename: fileRecord.originalFilename,
      storagePath: fileRecord.storagePath,
      size: fileRecord.size,
      mimeType: fileRecord.mimeType,
      versionNumber: currentVersionNumber,
      uploadedAt: fileRecord.createdAt || fileRecord.updatedAt || new Date(),
      uploadedBy: fileRecord.owner
    });
  }

  return versions.sort((first, second) => second.versionNumber - first.versionNumber);
}

function publicFileVersion(version, currentVersionNumber) {
  return {
    originalFilename: version.originalFilename,
    size: version.size,
    mimeType: version.mimeType,
    versionNumber: version.versionNumber,
    uploadedAt: version.uploadedAt,
    uploadedBy: version.uploadedBy,
    isCurrent: version.versionNumber === currentVersionNumber
  };
}

async function upload(request, response, next) {
  if (!request.file) {
    return response.status(400).json({ error: 'A file is required' });
  }

  const originalFilename = sanitizeFilename(request.file.originalname || '');

  if (!originalFilename) {
    return response.status(400).json({ error: 'A valid filename is required' });
  }

  if (!allowedMimeTypes.has(request.file.mimetype)) {
    return response.status(415).json({ error: 'Unsupported file type' });
  }

  const fileId = new mongoose.Types.ObjectId();
  const storagePath = `${request.user._id.toString()}/${fileId.toString()}/${originalFilename}`;
  let uploaded = false;

  try {
    await uploadFile(request.file.buffer, storagePath, request.file.mimetype);
    uploaded = true;

    let fileRecord;

    try {
      fileRecord = await File.create({
        _id: fileId,
        owner: request.user._id,
        originalFilename,
        storagePath,
        mimeType: request.file.mimetype,
        size: request.file.size
      });
    } catch (error) {
      throw createDiagnosticError(
        'mongodb-metadata-save',
        error,
        'File metadata save failed'
      );
    }

    await recordActivitySafely({
      actor: request.user._id,
      action: 'upload',
      file: fileRecord._id,
      metadata: {
        filename: fileRecord.originalFilename,
        mimeType: fileRecord.mimeType,
        size: fileRecord.size
      }
    });

    return response.status(201).json({
      message: 'File uploaded successfully',
      file: {
        id: fileRecord._id,
        originalFilename: fileRecord.originalFilename,
        mimeType: fileRecord.mimeType,
        size: fileRecord.size,
        createdAt: fileRecord.createdAt
      }
    });
  } catch (error) {
    if (uploaded) {
      try {
        await removeFile(storagePath);
      } catch (cleanupError) {
        console.error(
          'File pipeline diagnostic',
          cleanupError.diagnostic || {
            operation: 'supabase-storage-cleanup',
            name: cleanupError.name,
            code: cleanupError.code || 'UNKNOWN',
            status: cleanupError.status || 'UNKNOWN',
            message: cleanupError.message
          }
        );
      }
    }

    return next(error);
  }
}

async function uploadVersion(request, response, next) {
  const { id } = request.params;

  if (!mongoose.isValidObjectId(id)) {
    return response.status(404).json({ error: 'File not found' });
  }

  if (!request.file) {
    return response.status(400).json({ error: 'A file is required' });
  }

  const originalFilename = sanitizeFilename(request.file.originalname || '');

  if (!originalFilename) {
    return response.status(400).json({ error: 'A valid filename is required' });
  }

  if (!allowedMimeTypes.has(request.file.mimetype)) {
    return response.status(415).json({ error: 'Unsupported file type' });
  }

  try {
    const fileRecord = await File.findOne({
      _id: id,
      owner: request.user._id
    });

    if (!fileRecord) {
      return response.status(404).json({ error: 'File not found' });
    }

    const history = Array.isArray(fileRecord.versions)
      ? fileRecord.versions.map((version) => (
        typeof version.toObject === 'function' ? version.toObject() : version
      ))
      : [];
    const currentVersionNumber = Number(fileRecord.currentVersionNumber) || 1;
    const hasCurrentVersion = history.some(
      (version) => version.versionNumber === currentVersionNumber
    );
    const nextVersionNumber = Math.max(
      currentVersionNumber,
      ...history.map((version) => Number(version.versionNumber) || 0)
    ) + 1;
    const newStoragePath = `${request.user._id.toString()}/${fileRecord._id.toString()}/versions/${nextVersionNumber}/${originalFilename}`;
    const versionsToAppend = [];

    if (!hasCurrentVersion) {
      versionsToAppend.push({
        originalFilename: fileRecord.originalFilename,
        storagePath: fileRecord.storagePath,
        size: fileRecord.size,
        mimeType: fileRecord.mimeType,
        versionNumber: currentVersionNumber,
        uploadedAt: fileRecord.createdAt || fileRecord.updatedAt || new Date(),
        uploadedBy: fileRecord.owner
      });
    }

    versionsToAppend.push({
      originalFilename,
      storagePath: newStoragePath,
      size: request.file.size,
      mimeType: request.file.mimetype,
      versionNumber: nextVersionNumber,
      uploadedAt: new Date(),
      uploadedBy: request.user._id
    });

    await uploadFile(request.file.buffer, newStoragePath, request.file.mimetype);

    let updateResult;

    try {
      updateResult = await File.updateOne(
        {
          _id: fileRecord._id,
          owner: request.user._id,
          currentVersionNumber: fileRecord.currentVersionNumber ?? null
        },
        {
          $set: {
            originalFilename,
            storagePath: newStoragePath,
            size: request.file.size,
            mimeType: request.file.mimetype,
            currentVersionNumber: nextVersionNumber
          },
          $push: { versions: { $each: versionsToAppend } }
        },
        {
          runValidators: true,
          timestamps: false,
          upsert: false
        }
      );
    } catch (error) {
      await cleanupUnreferencedVersion(
        fileRecord._id,
        request.user._id,
        newStoragePath
      );
      throw error;
    }

    if (updateResult.matchedCount !== 1) {
      await cleanupUnreferencedVersion(
        fileRecord._id,
        request.user._id,
        newStoragePath
      );
      return response.status(409).json({
        error: 'File changed during version upload. Please try again.'
      });
    }

    await recordActivitySafely({
      actor: request.user._id,
      action: 'version_upload',
      file: fileRecord._id,
      metadata: {
        filename: originalFilename,
        mimeType: request.file.mimetype,
        size: request.file.size
      }
    });

    return response.status(201).json({
      message: 'New file version uploaded successfully',
      version: {
        originalFilename,
        mimeType: request.file.mimetype,
        size: request.file.size,
        versionNumber: nextVersionNumber,
        uploadedAt: versionsToAppend[versionsToAppend.length - 1].uploadedAt,
        uploadedBy: request.user._id
      }
    });
  } catch (error) {
    return next(error);
  }
}

async function listFileVersions(request, response, next) {
  const { id } = request.params;

  if (!mongoose.isValidObjectId(id)) {
    return response.status(404).json({ error: 'File not found' });
  }

  try {
    const fileRecord = await File.findById(id);

    if (!fileRecord) {
      return response.status(404).json({ error: 'File not found' });
    }

    if (!isFileOwner(fileRecord, request.user) && !findUserShareEntry(fileRecord, request.user)) {
      return response.status(404).json({ error: 'File not found' });
    }

    const currentVersionNumber = Number(fileRecord.currentVersionNumber) || 1;

    return response.status(200).json({
      fileId: fileRecord._id,
      currentVersionNumber,
      versions: getFileVersions(fileRecord).map((version) => (
        publicFileVersion(version, currentVersionNumber)
      ))
    });
  } catch (error) {
    return next(error);
  }
}

async function restoreFileVersion(request, response, next) {
  const { id } = request.params;
  const versionNumber = Number(request.params.versionNumber);

  if (!mongoose.isValidObjectId(id)) {
    return response.status(404).json({ error: 'File not found' });
  }

  if (!Number.isInteger(versionNumber) || versionNumber < 1) {
    return response.status(400).json({ error: 'Invalid version number' });
  }

  try {
    const fileRecord = await File.findOne({
      _id: id,
      owner: request.user._id
    });

    if (!fileRecord) {
      return response.status(404).json({ error: 'File not found' });
    }

    const versions = getFileVersions(fileRecord);
    const targetVersion = versions.find(
      (version) => version.versionNumber === versionNumber
    );

    if (!targetVersion) {
      return response.status(404).json({ error: 'File version not found' });
    }

    const updateResult = await File.updateOne(
      {
        _id: fileRecord._id,
        owner: request.user._id,
        currentVersionNumber: fileRecord.currentVersionNumber ?? null
      },
      {
        $set: {
          originalFilename: targetVersion.originalFilename,
          storagePath: targetVersion.storagePath,
          size: targetVersion.size,
          mimeType: targetVersion.mimeType,
          currentVersionNumber: targetVersion.versionNumber
        }
      },
      {
        runValidators: true,
        timestamps: false,
        upsert: false
      }
    );

    if (updateResult.matchedCount !== 1) {
      return response.status(409).json({
        error: 'File changed during restore. Please try again.'
      });
    }

    await recordActivitySafely({
      actor: request.user._id,
      action: 'version_restore',
      file: fileRecord._id,
      metadata: { filename: targetVersion.originalFilename }
    });

    return response.status(200).json({
      message: 'File version restored successfully',
      currentVersionNumber: targetVersion.versionNumber,
      originalFilename: targetVersion.originalFilename,
      mimeType: targetVersion.mimeType,
      size: targetVersion.size
    });
  } catch (error) {
    return next(error);
  }
}

// Preview PDF files for owners and all authorized recipients.
async function preview(request, response, next) {
  const { id } = request.params;

  if (!mongoose.isValidObjectId(id)) {
    return response.status(404).json({ error: 'File not found' });
  }

  try {
    const fileRecord = await File.findById(id);

    if (!fileRecord) {
      return response.status(404).json({ error: 'File not found' });
    }

    const owner = isFileOwner(fileRecord, request.user);
    const shareEntry = findUserShareEntry(fileRecord, request.user);

    if (!owner && !shareEntry) {
      return response.status(404).json({ error: 'File not found' });
    }

    if (fileRecord.mimeType !== 'application/pdf') {
      return response.status(415).json({
        error: 'Preview is currently available only for PDF files'
      });
    }

    const signedUrl = await createPreviewUrl(fileRecord.storagePath);

    return response.status(200).json({
      signedUrl,
      originalFilename: fileRecord.originalFilename,
      mimeType: fileRecord.mimeType,
      expiresAt: new Date(Date.now() + 60 * 1000).toISOString()
    });
  } catch (error) {
    return next(error);
  }
}

async function download(request, response, next) {
  const { id } = request.params;

  if (!mongoose.isValidObjectId(id)) {
    return response.status(404).json({ error: 'File not found' });
  }

  try {
    const fileRecord = await File.findById(id);

    if (!fileRecord) {
      return response.status(404).json({ error: 'File not found' });
    }

    const owner = isFileOwner(fileRecord, request.user);
    const shareEntry = findUserShareEntry(fileRecord, request.user);

    if (!owner && shareEntry?.permission === 'read') {
      return response.status(403).json({
        error: 'Download permission required'
      });
    }

    if (!canUserDownload(fileRecord, request.user)) {
      return response.status(404).json({ error: 'File not found' });
    }

    const signedUrl = await createDownloadUrl(fileRecord.storagePath);
    const expiresAt = new Date(Date.now() + 60 * 1000).toISOString();

    await recordActivitySafely({
      actor: request.user._id,
      action: 'download',
      file: fileRecord._id,
      metadata: {
        filename: fileRecord.originalFilename,
        mimeType: fileRecord.mimeType,
        size: fileRecord.size
      }
    });

    return response.status(200).json({
      signedUrl,
      originalFilename: fileRecord.originalFilename,
      mimeType: fileRecord.mimeType,
      expiresAt
    });
  } catch (error) {
    return next(error);
  }
}

async function previewVersion(request, response, next) {
  const { id } = request.params;
  const versionNumber = Number(request.params.versionNumber);

  if (!mongoose.isValidObjectId(id) || !Number.isInteger(versionNumber) || versionNumber < 1) {
    return response.status(404).json({ error: 'File version not found' });
  }

  try {
    const fileRecord = await File.findById(id);

    if (!fileRecord) {
      return response.status(404).json({ error: 'File version not found' });
    }

    const owner = isFileOwner(fileRecord, request.user);
    const shareEntry = findUserShareEntry(fileRecord, request.user);

    if (!owner && !shareEntry) {
      return response.status(404).json({ error: 'File version not found' });
    }

    const version = getFileVersions(fileRecord).find(
      (item) => item.versionNumber === versionNumber
    );

    if (!version) {
      return response.status(404).json({ error: 'File version not found' });
    }

    if (version.mimeType !== 'application/pdf') {
      return response.status(415).json({
        error: 'Preview is currently available only for PDF files'
      });
    }

    const signedUrl = await createPreviewUrl(version.storagePath);

    return response.status(200).json({
      signedUrl,
      originalFilename: version.originalFilename,
      mimeType: version.mimeType,
      versionNumber,
      expiresAt: new Date(Date.now() + 60 * 1000).toISOString()
    });
  } catch (error) {
    return next(error);
  }
}

async function downloadVersion(request, response, next) {
  const { id } = request.params;
  const versionNumber = Number(request.params.versionNumber);

  if (!mongoose.isValidObjectId(id) || !Number.isInteger(versionNumber) || versionNumber < 1) {
    return response.status(404).json({ error: 'File version not found' });
  }

  try {
    const fileRecord = await File.findById(id);

    if (!fileRecord) {
      return response.status(404).json({ error: 'File version not found' });
    }

    const owner = isFileOwner(fileRecord, request.user);
    const shareEntry = findUserShareEntry(fileRecord, request.user);

    if (!owner && shareEntry?.permission === 'read') {
      return response.status(403).json({ error: 'Download permission required' });
    }

    if (!canUserDownload(fileRecord, request.user)) {
      return response.status(404).json({ error: 'File version not found' });
    }

    const version = getFileVersions(fileRecord).find(
      (item) => item.versionNumber === versionNumber
    );

    if (!version) {
      return response.status(404).json({ error: 'File version not found' });
    }

    const signedUrl = await createDownloadUrl(version.storagePath);

    await recordActivitySafely({
      actor: request.user._id,
      action: 'download',
      file: fileRecord._id,
      metadata: {
        filename: version.originalFilename,
        mimeType: version.mimeType,
        size: version.size
      }
    });

    return response.status(200).json({
      signedUrl,
      originalFilename: version.originalFilename,
      mimeType: version.mimeType,
      versionNumber,
      expiresAt: new Date(Date.now() + 60 * 1000).toISOString()
    });
  } catch (error) {
    return next(error);
  }
}

// Owner's files, including the recipients who currently have access.
async function listFiles(request, response, next) {
  try {
    const files = await File.find({ owner: request.user._id })
      .select('_id originalFilename mimeType size createdAt sharedWith')
      .populate({
        path: 'sharedWith.user',
        select: 'email name'
      })
      .sort({ createdAt: -1 });

    const safeFiles = files.map((fileRecord) => ({
      id: fileRecord._id,
      originalFilename: fileRecord.originalFilename,
      mimeType: fileRecord.mimeType,
      size: fileRecord.size,
      createdAt: fileRecord.createdAt,
      sharedWith: fileRecord.sharedWith
        .filter((share) => share.user && share.user.email)
        .map((share) => ({
          userId: share.user._id,
          name: share.user.name,
          email: share.user.email,
          permission: share.permission,
          createdAt: share.createdAt,
          expiresAt: share.expiresAt || null,
          status: isShareExpired(share) ? 'expired' : 'active'
        }))
    }));

    return response.status(200).json({ files: safeFiles });
  } catch (error) {
    return next(error);
  }
}

async function deleteFile(request, response, next) {
  const { id } = request.params;

  if (!mongoose.isValidObjectId(id)) {
    return response.status(404).json({ error: 'File not found' });
  }

  try {
    const fileRecord = await File.findOne({
      _id: id,
      owner: request.user._id
    });

    if (!fileRecord) {
      return response.status(404).json({ error: 'File not found' });
    }

    await removeFile(fileRecord.storagePath);

    const deletionResult = await File.deleteOne({
      _id: fileRecord._id,
      owner: request.user._id
    });

    if (deletionResult.deletedCount !== 1) {
      throw createDiagnosticError(
        'mongodb-metadata-delete',
        new Error('Metadata delete did not remove exactly one record'),
        'File metadata delete failed'
      );
    }

    await recordActivitySafely({
      actor: request.user._id,
      action: 'delete',
      file: fileRecord._id,
      metadata: {
        filename: fileRecord.originalFilename,
        mimeType: fileRecord.mimeType,
        size: fileRecord.size
      }
    });

    return response.status(200).json({
      message: 'File deleted successfully'
    });
  } catch (error) {
    return next(error);
  }
}

async function shareFile(request, response, next) {
  const { id } = request.params;

  const email = typeof request.body.email === 'string'
    ? request.body.email.trim().toLowerCase()
    : '';

  const permission = typeof request.body.permission === 'string'
    ? request.body.permission.trim().toLowerCase()
    : '';
  const expiresIn = request.body.expiresIn === undefined
    ? 'never'
    : request.body.expiresIn;

  if (!mongoose.isValidObjectId(id)) {
    return response.status(404).json({ error: 'File not found' });
  }

  if (!validator.isEmail(email)) {
    return response.status(400).json({
      error: 'A valid recipient email is required'
    });
  }

  if (!['read', 'download'].includes(permission)) {
    return response.status(400).json({
      error: 'Permission must be read or download'
    });
  }

  if (typeof expiresIn !== 'string' || !Object.hasOwn(shareDurations, expiresIn)) {
    return response.status(400).json({
      error: 'Expiry must be 24h, 7d, 30d, or never'
    });
  }

  try {
    const fileRecord = await File.findOne({
      _id: id,
      owner: request.user._id
    });

    if (!fileRecord) {
      return response.status(404).json({ error: 'File not found' });
    }

    const recipient = await User.findOne({ email }).select('_id email');

    if (!recipient) {
      return response.status(404).json({
        error: 'Recipient user not found'
      });
    }

    if (recipient._id.toString() === request.user._id.toString()) {
      return response.status(400).json({
        error: 'A file cannot be shared with its owner'
      });
    }

    const expiresAt = shareDurations[expiresIn] === null
      ? null
      : new Date(Date.now() + shareDurations[expiresIn]);
    const existingShare = findAnyUserShareEntry(fileRecord, recipient);

    if (existingShare) {
      existingShare.permission = permission;
      existingShare.expiresAt = expiresAt;
    } else {
      fileRecord.sharedWith.push({
        user: recipient._id,
        permission,
        expiresAt
      });
    }

    await fileRecord.save();

    await recordActivitySafely({
      actor: request.user._id,
      action: 'share',
      file: fileRecord._id,
      targetUser: recipient._id,
      metadata: {
        filename: fileRecord.originalFilename,
        permission
      }
    });

    return response.status(200).json({
      message: 'File sharing updated',
      share: {
        email: recipient.email,
        permission,
        expiresAt
      }
    });
  } catch (error) {
    return next(error);
  }
}

async function listSharedFiles(request, response, next) {
  try {
    const files = await File.find({
      'sharedWith.user': request.user._id
    })
      .select('_id originalFilename mimeType size createdAt sharedWith')
      .sort({ createdAt: -1 });

    const sharedFiles = files.flatMap((fileRecord) => {
      const shareEntry = findUserShareEntry(fileRecord, request.user);

      if (!shareEntry) {
        return [];
      }

      return [{
        id: fileRecord._id,
        originalFilename: fileRecord.originalFilename,
        mimeType: fileRecord.mimeType,
        size: fileRecord.size,
        createdAt: fileRecord.createdAt,
        permission: shareEntry.permission,
        expiresAt: shareEntry.expiresAt || null
      }];
    });

    return response.status(200).json({ files: sharedFiles });
  } catch (error) {
    return next(error);
  }
}

async function revokeShare(request, response, next) {
  const { id, userId } = request.params;

  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(userId)) {
    return response.status(404).json({
      error: 'File or recipient not found'
    });
  }

  try {
    const fileRecord = await File.findOne({
      _id: id,
      owner: request.user._id
    });

    if (!fileRecord) {
      return response.status(404).json({ error: 'File not found' });
    }

    const initialShareCount = fileRecord.sharedWith.length;

    fileRecord.sharedWith = fileRecord.sharedWith.filter(
      (share) => share.user.toString() !== userId
    );

    if (fileRecord.sharedWith.length === initialShareCount) {
      return response.status(404).json({ error: 'Share not found' });
    }

    await fileRecord.save();

    await recordActivitySafely({
      actor: request.user._id,
      action: 'revoke_share',
      file: fileRecord._id,
      targetUser: userId,
      metadata: {
        filename: fileRecord.originalFilename
      }
    });

    return response.status(200).json({
      message: 'File sharing revoked'
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  deleteFile,
  download,
  downloadVersion,
  listFiles,
  listFileVersions,
  listSharedFiles,
  preview,
  previewVersion,
  revokeShare,
  restoreFileVersion,
  shareFile,
  upload,
  uploadVersion
};
