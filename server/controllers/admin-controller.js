const mongoose = require('mongoose');
const ActivityLog = require('../models/activity-log');
const File = require('../models/file');
const User = require('../models/user');
const { recordActivity } = require('../services/activity-service');

async function recordActivitySafely(activity) {
  try {
    await recordActivity(activity);
  } catch {
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const allowedActivityActions = new Set([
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

function safeActivityMetadata(metadata) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return {};
  }

  const safeMetadata = {};

  if (typeof metadata.filename === 'string') {
    safeMetadata.filename = metadata.filename;
  }

  if (typeof metadata.mimeType === 'string') {
    safeMetadata.mimeType = metadata.mimeType;
  }

  if (Number.isFinite(metadata.size)) {
    safeMetadata.size = metadata.size;
  }

  if (typeof metadata.permission === 'string') {
    safeMetadata.permission = metadata.permission;
  }

  if (typeof metadata.reason === 'string') {
    safeMetadata.reason = metadata.reason;
  }

  return safeMetadata;
}

async function getDashboardStats(request, response, next) {
  try {
    const [totalUsers, totalFiles, storageResult] = await Promise.all([
      User.countDocuments(),
      File.countDocuments(),
      File.aggregate([
        {
          $group: {
            _id: null,
            totalStorageBytes: { $sum: '$size' }
          }
        }
      ])
    ]);

    return response.status(200).json({
      stats: {
        totalUsers,
        totalFiles,
        totalStorageBytes: storageResult[0]?.totalStorageBytes || 0
      }
    });
  } catch (error) {
    return next(error);
  }
}

async function listUsers(request, response, next) {
  const pageValue = request.query.page;
  const limitValue = request.query.limit;
  const searchValue = request.query.search;
  const page = pageValue === undefined ? 1 : Number(pageValue);
  const limit = limitValue === undefined ? 20 : Number(limitValue);

  if (!Number.isInteger(page) || page < 1) {
    return response.status(400).json({ error: 'Page must be a positive integer' });
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return response.status(400).json({ error: 'Limit must be an integer between 1 and 100' });
  }

  if (searchValue !== undefined && typeof searchValue !== 'string') {
    return response.status(400).json({ error: 'Search must be a text value' });
  }

  if (typeof searchValue === 'string' && searchValue.length > 100) {
    return response.status(400).json({ error: 'Search must not exceed 100 characters' });
  }

  const filter = {};

  if (typeof searchValue === 'string' && searchValue.length > 0) {
    const searchRegex = new RegExp(escapeRegex(searchValue), 'i');
    filter.$or = [
      { name: searchRegex },
      { email: searchRegex }
    ];
  }

  const skip = (page - 1) * limit;

  try {
    const [users, totalUsers] = await Promise.all([
      User.find(filter)
        .select('_id name email role isActive createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter)
    ]);

    return response.status(200).json({
      users: users.map((user) => ({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive !== false,
        createdAt: user.createdAt
      })),
      pagination: {
        page,
        limit,
        totalUsers,
        totalPages: Math.ceil(totalUsers / limit)
      }
    });
  } catch (error) {
    return next(error);
  }
}

async function setUserStatus(request, response, next) {
  const { id } = request.params;
  const body = request.body;

  if (!mongoose.isValidObjectId(id)) {
    return response.status(400).json({ error: 'Invalid user ID' });
  }

  if (
    !body
    || typeof body !== 'object'
    || Array.isArray(body)
    || Object.keys(body).length !== 1
    || !Object.prototype.hasOwnProperty.call(body, 'isActive')
    || typeof body.isActive !== 'boolean'
  ) {
    return response.status(400).json({ error: 'Request body must contain only a Boolean isActive field' });
  }

  try {
    const targetUser = await User.findById(id).select('_id');

    if (!targetUser) {
      return response.status(404).json({ error: 'User not found' });
    }

    if (!body.isActive && targetUser._id.toString() === request.user._id.toString()) {
      return response.status(403).json({ error: 'Administrators cannot disable their own account' });
    }

    const updatedUser = await User.findOneAndUpdate(
      { _id: id },
      { $set: { isActive: body.isActive } },
      {
        new: true,
        runValidators: true,
        timestamps: false,
        upsert: false
      }
    )
      .select('_id name email role isActive')
      .lean();

    if (!updatedUser) {
      return response.status(404).json({ error: 'User not found' });
    }

    await recordActivitySafely({
      actor: request.user._id,
      action: body.isActive ? 'enable_user' : 'disable_user',
      targetUser: updatedUser._id
    });

    return response.status(200).json({
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        isActive: updatedUser.isActive !== false
      }
    });
  } catch (error) {
    return next(error);
  }
}

async function listActivityLogs(request, response, next) {
  const pageValue = request.query.page;
  const limitValue = request.query.limit;
  const actionValue = request.query.action;
  const page = pageValue === undefined ? 1 : Number(pageValue);
  const limit = limitValue === undefined ? 20 : Number(limitValue);

  if (!Number.isInteger(page) || page < 1) {
    return response.status(400).json({ error: 'Page must be a positive integer' });
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return response.status(400).json({ error: 'Limit must be an integer between 1 and 100' });
  }

  if (actionValue !== undefined && (
    typeof actionValue !== 'string'
    || !allowedActivityActions.has(actionValue)
  )) {
    return response.status(400).json({ error: 'Invalid activity action' });
  }

  const filter = actionValue === undefined ? {} : { action: actionValue };
  const skip = (page - 1) * limit;

  try {
    const [activities, totalActivities] = await Promise.all([
      ActivityLog.find(filter)
        .select('_id actor action targetUser file metadata createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ActivityLog.countDocuments(filter)
    ]);

    return response.status(200).json({
      activities: activities.map((activity) => ({
        id: activity._id,
        actorId: activity.actor,
        action: activity.action,
        targetUserId: activity.targetUser,
        fileId: activity.file,
        metadata: safeActivityMetadata(activity.metadata),
        createdAt: activity.createdAt
      })),
      pagination: {
        page,
        limit,
        totalActivities,
        totalPages: Math.ceil(totalActivities / limit)
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getDashboardStats,
  listActivityLogs,
  listUsers,
  setUserStatus
};
