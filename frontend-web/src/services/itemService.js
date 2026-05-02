import { api, unwrap } from "./api";

export const itemService = {
  list: (listId, filters = {}) => api.get(`/lists/${listId}/items`, { params: filters }).then(unwrap),
  removed: (listId) => api.get(`/lists/${listId}/items/removed`).then(unwrap),
  create: (listId, payload) => api.post(`/lists/${listId}/items`, payload).then(unwrap),
  update: (itemId, payload) => api.put(`/items/${itemId}`, payload).then(unwrap),
  updateStatus: (itemId, status) => api.patch(`/items/${itemId}/status`, { status }).then(unwrap),
  remove: (itemId) => api.delete(`/items/${itemId}`).then(unwrap),
  restore: (itemId) => api.post(`/items/${itemId}/restore`).then(unwrap)
};
