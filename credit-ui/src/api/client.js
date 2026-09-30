import axios from 'axios'

/** Empty base URL keeps every call relative so the Vite proxy can reach the gateway. */
export const API_BASE_URL = ''

export const UNREACHABLE_MESSAGE =
  'Backend not reachable. Make sure userms (8082), credit (8081) and cloudgateway (8080) are running.'

const TOKEN_KEY = 'credit-token'

function headerValue(headers, name) {
  if (!headers) return ''
  if (typeof headers.get === 'function') {
    return headers.get(name) || headers.get(name.toLowerCase()) || ''
  }
  return headers[name] || headers[name.toLowerCase()] || ''
}

/**
 * Spring sometimes returns a bare number or plain text (email, empty body).
 * Prefer JSON, then fall back to the raw string.
 */
export function parsePayload(data, headers) {
  if (typeof data !== 'string') return data
  const trimmed = data.trim()
  if (!trimmed) return null
  if (trimmed === 'NaN' || trimmed === 'Infinity' || trimmed === '-Infinity') return null

  const contentType = String(headerValue(headers, 'content-type')).toLowerCase()
  const looksText = contentType.includes('text/plain') || contentType.includes('text/html')

  try {
    return JSON.parse(trimmed)
  } catch {
    return looksText || trimmed ? trimmed : null
  }
}

function looksLikeDevProxyFailure(status, data) {
  if (status !== 500 || typeof data !== 'string') return false
  return /ECONNREFUSED|Error occurred while trying to proxy|AggregateError/i.test(data)
}

function extractMessage(data) {
  if (data == null || data === '') return ''
  if (typeof data === 'number' || typeof data === 'boolean') return String(data)
  if (typeof data === 'string') {
    const trimmed = data.trim()
    if (trimmed.startsWith('<')) {
      const title = trimmed.match(/<title>(.*?)<\/title>/i)
      return title ? title[1] : 'Unexpected HTML error response'
    }
    return trimmed.slice(0, 300)
  }
  if (typeof data === 'object') {
    const message = data.message || data.error || data.detail || data.error_description
    if (typeof message === 'string' && message.trim()) return message.trim().slice(0, 300)
    try {
      return JSON.stringify(data).slice(0, 300)
    } catch {
      return 'Request failed'
    }
  }
  return String(data)
}

function apiError(fields) {
  return {
    isApiError: true,
    unreachable: false,
    authRequired: false,
    notFound: false,
    status: null,
    message: '',
    ...fields,
  }
}

export function normalizeError(error) {
  if (error?.isApiError) return error

  const response = error?.response
  if (!response) {
    return apiError({ unreachable: true, status: 0, message: UNREACHABLE_MESSAGE })
  }

  const status = response.status
  const data = response.data
  if (looksLikeDevProxyFailure(status, data)) {
    return apiError({ unreachable: true, status: 0, message: UNREACHABLE_MESSAGE })
  }

  const message = extractMessage(data)
  if (status === 401 || status === 403) {
    return apiError({
      status,
      authRequired: true,
      message: message || 'Login required',
    })
  }
  if (status === 404) {
    return apiError({
      status,
      notFound: true,
      message: message || 'Not found',
    })
  }
  return apiError({ status, message: message || `Request failed (HTTP ${status})` })
}

const client = axios.create({
  baseURL: API_BASE_URL,
  transformResponse: [
    function transform(data, headers) {
      return parsePayload(data, headers)
    },
  ],
})

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`
  }
  return config
})

client.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeError(error)),
)

export async function ping(url) {
  const started = performance.now()
  try {
    const response = await client.get(url, {
      validateStatus: () => true,
      timeout: 5000,
      headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
    })
    const ms = Math.round(performance.now() - started)
    if (looksLikeDevProxyFailure(response.status, response.data)) {
      return { up: false, status: 0, ms }
    }
    return { up: response.status > 0, status: response.status, ms }
  } catch {
    return { up: false, status: 0, ms: Math.round(performance.now() - started) }
  }
}

export default client
