function getUserIdString(user) {
  if (!user || user._id === undefined || user._id === null) {
    return null;
  }

  return user._id.toString();
}

function isFileOwner(file, user) {
  if (!file || file.owner === undefined || file.owner === null) {
    return false;
  }

  const userId = getUserIdString(user);

  return userId !== null && file.owner.toString() === userId;
}

function findAnyUserShareEntry(file, user) {
  const userId = getUserIdString(user);

  if (!file || !Array.isArray(file.sharedWith) || userId === null) {
    return null;
  }

  return file.sharedWith.find((share) => (
    share && share.user !== undefined && share.user !== null
      && (share.user._id || share.user).toString() === userId
  )) || null;
}

function isShareExpired(share, now = Date.now()) {
  if (!share || share.expiresAt === undefined || share.expiresAt === null) {
    return false;
  }

  const expiresAt = new Date(share.expiresAt).getTime();

  return !Number.isFinite(expiresAt) || expiresAt <= now;
}

function findUserShareEntry(file, user) {
  const share = findAnyUserShareEntry(file, user);

  return share && !isShareExpired(share) ? share : null;
}

function canUserDownload(file, user) {
  if (isFileOwner(file, user)) {
    return true;
  }

  const shareEntry = findUserShareEntry(file, user);

  return shareEntry?.permission === 'download';
}

module.exports = {
  canUserDownload,
  findAnyUserShareEntry,
  findUserShareEntry,
  isShareExpired,
  isFileOwner
};
