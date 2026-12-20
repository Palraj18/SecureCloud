
const express = require('express');
const multer = require('multer');

const {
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
} = require('../controllers/file-controller');

const requireAuthentication = require('../middleware/require-authentication');

const router = express.Router();

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024
  }
});

function handleUpload(request, response, next) {
  uploadMiddleware.single('file')(request, response, (error) => {
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return response.status(413).json({
        error: 'File size must not exceed 50 MB'
      });
    }

    if (error) {
      return response.status(400).json({
        error: 'Invalid file upload'
      });
    }

    return next();
  });
}

// Upload a file
router.post('/', requireAuthentication, handleUpload, upload);

// Share a file with another user
router.post('/:id/share', requireAuthentication, shareFile);

// Upload a new version of an owned file
router.post('/:id/versions', requireAuthentication, handleUpload, uploadVersion);

// List versions for an owned or shared file
router.get('/:id/versions', requireAuthentication, listFileVersions);

// Preview or download a specific file version
router.get('/:id/versions/:versionNumber/preview', requireAuthentication, previewVersion);
router.get('/:id/versions/:versionNumber/download', requireAuthentication, downloadVersion);

// Restore a previous version (owner only)
router.patch('/:id/versions/:versionNumber/restore', requireAuthentication, restoreFileVersion);

// List files shared with the logged-in user
router.get('/shared', requireAuthentication, listSharedFiles);

// Preview a PDF file
router.get('/:id/preview', requireAuthentication, preview);

// Download a file
router.get('/:id/download', requireAuthentication, download);

// List files owned by the logged-in user
router.get('/', requireAuthentication, listFiles);

// Delete an owned file
router.delete('/:id', requireAuthentication, deleteFile);

// Revoke a user's access to an owned file
router.delete('/:id/share/:userId', requireAuthentication, revokeShare);

module.exports = router;
