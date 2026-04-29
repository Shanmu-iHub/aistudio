import axios from 'axios'

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000
})

API.interceptors.response.use(
  res => res.data,
  err => Promise.reject(err.response?.data?.error || err.message || 'Request failed')
)

// Notebooks
export const getNotebooks = () => API.get('/notebooks')
export const getNotebook = (id) => API.get(`/notebooks/${id}`)
export const createNotebook = (data) => API.post('/notebooks', data)
export const updateNotebook = (id, data) => API.put(`/notebooks/${id}`, data)
export const deleteNotebook = (id) => API.delete(`/notebooks/${id}`)
export const getNotebookSummary = (id) => API.get(`/notebooks/${id}/summary`)

// Sources
export const addSource = (data) => API.post('/sources/add', data)
export const uploadPDF = (notebookId, file) => {
  const form = new FormData()
  form.append('notebook_id', notebookId)
  form.append('file', file)
  return API.post('/sources/upload', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 })
}
export const deleteSource = (id) => API.delete(`/sources/${id}`)
export const getSourceGuide = (id) => API.get(`/sources/${id}/guide`)

// Chat
export const chatQuery = (notebookId, question) => API.post('/chat/query', { notebook_id: notebookId, question })

// Generate
export const generateArtifact = (type, notebookId) => API.post(`/generate/${type}`, { notebook_id: notebookId })
export const getTaskStatus = (taskId) => API.get(`/task/${taskId}/status`)
export const getTaskResult = (taskId) => API.get(`/task/${taskId}/result`)
export const getArtifacts = (notebookId) => API.get(`/artifacts/${notebookId}`)

// Download
const baseURL = import.meta.env.VITE_API_URL || '/api'
export const getDownloadUrl = (artifactId) => `${baseURL.replace(/\/$/, '')}/download/${artifactId}`

// Extras (Chat Plus Menu)
export const webSearch      = (notebookId, query)    => API.post('/chat/web-search',       { notebook_id: notebookId, query })
export const recommendVids  = (notebookId)           => API.post('/chat/recommend-videos',  { notebook_id: notebookId })
export const recommendSrcs  = (notebookId)           => API.post('/chat/recommend-sources', { notebook_id: notebookId })
export const deepThink      = (notebookId, question) => API.post('/chat/deep-think',        { notebook_id: notebookId, question })
