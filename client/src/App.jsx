import { useEffect, useState, useCallback } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import {
  loginUser,
  registerUser,
  getCurrentUser,
  logoutUser,
  getMyFiles,
  getSharedFiles,
  uploadFile,
  downloadFile,
  previewFile,
  deleteFile,
  shareFile,
  revokeFileShare,
  getFileVersions,
  uploadFileVersion,
  restoreFileVersion,
  previewFileVersion,
  downloadFileVersion,
  getAdminStats,
  getAdminUsers,
  updateAdminUserStatus,
  getAdminActivity,
} from './api'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import './App.css'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function BrandMark() {
  return (
    <span className="brand-mark">
      <i /><i /><i />
    </span>
  )
}

function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

function formatDate(date) {
  return date ? new Date(date).toLocaleDateString() : '—'
}

function formatShareExpiry(share) {
  if (share.status === 'expired') return 'Expired'
  if (!share.expiresAt) return 'No expiry'

  const expiresAt = new Date(share.expiresAt)
  const remainingMs = expiresAt.getTime() - Date.now()

  if (!Number.isFinite(expiresAt.getTime()) || remainingMs <= 0) return 'Expired'

  const remainingHours = Math.ceil(remainingMs / (60 * 60 * 1000))
  const remaining = remainingHours < 24
    ? `${remainingHours}h remaining`
    : `${Math.ceil(remainingHours / 24)}d remaining`

  return `Expires ${formatDate(share.expiresAt)} · ${remaining}`
}

function getFileIcon(filename = '') {
  const extension = filename.split('.').pop().toLowerCase()

  if (extension === 'pdf') return '📕'
  if (['doc', 'docx'].includes(extension)) return '📘'
  if (['xls', 'xlsx', 'csv'].includes(extension)) return '📗'
  if (['ppt', 'pptx'].includes(extension)) return '📙'
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension)) return '🖼️'

  return '📄'
}

function isPdf(file) {
  return file.mimeType === 'application/pdf' ||
    file.originalFilename?.toLowerCase().endsWith('.pdf')
}

function ThemeToggle({ theme, onToggle }) {
  return (
    <button className="theme-toggle" type="button" onClick={onToggle}>
      {theme === 'dark' ? '☼ Light' : '◐ Dark'}
    </button>
  )
}

function AuthPanel({
  title,
  description,
  children,
  onSubmit,
  buttonLabel,
  footer,
  error,
  success,
  loading
}) {
  return (
    <section className="auth-panel">
      <div className="panel-heading">
        <span className="eyebrow">SECURECLOUD</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      <form onSubmit={onSubmit} noValidate>
        {children}

        {error && <p className="field-error" role="alert">{error}</p>}
        {success && <p className="success-message">{success}</p>}

        <button className="primary-button" type="submit" disabled={loading}>
          {loading ? 'Please wait...' : buttonLabel}
        </button>
      </form>

      <div className="panel-footer">{footer}</div>
    </section>
  )
}

/* LOGIN */

