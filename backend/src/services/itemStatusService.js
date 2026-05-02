const allowedTransitions = {
  needed: ["picked"],
  picked: ["needed"],
  purchased: ["needed"]
};

function canTransitionStatus(currentStatus, nextStatus) {
  return Boolean(allowedTransitions[currentStatus]?.includes(nextStatus));
}

module.exports = { allowedTransitions, canTransitionStatus };
