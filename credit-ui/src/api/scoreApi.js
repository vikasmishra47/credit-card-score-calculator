import client from './client'

export function getAverageScore() {
  return client.get('/score/average').then((response) => response.data)
}

export function getScore(userId) {
  return client.get(`/score/${userId}`).then((response) => response.data)
}

export function getScoreHistory(userId) {
  return client.get(`/score/history/${userId}`).then((response) => response.data)
}

export function calculateScore(payload) {
  return client.post('/score/calculate', payload).then((response) => response.data)
}

export function refreshScores() {
  return client.put('/score/refresh').then((response) => response.data)
}
