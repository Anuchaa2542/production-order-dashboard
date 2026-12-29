export const STATUSES = ['Pending', 'In Progress', 'Completed'];

/** Buttons offered for each status. The server enforces the same rules. */
export const STATUS_ACTIONS = {
  Pending: [{ label: 'Start', to: 'In Progress' }],
  'In Progress': [
    { label: 'Complete', to: 'Completed', needsConfirmation: true },
    { label: 'To pending', to: 'Pending' },
  ],
  Completed: [],
};

export const formatOrderId = (id) => `PO-${String(id).padStart(5, '0')}`;

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
export const formatDate = (isoDate) => dateFormat.format(new Date(`${isoDate}T00:00:00Z`));

const numberFormat = new Intl.NumberFormat('en-US');
export const formatNumber = (value) => numberFormat.format(value);

/** The user's local date as YYYY-MM-DD. The server makes the final check. */
export function localToday(now = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const isOverdue = (order, today = localToday()) =>
  order.status !== 'Completed' && order.dueDate < today;
