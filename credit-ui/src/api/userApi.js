import client from './client'

export function registerUser(payload) {
  return client.post('/users/register', payload).then((response) => response.data)
}

export async function loginUser(username, password) {
  const response = await client.post('/users/login', null, {
    params: { username, password },
  })
  const header = response.headers?.authorization || response.headers?.Authorization || ''
  const token = String(header).replace(/^Bearer\s+/i, '').trim()
  const user = response.data && typeof response.data === 'object' ? response.data : {}
  return {
    token,
    username: user.username || username,
    email: user.email || '',
    role: user.role || '',
  }
}

export function getUserById(userId) {
  return client.get(`/users/${userId}`).then((response) => response.data)
}
