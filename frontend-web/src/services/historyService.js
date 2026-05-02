import { api, unwrap } from "./api";

export const historyService = {
  list: (listId) => api.get(`/lists/${listId}/history`).then(unwrap)
};
