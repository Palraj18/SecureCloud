
const supabase = require('../config/supabase');
const {
  createDiagnosticError,
  safeErrorDetails
} = require('../utils/safe-diagnostics');

const bucketName = process.env.SUPABASE_BUCKET;

if (!bucketName) {
  throw new Error('SUPABASE_BUCKET must be configured');
}

async function uploadFile(buffer, storagePath, mimeType) {
  try {
    const { error } = await supabase.storage
      .from(bucketName)
      .upload(storagePath, buffer, {
        contentType: mimeType,
        upsert: false
      });

    if (error) {
      const diagnostic = safeErrorDetails(
        error,
        'supabase-storage-upload',
        'File upload failed'
      );
      console.error('Storage diagnostic', diagnostic);
      throw createDiagnosticError(
        'supabase-storage-upload',
        error,
        'File upload failed'
      );
    }
  } catch (error) {
    if (error.diagnostic) throw error;

    const diagnostic = safeErrorDetails(
      error,
      'supabase-storage-upload',
      'File upload failed'
    );
    console.error('Storage diagnostic', diagnostic);
    throw createDiagnosticError(
      'supabase-storage-upload',
      error,
      'File upload failed'
    );
  }
}

async function removeFile(storagePath) {
  try {
    const { error } = await supabase.storage
      .from(bucketName)
      .remove([storagePath]);

    if (error) {
      const diagnostic = safeErrorDetails(
        error,
        'supabase-storage-cleanup',
        'Uploaded file cleanup failed'
      );
      console.error('Storage diagnostic', diagnostic);
      throw createDiagnosticError(
        'supabase-storage-cleanup',
        error,
        'Uploaded file cleanup failed'
      );
    }
  } catch (error) {
    if (error.diagnostic) throw error;

    const diagnostic = safeErrorDetails(
      error,
      'supabase-storage-cleanup',
      'Uploaded file cleanup failed'
    );
    console.error('Storage diagnostic', diagnostic);
    throw createDiagnosticError(
      'supabase-storage-cleanup',
      error,
      'Uploaded file cleanup failed'
    );
  }
}

async function createSignedFileUrl(storagePath, download = false) {
  const operation = download
    ? 'supabase-storage-download-url'
    : 'supabase-storage-preview-url';

  const message = download
    ? 'Download URL creation failed'
    : 'Preview URL creation failed';

  try {
    const { data, error } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(storagePath, 60, {
        download: download ? true : false
      });

    if (error) {
      const diagnostic = safeErrorDetails(error, operation, message);
      console.error('Storage diagnostic', diagnostic);
      throw createDiagnosticError(operation, error, message);
    }

    return data.signedUrl;
  } catch (error) {
    if (error.diagnostic) throw error;

    const diagnostic = safeErrorDetails(error, operation, message);
    console.error('Storage diagnostic', diagnostic);
    throw createDiagnosticError(operation, error, message);
  }
}

function createDownloadUrl(storagePath) {
  return createSignedFileUrl(storagePath, true);
}

function createPreviewUrl(storagePath) {
  return createSignedFileUrl(storagePath, false);
}

module.exports = {
  createDownloadUrl,
  createPreviewUrl,
  removeFile,
  uploadFile
};
