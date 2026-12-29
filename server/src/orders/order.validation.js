const { ApiError } = require('../http/errors');
const { isValidIsoDate } = require('../dates');
const { STATUSES, MAX_QUANTITY, MAX_NAME_LENGTH } = require('./order.rules');

const SORT_FIELDS = ['priority', 'dueDate', 'createdAt'];
const MAX_PAGE_SIZE = 100;

function throwIfAny(errors) {
  if (Object.keys(errors).length > 0) throw ApiError.validation(errors);
}

function parseNewOrder(body, today) {
  const { productName, quantity, dueDate } = body ?? {};
  const errors = {};

  const name = typeof productName === 'string' ? productName.trim() : '';
  if (!name) errors.productName = 'Enter a product name.';
  else if (name.length > MAX_NAME_LENGTH) {
    errors.productName = `Use ${MAX_NAME_LENGTH} characters or fewer.`;
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    errors.quantity = 'Quantity must be a whole number greater than 0.';
  } else if (quantity > MAX_QUANTITY) {
    errors.quantity = `Quantity cannot be more than ${MAX_QUANTITY.toLocaleString('en-US')}.`;
  }

  if (!isValidIsoDate(dueDate)) errors.dueDate = 'Enter a valid date (YYYY-MM-DD).';
  else if (dueDate < today) errors.dueDate = 'Due date cannot be in the past.';

  throwIfAny(errors);
  return { productName: name, quantity, dueDate };
}

function parseStatus(body) {
  const status = body?.status;
  if (!STATUSES.includes(status)) {
    throw ApiError.validation({ status: `Status must be one of: ${STATUSES.join(', ')}.` });
  }
  return status;
}

function parseId(value) {
  const id = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
    throw ApiError.validation({ id: 'Order ID must be a positive whole number.' });
  }
  return id;
}

function parseListQuery(query) {
  const errors = {};
  const { status, search = '', sort = 'priority', page = '1', pageSize = '10' } = query;

  const toCount = (value, field, max) => {
    const number = Number(value);
    if (Number.isInteger(number) && number >= 1 && number <= max) return number;
    errors[field] = `Must be a whole number from 1 to ${max}.`;
    return undefined;
  };

  const parsed = {
    status: status || undefined,
    search: typeof search === 'string' ? search.trim() : '',
    sort,
    page: toCount(page, 'page', 1_000_000),
    pageSize: toCount(pageSize, 'pageSize', MAX_PAGE_SIZE),
  };
  if (parsed.status && !STATUSES.includes(parsed.status)) {
    errors.status = `Status must be one of: ${STATUSES.join(', ')}.`;
  }
  if (!SORT_FIELDS.includes(sort)) errors.sort = `Sort must be one of: ${SORT_FIELDS.join(', ')}.`;

  throwIfAny(errors);
  return parsed;
}

module.exports = { parseNewOrder, parseStatus, parseId, parseListQuery };
