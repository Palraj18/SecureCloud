
async function apiRequest(endpoint, options = {}) {
  let response

  try {
    response = await fetch(endpoint, {
      ...options,
      credentials: 'include',
      headers: {
        ...(options.body instanceof FormData
          ? {}
          : { 'Content-Type': 'application/json' }),
        ...options.headers,
      },
    })
  } catch {
    throw new Error('Cannot connect to SecureCloud server. Please try again.')
  }

  if (response.status === 204) return null

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.error || data.message || 'Something went wrong.')
  }

  return data
}

// Handles protected file responses such as PDF previews.
async function apiBlobRequest(endpoint) {
  let response

  try {
    response = await fetch(endpoint, {
      credentials: 'include',
    })
  } catch {
    throw new Error('Cannot connect to SecureCloud server. Please try again.')
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new Error(data.error || data.message || 'Unable to preview file.')
  }

  return response.blob()
}

// Authentication
export function registerUser(userData) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData),
  })
}

export function loginUser(credentials) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
}

export function getCurrentUser() {
  return apiRequest('/api/auth/me')
}

export function logoutUser() {
  return apiRequest('/api/auth/logout', {
    method: 'POST',
  })
}

// File management
export function getMyFiles() {
  return apiRequest('/api/files')
}

export function getSharedFiles() {
  return apiRequest('/api/files/shared')
}

export function uploadFile(file) {
  const formData = new FormData()
  formData.append('file', file)

  return apiRequest('/api/files', {
    method: 'POST',
    body: formData,
  })
}

export function getFileVersions(fileId) {
  return apiRequest(`/api/files/${fileId}/versions`)
}

export function uploadFileVersion(fileId, file) {
  const formData = new FormData()
  formData.append('file', file)

  return apiRequest(`/api/files/${fileId}/versions`, {
    method: 'POST',
    body: formData,
  })
}

export function restoreFileVersion(fileId, versionNumber) {
  return apiRequest(`/api/files/${fileId}/versions/${versionNumber}/restore`, {
    method: 'PATCH',
  })
}

export function previewFileVersion(fileId, versionNumber) {
  return apiRequest(`/api/files/${fileId}/versions/${versionNumber}/preview`)
}

export function downloadFileVersion(fileId, versionNumber) {
  return apiRequest(`/api/files/${fileId}/versions/${versionNumber}/download`)
}

export function downloadFile(fileId) {
  return apiRequest(`/api/files/${fileId}/download`)
}

export function previewFile(fileId) {
  return apiRequest(`/api/files/${fileId}/preview`)
}

export function deleteFile(fileId) {
  return apiRequest(`/api/files/${fileId}`, {
    method: 'DELETE',
  })
}

// Sharing
export function shareFile(fileId, email, permission, expiresIn = 'never') {
  return apiRequest(`/api/files/${fileId}/share`, {
    method: 'POST',
    body: JSON.stringify({ email, permission, expiresIn }),
  })
}

export function revokeFileShare(fileId, userId) {
  return apiRequest(`/api/files/${fileId}/share/${userId}`, {
    method: 'DELETE',
  })
}

// Administration
export function getAdminStats() {
  return apiRequest('/api/admin/stats')
}

export function getAdminUsers({ page = 1, limit = 20, search = '' } = {}) {
  const query = new URLSearchParams({ page, limit })
  if (search.trim()) query.set('search', search.trim())
  return apiRequest(`/api/admin/users?${query.toString()}`)
}

export function updateAdminUserStatus(userId, isActive) {
  return apiRequest(`/api/admin/users/${userId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  })
}

export function getAdminActivity({ page = 1, limit = 10 } = {}) {
  const query = new URLSearchParams({ page, limit })
  return apiRequest(`/api/admin/activity?${query.toString()}`)
}
