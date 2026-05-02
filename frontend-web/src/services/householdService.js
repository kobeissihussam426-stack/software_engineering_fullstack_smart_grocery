import { api, unwrap } from "./api";

export const householdService = {
  mine: () => api.get("/households").then(unwrap),
  create: (payload) => api.post("/households", payload).then(unwrap),
  join: (payload) => api.post("/households/join", payload).then(unwrap),
  get: (householdId) => api.get(`/households/${householdId}`).then(unwrap),
  members: (householdId) => api.get(`/households/${householdId}/members`).then(unwrap),
  remove: (householdId) => api.delete(`/households/${householdId}`).then(unwrap),
  lists: (householdId) => api.get(`/households/${householdId}/lists`).then(unwrap),
  createList: (householdId, payload) => api.post(`/households/${householdId}/lists`, payload).then(unwrap),
  activateList: (listId) => api.patch(`/shopping-lists/${listId}/activate`).then(unwrap),
  deleteList: (listId) => api.delete(`/shopping-lists/${listId}`).then(unwrap),
  finishList: (listId) => api.patch(`/shopping-lists/${listId}/finish`).then(unwrap)
};
