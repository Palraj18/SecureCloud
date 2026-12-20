const ActivityLog = require('../models/activity-log');

const allowedActions = new Set([
  'register',
  'login',
  'logout',
  'upload',
  'download',
  'delete',
  'share',
  'revoke_share',
  'version_upload',
  'version_restore',
  'enable_user',
  'disable_user'
]);

const allowedMetadataFields = new Set([
  'filename',
  'mimeType',
  'size',
  'permission',
  'reason'
]);

function sanitizeMetadata(metadata) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(metadata)
      .filter(([key]) => allowedMetadataFields.has(key))
  );
}

async function recordActivity({ actor, action, targetUser, file, metadata } = {}) {
  if (!actor) {
    throw new Error('Activity actor is required');
  }

  if (!allowedActions.has(action)) {
    throw new Error('Activity action is not allowed');
  }

  const activity = {
    actor,
    action,
    metadata: sanitizeMetadata(metadata)
  };

  if (targetUser !== undefined) {
    activity.targetUser = targetUser;
  }

  if (file !== undefined) {
    activity.file = file;
  }

  return ActivityLog.create(activity);
}

module.exports = { recordActivity };
