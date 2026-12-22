/* global __BACKEND_URL__, __BACKUP_BACKEND_URL__ */
import axios from 'axios'
import { setServerStatus } from './serverStatus'

export const PRIMARY = __BACKEND_URL__
export const BACKUP = __BACKUP_BACKEND_URL__ || ''

// After the main server fails, use the backup for a while before trying it again
const BACKUP_FOR_MS = 5 * 60 * 1000
const BACKUP_KEY = 'apiBackupUntil'
const backupActive = () => {
  if (!BACKUP) return false
  try { return Number(sessionStorage.getItem(BACKUP_KEY)) > Date.now() } catch { return false }
}
const useBackupForAWhile = () => {
  try { sessionStorage.setItem(BACKUP_KEY, String(Date.now() + BACKUP_FOR_MS)) } catch { /* private mode */ }
}

const api = axios.create({
  baseURL: PRIMARY,
  withCredentials: true,
  timeout: 10000 // optional: detect stuck backend faster
})

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`
  }
  if (!config._onBackup && backupActive()) {
    config.baseURL = BACKUP
    config._onBackup = true
  }
  return config
})

// Should this failed request be sent again to the backup server?
function shouldFailOver(error) {
  const config = error.config
  if (!BACKUP || !config || config._onBackup) return false
  const status = error.response?.status
  // The main server is down, suspended or restarting: it did not handle the request
  if (status === 502 || status === 503 || status === 504) return true
  if (error.response) return false
  const method = (config.method || 'get').toLowerCase()
  const readOnly = method === 'get' || method === 'head'
  // No answer at all. Reading is always safe to repeat. A change (an order, an
  // edit) is repeated only when it never reached the server; after a timeout it
  // may have been saved already, so it is not sent twice.
  if (readOnly) return true
  return error.code !== 'ECONNABORTED' && error.code !== 'ETIMEDOUT'
}

// Remember which server answered, for the admin pages
function reportServer(config, response, error) {
  if (error && axios.isCancel(error)) return
  const noServer = !response || [502, 503, 504].includes(response.status)
  setServerStatus(noServer ? 'down' : config?._onBackup ? 'backup' : 'primary')
}

api.interceptors.response.use(
  response => {
    reportServer(response.config, response)
    return response
  },
  error => {
    if (shouldFailOver(error)) {
      useBackupForAWhile()
      return api.request({ ...error.config, baseURL: BACKUP, _onBackup: true })
    }
    reportServer(error.config, error.response, error)
    // Pages show the reason themselves, see utils/errorText.js
    return Promise.reject(error)
  }
)

export default api