function LoginForm({ onNavigate, onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')

    if (!emailPattern.test(email.trim()) || !password) {
      setError('Enter a valid email address and password.')
      return
    }

    try {
      setLoading(true)

      const data = await loginUser({
        email: email.trim(),
        password
      })

      onLogin(data.user)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthPanel
      title="Welcome back"
      description="Sign in to access your secure files."
      onSubmit={submit}
      buttonLabel="Sign in"
      error={error}
      loading={loading}
      footer={
        <>
          <span>New to SecureCloud? </span>
          <button
            className="text-button"
            type="button"
            onClick={() => onNavigate('register')}
          >
            Create an account
          </button>
        </>
      }
    >
      <div className="field-group">
        <label>Email address</label>
        <div className="input-shell">
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
      </div>

      <div className="field-group">
        <label>Password</label>
        <div className="input-shell">
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Enter password"
          />
        </div>
      </div>
    </AuthPanel>
  )
}

/* REGISTER */

function RegisterForm({ onNavigate }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (
      name.trim().length < 2 ||
      !emailPattern.test(email.trim()) ||
      password.length < 8 ||
      password.length > 128
    ) {
      setError('Enter a valid name, email and password (8–128 characters).')
      return
    }

    try {
      setLoading(true)

      await registerUser({
        name: name.trim(),
        email: email.trim(),
        password
      })

      setSuccess('Account created! You can now sign in.')
      setTimeout(() => onNavigate('login'), 1200)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthPanel
      title="Create your account"
      description="Join SecureCloud and keep your files organized."
      onSubmit={submit}
      buttonLabel="Create account"
      error={error}
      success={success}
      loading={loading}
      footer={
        <>
          <span>Already registered? </span>
          <button
            className="text-button"
            type="button"
            onClick={() => onNavigate('login')}
          >
            Sign in
          </button>
        </>
      }
    >
      <div className="field-group">
        <label>Full name</label>
        <div className="input-shell">
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Your name"
          />
        </div>
      </div>

      <div className="field-group">
        <label>Email address</label>
        <div className="input-shell">
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
      </div>

      <div className="field-group">
        <label>Password</label>
        <div className="input-shell">
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
          />
        </div>
      </div>
    </AuthPanel>
  )
}

/* SIDEBAR */

function Sidebar({ page, setPage, user, onLogout, loggingOut }) {
  const items = [
    { id: 'dashboard', label: 'Dashboard', icon: '▦' },
    { id: 'files', label: 'My Files', icon: '▤' },
    { id: 'shared', label: 'Shared with me', icon: '⇄' },
  ]

  if (user.role === 'admin') {
    items.push({
      id: 'admin',
      label: 'Administration',
      icon: '⚙'
    })
  }

  return (
    <aside className="dashboard-sidebar">
      <a
        className="brand dashboard-brand"
        href="#dashboard"
        onClick={e => e.preventDefault()}
      >
        <BrandMark />
        <span>SecureCloud</span>
      </a>

      <p className="sidebar-label">WORKSPACE</p>

      <nav className="sidebar-nav">
        {items.map(item => (
          <button
            key={item.id}
            type="button"
            className={`nav-item ${page === item.id ? 'active' : ''}`}
            onClick={() => setPage(item.id)}
          >
            <span>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="profile-card">
          <div className="avatar">
            {user.name?.charAt(0).toUpperCase()}
          </div>

          <div className="profile-info">
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
        </div>

        <button
          className="nav-item logout-button"
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
        >
          <span>↪</span>
          {loggingOut ? 'Logging out...' : 'Log out'}
        </button>
      </div>
    </aside>
  )
}

/* FILE TABLE */

function FileTable({
  files,
  onPreview,
  onDownload,
  onDelete,
  onShare,
  onManageAccess,
  onVersionHistory,
  busyId,
  allowDelete = true,
  allowShare = true,
  allowManageAccess = true
}) {
  if (!files.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📂</div>
        <h3>No files found</h3>
        <p>Your files will appear here when available.</p>
      </div>
    )
  }

  return (
    <div className="table-wrap">
      <table className="file-table">
        <thead>
          <tr>
            <th>NAME</th>
            <th>SIZE</th>
            <th>DATE ADDED</th>
            <th>ACTIONS</th>
          </tr>
        </thead>

        <tbody>
          {files.map(file => {
            const fileId = file._id || file.id
            const readOnly = file.permission === 'read'

            return (
              <tr key={fileId}>
                <td>
                  <div className="file-name">
                    <span className="file-icon">
                      {getFileIcon(file.originalFilename)}
                    </span>
                    <span className="file-name-details">
                      <span>{file.originalFilename}</span>
                      {file.permission && <small className="file-expiry-status">{formatShareExpiry(file)}</small>}
                    </span>
                  </div>
                </td>

                <td>{formatSize(file.size)}</td>
                <td>{formatDate(file.createdAt)}</td>

                <td>
                  <div className="file-actions">
                    {isPdf(file) && (
                      <button
                        type="button"
                        onClick={() => onPreview(file)}
                        disabled={busyId === fileId}
                      >
                        Preview
                      </button>
                    )}

                    {onVersionHistory && (
                      <button
                        type="button"
                        onClick={() => onVersionHistory(file)}
                        disabled={busyId === fileId}
                      >
                        Versions
                      </button>
                    )}

                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => onDownload(file)}
                        disabled={busyId === fileId}
                      >
                        Download
                      </button>
                    )}

                    {readOnly && (
                      <span className="permission-label">
                        Read only
                      </span>
                    )}

                    {allowShare && onShare && (
                      <button
                        type="button"
                        onClick={() => onShare(file)}
                        disabled={busyId === fileId}
                      >
                        Share
                      </button>
                    )}

                    {allowManageAccess && onManageAccess && (
                      <button
                        type="button"
                        onClick={() => onManageAccess(file)}
                        disabled={busyId === fileId}
                      >
                        Manage access
                      </button>
                    )}

                    {allowDelete && (
                      <button
                        className="danger-action"
                        type="button"
                        onClick={() => onDelete(file)}
                        disabled={busyId === fileId}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function AdminPanel({ user }) {
  const [stats, setStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState('')
  const [users, setUsers] = useState([])
  const [userPage, setUserPage] = useState(1)
  const [userPagination, setUserPagination] = useState(null)
  const [userSearch, setUserSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [usersLoading, setUsersLoading] = useState(true)
  const [usersError, setUsersError] = useState('')
  const [statusBusyId, setStatusBusyId] = useState('')
  const [statusNotice, setStatusNotice] = useState('')
  const [activity, setActivity] = useState([])
  const [activityPage, setActivityPage] = useState(1)
  const [activityPagination, setActivityPagination] = useState(null)
  const [activityLoading, setActivityLoading] = useState(true)
  const [activityError, setActivityError] = useState('')

  useEffect(() => {
    let active = true
    setStatsLoading(true)
    getAdminStats()
      .then(data => { if (active) setStats(data.stats) })
      .catch(error => { if (active) setStatsError(error.message) })
      .finally(() => { if (active) setStatsLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    setUsersLoading(true)
    setUsersError('')
    getAdminUsers({ page: userPage, limit: 10, search: appliedSearch })
      .then(data => {
        if (!active) return
        setUsers(data.users || [])
        setUserPagination(data.pagination || null)
      })
      .catch(error => { if (active) setUsersError(error.message) })
      .finally(() => { if (active) setUsersLoading(false) })
    return () => { active = false }
  }, [userPage, appliedSearch])

  useEffect(() => {
    let active = true
    setActivityLoading(true)
    setActivityError('')
    getAdminActivity({ page: activityPage, limit: 10 })
      .then(data => {
        if (!active) return
        setActivity(data.activities || [])
        setActivityPagination(data.pagination || null)
      })
      .catch(error => { if (active) setActivityError(error.message) })
      .finally(() => { if (active) setActivityLoading(false) })
    return () => { active = false }
  }, [activityPage])

  function applySearch(event) {
    event.preventDefault()
    setUserPage(1)
    setAppliedSearch(userSearch.trim())
  }

  async function toggleUserStatus(targetUser) {
    const nextStatus = !targetUser.isActive
    const action = nextStatus ? 'activate' : 'deactivate'
    if (!window.confirm(`${action[0].toUpperCase()}${action.slice(1)} ${targetUser.name}'s account?`)) return

    setStatusBusyId(targetUser.id)
    setUsersError('')
    setStatusNotice('')
    try {
      const data = await updateAdminUserStatus(targetUser.id, nextStatus)
      setUsers(current => current.map(item => (
        item.id === targetUser.id ? { ...item, isActive: data.user.isActive } : item
      )))
      setStatusNotice(`${data.user.name}'s account is now ${data.user.isActive ? 'active' : 'disabled'}.`)
    } catch (error) {
      setUsersError(error.message)
    } finally {
      setStatusBusyId('')
    }
  }

  function formatActivityDate(value) {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString()
  }

  return (
    <div className="admin-panel">
      <section className="admin-stat-grid" aria-label="Dashboard statistics">
        <article className="admin-stat-card"><span className="admin-stat-label">REGISTERED USERS</span><strong>{statsLoading ? '…' : (stats?.totalUsers ?? '—')}</strong><span className="admin-stat-mark">USERS</span></article>
        <article className="admin-stat-card"><span className="admin-stat-label">UPLOADED FILES</span><strong>{statsLoading ? '…' : (stats?.totalFiles ?? '—')}</strong><span className="admin-stat-mark">FILES</span></article>
        <article className="admin-stat-card"><span className="admin-stat-label">STORAGE USED</span><strong>{statsLoading ? '…' : formatSize(stats?.totalStorageBytes || 0)}</strong><span className="admin-stat-mark">CLOUD</span></article>
      </section>
      {statsError && <div className="alert-error" role="alert">Statistics unavailable: {statsError}</div>}

      <section className="content-card admin-section">
        <div className="section-heading admin-section-heading">
          <div><h2>User management</h2><p>Search accounts and manage access status.</p></div>
          <form className="admin-search" onSubmit={applySearch}>
            <label className="sr-only" htmlFor="admin-user-search">Search users</label>
            <input id="admin-user-search" value={userSearch} onChange={event => setUserSearch(event.target.value)} placeholder="Search name or email" maxLength={100} />
            <button type="submit" className="admin-secondary-button">Search</button>
          </form>
        </div>
        {usersError && <div className="alert-error" role="alert">{usersError}</div>}
        {statusNotice && <div className="alert-success" role="status">{statusNotice}</div>}
        {usersLoading ? <p className="admin-state">Loading users…</p> : users.length === 0 ? (
          <div className="admin-state"><strong>No users found</strong><span>Try a different search.</span></div>
        ) : (
          <div className="table-wrap">
            <table className="file-table admin-users-table">
              <thead><tr><th>USER</th><th>ROLE</th><th>STATUS</th><th>REGISTERED</th><th>ACTION</th></tr></thead>
              <tbody>{users.map(targetUser => <tr key={targetUser.id}>
                <td><div className="admin-user-cell"><span className="avatar">{targetUser.name?.charAt(0).toUpperCase() || '?'}</span><span><strong>{targetUser.name}</strong><small>{targetUser.email}</small></span></div></td>
                <td><span className={`admin-role-badge ${targetUser.role === 'admin' ? 'is-admin' : ''}`}>{targetUser.role}</span></td>
                <td><span className={`admin-status ${targetUser.isActive ? 'is-active' : 'is-disabled'}`}><i />{targetUser.isActive ? 'Active' : 'Disabled'}</span></td>
                <td>{formatDate(targetUser.createdAt)}</td>
                <td><button className={`admin-status-button ${targetUser.isActive ? 'deactivate' : 'activate'}`} type="button" onClick={() => toggleUserStatus(targetUser)} disabled={statusBusyId === targetUser.id || (targetUser.id === String(user.id) && targetUser.isActive)}>{statusBusyId === targetUser.id ? 'Saving…' : targetUser.isActive ? 'Deactivate' : 'Activate'}</button></td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
        <AdminPagination page={userPagination?.page || userPage} totalPages={userPagination?.totalPages || 0} onPage={setUserPage} label="users" />
      </section>

      <section className="content-card admin-section">
        <div className="section-heading"><div><h2>Activity log</h2><p>Recent account and file events.</p></div><span className="admin-live-label"><i /> LIVE RECORDS</span></div>
        {activityError && <div className="alert-error" role="alert">Activity log unavailable: {activityError}</div>}
        {activityLoading ? <p className="admin-state">Loading activity…</p> : activity.length === 0 ? (
          <div className="admin-state"><strong>No activity yet</strong><span>Events will appear here as SecureCloud is used.</span></div>
        ) : (
          <div className="table-wrap">
            <table className="file-table admin-activity-table">
              <thead><tr><th>EVENT</th><th>ACTOR</th><th>DETAILS</th><th>DATE</th></tr></thead>
              <tbody>{activity.map(item => <tr key={item.id}>
                <td><span className="activity-action">{item.action.replaceAll('_', ' ')}</span></td>
                <td><code>{String(item.actorId || '—').slice(-8)}</code></td>
                <td>{item.metadata?.filename || item.metadata?.reason || item.metadata?.permission || (item.targetUserId ? `User ${String(item.targetUserId).slice(-8)}` : item.fileId ? `File ${String(item.fileId).slice(-8)}` : '—')}</td>
                <td>{formatActivityDate(item.createdAt)}</td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
        <AdminPagination page={activityPagination?.page || activityPage} totalPages={activityPagination?.totalPages || 0} onPage={setActivityPage} label="activity entries" />
      </section>
    </div>
  )
}

function AdminPagination({ page, totalPages, onPage, label }) {
  if (totalPages <= 1) return null
  return <div className="admin-pagination"><span>Page {page} of {totalPages}</span><div><button type="button" className="admin-secondary-button" onClick={() => onPage(current => Math.max(1, current - 1))} disabled={page <= 1}>Previous</button><button type="button" className="admin-secondary-button" onClick={() => onPage(current => Math.min(totalPages, current + 1))} disabled={page >= totalPages}>Next {label}</button></div></div>
}

/* DASHBOARD */

function Dashboard({ user, onLogout }) {
  const [page, setPage] = useState('dashboard')
  const [files, setFiles] = useState([])
  const [sharedFiles, setSharedFiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [busyId, setBusyId] = useState(null)

  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [shareTarget, setShareTarget] = useState(null)
  const [shareEmail, setShareEmail] = useState('')
  const [sharePermission, setSharePermission] = useState('read')
  const [shareDuration, setShareDuration] = useState('never')
  const [sharing, setSharing] = useState(false)

  const [previewTarget, setPreviewTarget] = useState(null)
  const [previewPageNumber, setPreviewPageNumber] = useState(1)
  const [previewNumPages, setPreviewNumPages] = useState(0)
  const [previewScale, setPreviewScale] = useState(1)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [versionTarget, setVersionTarget] = useState(null)
  const [versionHistory, setVersionHistory] = useState(null)
  const [versionHistoryLoading, setVersionHistoryLoading] = useState(false)
  const [versionHistoryError, setVersionHistoryError] = useState('')
  const [versionBusy, setVersionBusy] = useState(false)
  const [manageTarget, setManageTarget] = useState(null)
  const [revokingUserId, setRevokingUserId] = useState(null)

  const loadFiles = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await getMyFiles()
      setFiles(data.files || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadSharedFiles = useCallback(async () => {
    try {
      const data = await getSharedFiles()
      setSharedFiles(data.files || [])
    } catch (err) {
      setError(err.message)
    }
  }, [])

  const refreshAllFiles = useCallback(async () => {
    await Promise.all([loadFiles(), loadSharedFiles()])
  }, [loadFiles, loadSharedFiles])

  useEffect(() => {
    refreshAllFiles()
  }, [refreshAllFiles])

  /* UPLOAD */

  async function handleUpload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    if (file.size > 50 * 1024 * 1024) {
      setError('File size must not exceed 50 MB.')
      return
    }

    setUploading(true)
    setError('')
    setNotice('')

    try {
      await uploadFile(file)
      setNotice('File uploaded successfully.')
      await loadFiles()
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  /* PDF PREVIEW */

  async function handlePreview(file, versionNumber = null) {
    const id = file._id || file.id

    setBusyId(id)
    setError('')
    setNotice('')
    setPreviewError('')
    setPreviewLoading(true)
    setPreviewPageNumber(1)
    setPreviewNumPages(0)
    setPreviewScale(1)

    try {
      const data = versionNumber === null
        ? await previewFile(id)
        : await previewFileVersion(id, versionNumber)

      if (!data.signedUrl) {
        throw new Error('Preview URL was not returned by the server.')
      }

      setPreviewTarget({
        ...file,
        signedUrl: data.signedUrl,
        originalFilename: data.originalFilename || file.originalFilename,
        versionNumber
      })
    } catch (err) {
      setError(err.message)
      setPreviewLoading(false)
    } finally {
      setBusyId(null)
    }
  }

  /* DOWNLOAD */

  async function handleDownload(file, versionNumber = null) {
    if (file.permission === 'read') {
      setError('This file is shared with read-only permission.')
      return
    }

    const id = file._id || file.id

    setBusyId(id)
    setError('')

    try {
      const data = versionNumber === null
        ? await downloadFile(id)
        : await downloadFileVersion(id, versionNumber)
      const link = document.createElement('a')
      link.href = data.signedUrl
      link.download = data.originalFilename || file.originalFilename
      link.target = '_blank'

      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function openVersionHistory(file) {
    setVersionTarget(file)
    setVersionHistory(null)
    setVersionHistoryError('')
    setVersionHistoryLoading(true)

    try {
      const data = await getFileVersions(file._id || file.id)
      setVersionHistory(data)
    } catch (err) {
      setVersionHistoryError(err.message)
    } finally {
      setVersionHistoryLoading(false)
    }
  }

  async function refreshVersionHistory() {
    if (!versionTarget) return

    const data = await getFileVersions(versionTarget._id || versionTarget.id)
    setVersionHistory(data)
  }

  async function handleVersionUpload(event) {
    const selectedFile = event.target.files?.[0]
    event.target.value = ''

    if (!selectedFile || !versionTarget) return

    if (selectedFile.size > 50 * 1024 * 1024) {
      setVersionHistoryError('File size must not exceed 50 MB.')
      return
    }

    setVersionBusy(true)
    setVersionHistoryError('')
    setNotice('')

    try {
      await uploadFileVersion(versionTarget._id || versionTarget.id, selectedFile)
      setNotice('New file version uploaded.')
      await refreshAllFiles()
      await refreshVersionHistory()
    } catch (err) {
      setVersionHistoryError(err.message)
    } finally {
      setVersionBusy(false)
    }
  }

  async function handleRestoreVersion(version) {
    if (!versionTarget || !window.confirm(`Restore Version ${version.versionNumber} as the current file? Previous versions will be retained.`)) {
      return
    }

    setVersionBusy(true)
    setVersionHistoryError('')
    setNotice('')

    try {
      await restoreFileVersion(versionTarget._id || versionTarget.id, version.versionNumber)
      setNotice(`Version ${version.versionNumber} restored.`)
      await refreshAllFiles()
      await refreshVersionHistory()
    } catch (err) {
      setVersionHistoryError(err.message)
    } finally {
      setVersionBusy(false)
    }
  }

  /* DELETE */

  async function handleDelete(file) {
    const id = file._id || file.id

    if (!window.confirm(`Delete "${file.originalFilename}" permanently?`)) {
      return
    }

    setBusyId(id)
    setError('')
    setNotice('')

    try {
      await deleteFile(id)
      setNotice('File deleted successfully.')
      await refreshAllFiles()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  /* SHARE */

  function openShare(file) {
    setShareTarget(file)
    setShareEmail('')
    setSharePermission('read')
    setShareDuration('never')
    setError('')
    setNotice('')
  }

  function closeShare() {
    if (sharing) return

    setShareTarget(null)
    setShareEmail('')
    setSharePermission('read')
    setShareDuration('never')
  }

  async function handleShareSubmit(event) {
    event.preventDefault()

    if (!shareTarget) return

    const email = shareEmail.trim()

    if (!emailPattern.test(email)) {
      setError('Please enter a valid email address.')
      return
    }

    const fileId = shareTarget._id || shareTarget.id

    setSharing(true)
    setError('')
    setNotice('')

    try {
      await shareFile(fileId, email, sharePermission, shareDuration)

      setNotice(`File sharing updated for ${email}.`)
      setShareTarget(null)
      setShareEmail('')
      setSharePermission('read')
      setShareDuration('never')

      await refreshAllFiles()

      if (manageTarget && (manageTarget._id || manageTarget.id) === fileId) {
        const updated = await getMyFiles()
        const updatedFile = (updated.files || []).find(
          item => (item._id || item.id) === fileId
        )
        setManageTarget(updatedFile || null)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setSharing(false)
    }
  }

  /* MANAGE ACCESS */

  function openManageAccess(file) {
    setManageTarget(file)
    setError('')
    setNotice('')
  }

  async function handleRevokeShare(recipient) {
    if (!manageTarget) return

    const fileId = manageTarget._id || manageTarget.id
    const userId = recipient.userId

    if (!userId) {
      setError('Recipient information is unavailable.')
      return
    }

    if (!window.confirm(`Remove access for ${recipient.email}?`)) {
      return
    }

    setRevokingUserId(userId)
    setError('')
    setNotice('')

    try {
      await revokeFileShare(fileId, userId)

      setNotice(`Access revoked for ${recipient.email}.`)

      const data = await getMyFiles()
      const updatedFiles = data.files || []
      setFiles(updatedFiles)

      const updatedTarget = updatedFiles.find(
        file => (file._id || file.id) === fileId
      )
      setManageTarget(updatedTarget || null)

      await loadSharedFiles()
    } catch (err) {
      setError(err.message)
    } finally {
      setRevokingUserId(null)
    }
  }

  /* LOGOUT */

  async function handleLogout() {
    if (!window.confirm('Are you sure you want to log out?')) {
      return
    }

    setLoggingOut(true)

    try {
      await logoutUser()
      onLogout()
    } catch (err) {
      setError(err.message)
      setLoggingOut(false)
    }
  }

  const totalSize = files.reduce(
    (sum, file) => sum + (file.size || 0),
    0
  )

  return (
    <div className="dashboard-layout">
      <Sidebar
        page={page}
        setPage={setPage}
        user={user}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <span className="eyebrow">YOUR WORKSPACE</span>
            <h1>
              {page === 'dashboard'
                ? 'Dashboard'
                : page === 'files'
                  ? 'My Files'
                  : page === 'shared'
                    ? 'Shared with me'
                    : 'Administration'}
            </h1>
          </div>

          <div className="header-user">
            <span>{user.name}</span>
            <div className="avatar">
              {user.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        {notice && (
          <div className="alert-success" role="status">
            {notice}
          </div>
        )}

        {/* SHARE MODAL */}

        {shareTarget && (
          <div className="share-modal-overlay">
            <section
              className="share-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="share-modal-title"
            >
              <div className="share-modal-header">
                <div>
                  <span className="eyebrow">FILE SHARING</span>
                  <h2 id="share-modal-title">Share your file</h2>
                </div>

                <button
                  type="button"
                  className="share-close"
                  onClick={closeShare}
                  disabled={sharing}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              <p className="share-file-name">
                📄 {shareTarget.originalFilename}
              </p>

              <form onSubmit={handleShareSubmit}>
                <div className="field-group">
                  <label htmlFor="share-email">
                    Recipient email address
                  </label>

                  <input
                    id="share-email"
                    className="share-input"
                    type="email"
                    placeholder="Enter registered user's email"
                    value={shareEmail}
                    onChange={event => setShareEmail(event.target.value)}
                    required
                    disabled={sharing}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="share-permission">
                    Access permission
                  </label>

                  <select
                    id="share-permission"
                    className="share-input"
                    value={sharePermission}
                    onChange={event => setSharePermission(event.target.value)}
                    disabled={sharing}
                  >
                    <option value="read">Read only</option>
                    <option value="download">Download</option>
                  </select>
                </div>

                <div className="field-group">
                  <label htmlFor="share-duration">Sharing duration</label>
                  <select
                    id="share-duration"
                    className="share-input"
                    value={shareDuration}
                    onChange={event => setShareDuration(event.target.value)}
                    disabled={sharing}
                  >
                    <option value="24h">24 Hours</option>
                    <option value="7d">7 Days</option>
                    <option value="30d">30 Days</option>
                    <option value="never">No Expiry</option>
                  </select>
                </div>

                <p className="share-help">
                  Read only allows previewing PDFs without SecureCloud's
                  download option. Download permission also allows downloading.
                </p>

                <div className="share-modal-actions">
                  <button
                    type="button"
                    className="share-cancel"
                    onClick={closeShare}
                    disabled={sharing}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="share-submit"
                    disabled={sharing}
                  >
                    {sharing ? 'Sharing...' : 'Share file'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {/* MANAGE ACCESS MODAL */}

        {manageTarget && (
          <div className="share-modal-overlay">
            <section
              className="share-modal manage-access-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="manage-access-title"
            >
              <div className="share-modal-header">
                <div>
                  <span className="eyebrow">ACCESS CONTROL</span>
                  <h2 id="manage-access-title">Manage access</h2>
                </div>

                <button
                  type="button"
                  className="share-close"
                  onClick={() => setManageTarget(null)}
                  disabled={Boolean(revokingUserId)}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              <p className="share-file-name">
                📄 {manageTarget.originalFilename}
              </p>

              <div className="access-list">
                {!manageTarget.sharedWith?.length ? (
                  <div className="empty-access">
                    <span>🔒</span>
                    <h3>No one has access yet</h3>
                    <p>Share this file to give another user access.</p>
                  </div>
                ) : (
                  manageTarget.sharedWith.map(recipient => (
                    <div
                      className="access-recipient"
                      key={recipient.userId}
                    >
                      <div className="access-recipient-info">
                        <strong>{recipient.name || recipient.email}</strong>
                        <span>{recipient.email}</span>
                        <span className={`access-permission ${recipient.permission}`}>
                          {recipient.permission === 'read'
                            ? 'Read only'
                            : 'Download access'}
                        </span>
                        <span className={`access-expiry ${recipient.status === 'expired' ? 'expired' : ''}`}>
                          {formatShareExpiry(recipient)}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="danger-action"
                        onClick={() => handleRevokeShare(recipient)}
                        disabled={Boolean(revokingUserId)}
                      >
                        {revokingUserId === recipient.userId
                          ? 'Removing...'
                          : 'Unshare'}
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="share-modal-actions">
                <button
                  type="button"
                  className="share-cancel"
                  onClick={() => setManageTarget(null)}
                  disabled={Boolean(revokingUserId)}
                >
                  Close
                </button>

                <button
                  type="button"
                  className="share-submit"
                  onClick={() => {
                    const file = manageTarget
                    setManageTarget(null)
                    openShare(file)
                  }}
                  disabled={Boolean(revokingUserId)}
                >
                  + Share with someone
                </button>
              </div>
            </section>
          </div>
        )}

        {/* VERSION HISTORY MODAL */}

        {versionTarget && (
          <div className="share-modal-overlay version-history-overlay">
            <section
              className="share-modal version-history-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="version-history-title"
            >
              <div className="share-modal-header">
                <div>
                  <span className="eyebrow">FILE VERSIONS</span>
                  <h2 id="version-history-title">Version history</h2>
                </div>
                <button
                  type="button"
                  className="share-close"
                  onClick={() => {
                    setVersionTarget(null)
                    setVersionHistory(null)
                    setVersionHistoryError('')
                  }}
                  disabled={versionBusy}
                  aria-label="Close version history"
                >
                  ×
                </button>
              </div>

              <p className="share-file-name">📄 {versionTarget.originalFilename}</p>

              {versionHistoryError && (
                <div className="alert-error" role="alert">{versionHistoryError}</div>
              )}

              {versionHistoryLoading ? (
                <p className="loading-text">Loading version history…</p>
              ) : !versionHistory ? (
                <div className="version-empty-state">
                  <p>Version history could not be loaded.</p>
                  <button type="button" className="share-submit" onClick={() => openVersionHistory(versionTarget)}>Try again</button>
                </div>
              ) : (
                <>
                  {!versionTarget.permission && (
                    <label className="upload-button version-upload-button">
                      {versionBusy ? 'Working…' : '+ Upload new version'}
                      <input
                        type="file"
                        hidden
                        onChange={handleVersionUpload}
                        disabled={versionBusy}
                      />
                    </label>
                  )}

                  {!versionHistory.versions?.length ? (
                    <div className="version-empty-state"><p>No versions are available.</p></div>
                  ) : (
                    <div className="version-list">
                      {[...versionHistory.versions]
                        .sort((first, second) => second.versionNumber - first.versionNumber)
                        .map(version => {
                          const versionFile = {
                            ...versionTarget,
                            originalFilename: version.originalFilename,
                            mimeType: version.mimeType,
                            size: version.size
                          }
                          const canDownloadVersion = !versionTarget.permission || versionTarget.permission === 'download'
                          const uploader = String(version.uploadedBy || '')

                          return (
                            <article className="version-row" key={version.versionNumber}>
                              <div className="version-summary">
                                <div className="version-heading">
                                  <strong>Version {version.versionNumber}</strong>
                                  {version.isCurrent && <span className="version-current-badge">Current</span>}
                                </div>
                                <span className="version-filename">{version.originalFilename}</span>
                                <div className="version-details">
                                  <span>{formatSize(version.size)}</span>
                                  <span>{formatDate(version.uploadedAt)}</span>
                                  <span>Uploader · {uploader ? uploader.slice(-8) : '—'}</span>
                                </div>
                              </div>
                              <div className="version-actions">
                                {isPdf(version) && (
                                  <button type="button" className="version-action-button" onClick={() => handlePreview(versionFile, version.versionNumber)} disabled={versionBusy}>
                                    Preview
                                  </button>
                                )}
                                {canDownloadVersion ? (
                                  <button type="button" className="version-action-button" onClick={() => handleDownload(versionFile, version.versionNumber)} disabled={versionBusy}>
                                    Download
                                  </button>
                                ) : <span className="permission-label">Read only</span>}
                                {!versionTarget.permission && !version.isCurrent && (
                                  <button type="button" className="version-action-button restore" onClick={() => handleRestoreVersion(version)} disabled={versionBusy}>
                                    Restore
                                  </button>
                                )}
                              </div>
                            </article>
                          )
                        })}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}

        {/* PDF PREVIEW MODAL */}

        {previewTarget && (
          <div className="share-modal-overlay preview-modal-overlay">
            <section
              className="preview-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="preview-modal-title"
            >
              <div className="preview-modal-header">
                <div>
                  <span className="eyebrow">DOCUMENT PREVIEW</span>
                  <h2 id="preview-modal-title">
                    {previewTarget.originalFilename}
                  </h2>
                </div>

                <button
                  type="button"
                  className="share-close"
                  onClick={() => {
                    setPreviewTarget(null)
                    setPreviewError('')
                    setPreviewLoading(false)
                  }}
                  aria-label="Close preview"
                >
                  ×
                </button>
              </div>

              <div className="preview-controls" aria-label="PDF preview controls">
                <div className="preview-control-group">
                  <button
                    className="preview-control-button"
                    type="button"
                    onClick={() => setPreviewPageNumber(number => Math.max(1, number - 1))}
                    disabled={previewPageNumber <= 1 || previewLoading}
                    aria-label="Previous page"
                    title="Previous page"
                  >
                    ‹
                  </button>
                  <span className="preview-page-count">
                    Page {previewNumPages ? previewPageNumber : '—'} of {previewNumPages || '—'}
                  </span>
                  <button
                    className="preview-control-button"
                    type="button"
                    onClick={() => setPreviewPageNumber(number => Math.min(previewNumPages, number + 1))}
                    disabled={!previewNumPages || previewPageNumber >= previewNumPages || previewLoading}
                    aria-label="Next page"
                    title="Next page"
                  >
                    ›
                  </button>
                </div>
                <div className="preview-control-group">
                  <button
                    className="preview-control-button"
                    type="button"
                    onClick={() => setPreviewScale(scale => Math.max(0.6, Number((scale - 0.1).toFixed(1))))}
                    disabled={previewScale <= 0.6 || previewLoading}
                    aria-label="Zoom out"
                    title="Zoom out"
                  >
                    −
                  </button>
                  <span className="preview-zoom-level">{Math.round(previewScale * 100)}%</span>
                  <button
                    className="preview-control-button"
                    type="button"
                    onClick={() => setPreviewScale(scale => Math.min(1.8, Number((scale + 0.1).toFixed(1))))}
                    disabled={previewScale >= 1.8 || previewLoading}
                    aria-label="Zoom in"
                    title="Zoom in"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="preview-modal-body">
                {previewError ? (
                  <div className="preview-error" role="alert">
                    <strong>Preview unavailable</strong>
                    <span>{previewError}</span>
                  </div>
                ) : (
                  <Document
                    className="pdf-preview-document"
                    file={previewTarget.signedUrl}
                    loading={<div className="preview-loading">Loading secure PDF preview…</div>}
                    error={<div className="preview-error" role="alert">Unable to render this PDF. The preview link may have expired. Close and reopen the preview.</div>}
                    noData={<div className="preview-error" role="alert">No PDF data was returned.</div>}
                    onLoadSuccess={({ numPages }) => {
                      setPreviewNumPages(numPages)
                      setPreviewPageNumber(1)
                      setPreviewLoading(false)
                    }}
                    onLoadError={() => {
                      setPreviewLoading(false)
                      setPreviewError('The PDF could not be read. Its signed preview link may have expired; close and reopen the preview.')
                    }}
                    onSourceError={() => {
                      setPreviewLoading(false)
                      setPreviewError('The PDF could not be fetched. Its signed preview link may have expired; close and reopen the preview.')
                    }}
                  >
                    <Page
                      className="pdf-preview-page"
                      pageNumber={previewPageNumber}
                      width={Math.min(900, Math.max(260, window.innerWidth - 56))}
                      scale={previewScale}
                      renderTextLayer
                      renderAnnotationLayer={false}
                      onLoadError={() => {
                        setPreviewError('This page could not be loaded. The signed preview link may have expired; close and reopen the preview.')
                      }}
                      onRenderError={() => {
                        setPreviewError('This page could not be rendered. Close and reopen the preview to try again.')
                      }}
                    />
                  </Document>
                )}
              </div>
            </section>
          </div>
        )}

        {/* DASHBOARD PAGE */}

        {page === 'dashboard' && (
          <>
            <section className="welcome-banner">
              <div>
                <span className="eyebrow">SECURE STORAGE</span>
                <h2>Welcome back, {user.name}!</h2>
                <p>
                  Your files are safe, organized and ready whenever
                  you need them.
                </p>
              </div>

              <label className="upload-button">
                {uploading ? 'Uploading...' : '+ Upload file'}
                <input
                  type="file"
                  hidden
                  onChange={handleUpload}
                  disabled={uploading}
                />
              </label>
            </section>

            <section className="stats-grid">
              <article className="stat-card">
                <span className="stat-icon">📁</span>
                <p>Total files</p>
                <h2>{files.length}</h2>
              </article>

              <article className="stat-card">
                <span className="stat-icon">💾</span>
                <p>Storage used</p>
                <h2>{formatSize(totalSize)}</h2>
              </article>

              <article className="stat-card">
                <span className="stat-icon">🔗</span>
                <p>Shared with me</p>
                <h2>{sharedFiles.length}</h2>
              </article>
            </section>

            <section className="content-card">
              <div className="section-heading">
                <div>
                  <h2>Recent files</h2>
                  <p>Your recently uploaded files</p>
                </div>

                <button
                  className="text-button"
                  type="button"
                  onClick={() => setPage('files')}
                >
                  View all
                </button>
              </div>

              {loading ? (
                <p className="loading-text">Loading files...</p>
              ) : (
                <FileTable
                  files={files.slice(0, 5)}
                  onPreview={handlePreview}
                  onDownload={handleDownload}
                  onDelete={handleDelete}
                  onShare={openShare}
                  onManageAccess={openManageAccess}
                  onVersionHistory={openVersionHistory}
                  busyId={busyId}
                />
              )}
            </section>
          </>
        )}

        {/* MY FILES PAGE */}

        {page === 'files' && (
          <section className="content-card">
            <div className="section-heading">
              <div>
                <h2>All your files</h2>
                <p>Manage your uploaded documents securely.</p>
              </div>

              <label className="upload-button">
                {uploading ? 'Uploading...' : '+ Upload file'}
                <input
                  type="file"
                  hidden
                  onChange={handleUpload}
                  disabled={uploading}
                />
              </label>
            </div>

            {loading ? (
              <p className="loading-text">Loading files...</p>
            ) : (
              <FileTable
                files={files}
                onPreview={handlePreview}
                onDownload={handleDownload}
                onDelete={handleDelete}
                onShare={openShare}
                onManageAccess={openManageAccess}
                onVersionHistory={openVersionHistory}
                busyId={busyId}
              />
            )}
          </section>
        )}

        {/* SHARED FILES PAGE */}

        {page === 'shared' && (
          <section className="content-card">
            <div className="section-heading">
              <div>
                <h2>Shared with me</h2>
                <p>
                  Files other users have shared with your account.
                </p>
              </div>
            </div>

            <FileTable
              files={sharedFiles}
              onPreview={handlePreview}
              onDownload={handleDownload}
              onDelete={() => {}}
              onVersionHistory={openVersionHistory}
              busyId={busyId}
              allowDelete={false}
              allowShare={false}
              allowManageAccess={false}
            />
          </section>
        )}

        {/* ADMIN PAGE */}

        {page === 'admin' && user.role === 'admin' && (
          <AdminPanel user={user} />
        )}
      </main>
    </div>
  )
}

/* MAIN APP */

function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem('securecloud-theme') || 'light'
  )

  const [page, setPage] = useState('login')
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('securecloud-theme', theme)
  }, [theme])

  useEffect(() => {
    let active = true

    getCurrentUser()
      .then(data => {
        if (active) setUser(data.user)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setCheckingSession(false)
      })

    return () => {
      active = false
    }
  }, [])

  if (checkingSession) {
    return (
      <main className="app-shell">
        <p className="loading-text">Loading SecureCloud...</p>
      </main>
    )
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a
          className="brand"
          href="#home"
          onClick={e => e.preventDefault()}
        >
          <BrandMark />
          <span>SecureCloud</span>
        </a>

        <ThemeToggle
          theme={theme}
          onToggle={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        />
      </header>

      {user ? (
        <Dashboard
          key={user.id}
          user={user}
          onLogout={() => setUser(null)}
        />
      ) : (
        <div className="auth-layout">
          <section className="welcome-panel">
            <div className="welcome-copy">
              <span className="welcome-kicker">
                <span className="pulse-dot" />
                Private by design
              </span>

              <h2>
                One clear place for your <em>important</em> files.
              </h2>

              <p>
                SecureCloud brings storage, sharing, and access control
                into one focused workspace.
              </p>
            </div>

            <div className="storage-preview" aria-hidden="true">
              <div className="preview-topline">
                <span>Workspace storage</span>
                <strong>68%</strong>
              </div>

              <div className="progress-track">
                <span />
              </div>

              <div className="preview-bottomline">
                <span>680 GB used</span>
                <span>1 TB plan</span>
              </div>

              <div className="preview-files">
                <b className="file-chip file-chip-blue">PDF</b>
                <b className="file-chip file-chip-yellow">XLS</b>
                <b className="file-chip file-chip-green">DOC</b>
                <b className="file-chip file-chip-pink">IMG</b>
              </div>
            </div>

            <span className="welcome-number">
              01 <span>/ 04</span>
            </span>
          </section>

          <div className="form-wrap">
            {page === 'login' ? (
              <LoginForm
                onNavigate={setPage}
                onLogin={setUser}
              />
            ) : (
              <RegisterForm onNavigate={setPage} />
            )}
          </div>
        </div>
      )}

      <footer className="page-footer">
        <span>SecureCloud</span>
        <span>Private storage for focused teams.</span>
      </footer>
    </main>
  )
}

export default App
