const { ApiError } = require('../http/errors');
const { TRANSITIONS, canTransition } = require('./order.rules');

/** Business rules for orders. Knows nothing about HTTP requests or SQL. */
function createOrderService({ repository, getToday }) {
  function getOrder(id) {
    const order = repository.findById(id, getToday());
    if (!order) throw ApiError.notFound(`Order ${id} does not exist.`);
    return order;
  }

  return {
    listOrders(query) {
      const { items, total } = repository.list({ ...query, today: getToday() });
      return {
        items,
        pagination: {
          page: query.page,
          pageSize: query.pageSize,
          total,
          totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
        },
      };
    },

    createOrder(newOrder) {
      return getOrder(repository.create(newOrder));
    },

    changeStatus(id, nextStatus) {
      const order = getOrder(id);
      if (order.status === nextStatus) return order;

      if (!canTransition(order.status, nextStatus)) {
        const allowed = TRANSITIONS[order.status].join(' or ') || 'nothing, it is final';
        throw ApiError.conflict(
          `An order cannot go from ${order.status} to ${nextStatus}. Allowed: ${allowed}.`,
        );
      }
      // Another manager may have changed the order since it was read above.
      if (!repository.changeStatus(id, order.status, nextStatus)) {
        throw ApiError.conflict('This order was just changed by someone else. Reload and try again.');
      }
      return getOrder(id);
    },
  };
}

module.exports = { createOrderService };
