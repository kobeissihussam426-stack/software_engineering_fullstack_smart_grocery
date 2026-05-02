let ioInstance = null;

function setIo(io) {
  ioInstance = io;
}

function emitListUpdated(householdId, item) {
  if (!ioInstance || !householdId) {
    return;
  }

  ioInstance.to(`household:${householdId}`).emit("list_updated", { item });
}

module.exports = { setIo, emitListUpdated };
