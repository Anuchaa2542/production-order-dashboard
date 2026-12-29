const STATUSES = ['Pending', 'In Progress', 'Completed'];

/** Which status an order may move to next. Completed is final. */
const TRANSITIONS = {
  Pending: ['In Progress'],
  'In Progress': ['Pending', 'Completed'],
  Completed: [],
};

const MAX_QUANTITY = 1_000_000;
const MAX_NAME_LENGTH = 120;

/**
 * Priority score, 0 to 100. A transparent rule that stands in for a trained model:
 *   - up to 70 points for urgency: 0 when due in 30+ days, 70 when due today or overdue
 *   - up to 30 points for volume: 30 at 1,000 units or more
 *   - 5 extra points for each day overdue (the total stops at 100)
 * Completed orders always score 0.
 */
const PRIORITY = {
  urgencyPoints: 70,
  horizonDays: 30,
  volumePoints: 30,
  fullVolume: 1000,
  overduePointsPerDay: 5,
};
function canTransition(from, to) {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

module.exports = {
  STATUSES,
  TRANSITIONS,
  MAX_QUANTITY,
  MAX_NAME_LENGTH,
  PRIORITY,
  canTransition,
};
