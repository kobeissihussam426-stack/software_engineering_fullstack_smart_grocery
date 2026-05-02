import { io } from "socket.io-client";

let socket = null;

export function connectSocket({ token, householdId, onListUpdated, onOfflineChange }) {
  if (!token || !householdId) {
    return null;
  }

  socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:4000", {
    auth: { token }
  });

  socket.on("connect", () => {
    onOfflineChange(false);
    socket.emit("join_household", householdId);
  });
  socket.on("connect_error", () => onOfflineChange(true));
  socket.on("disconnect", () => onOfflineChange(true));
  socket.on("list_updated", ({ item }) => onListUpdated(item));

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
