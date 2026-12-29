const { PRIORITY } = require('./order.rules');

// The score depends on today's date, so it is computed when read instead of being stored.
// It lives in SQL so the database can sort and paginate by it.
const PRIORITY_SQL = `
    CASE WHEN status = 'Completed' THEN 0 ELSE CAST(ROUND(MIN(100,
    ${PRIORITY.urgencyPoints}.0 * (1 - MIN(MAX(julianday(due_date) - julianday(@today), 0),
      ${PRIORITY.horizonDays}) / ${PRIORITY.horizonDays}.0)
    + ${PRIORITY.volumePoints}.0 * MIN(quantity, ${PRIORITY.fullVolume}) / ${PRIORITY.fullVolume}.0
    + MAX(julianday(@today) - julianday(due_date), 0) * ${PRIORITY.overduePointsPerDay}
  )) AS INTEGER) END`;

const COLUMNS = `
  id,
  product_name AS productName,
  quantity,
  status,
  due_date     AS dueDate,
  created_at   AS createdAt,
  updated_at   AS updatedAt,
  ${PRIORITY_SQL} AS priorityScore`;

const ORDER_BY = {
  priority: 'priorityScore DESC, due_date ASC, id ASC',
  dueDate: 'due_date ASC, id ASC',
  createdAt: 'id DESC',
};

const escapeLike = (text) => text.replace(/[\\%_]/g, '\\$&');

/** All SQL for orders. Replacing SQLite means replacing this file only. */
function createOrderRepository(db) {
  const selectById = db.prepare(`SELECT ${COLUMNS} FROM orders WHERE id = @id`);
  const insert = db.prepare(
    'INSERT INTO orders (product_name, quantity, due_date) VALUES (@productName, @quantity, @dueDate)',
  );
  const updateStatus = db.prepare(`
    UPDATE orders
    SET status = @to, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = @id AND status = @from`);

  return {
    list({ status, search, sort, page, pageSize, today }) {
      const conditions = [];
      const params = {};
      if (status) {
        conditions.push('status = @status');
        params.status = status;
      }
      if (search) {
        conditions.push("product_name LIKE @search ESCAPE '\\'");
        params.search = `%${escapeLike(search)}%`;
      }
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

      const { total } = db.prepare(`SELECT COUNT(*) AS total FROM orders ${where}`).get(params);
      const items = db
        .prepare(
          `SELECT ${COLUMNS} FROM orders ${where}
           ORDER BY ${ORDER_BY[sort]} LIMIT @limit OFFSET @offset`,
        )
        .all({ ...params, today, limit: pageSize, offset: (page - 1) * pageSize });
      return { items, total };
    },

    findById(id, today) {
      return selectById.get({ id, today });
    },

    create(order) {
      return Number(insert.run(order).lastInsertRowid);
    },

    /** Returns false when the order is no longer in the `from` status. */
    changeStatus(id, from, to) {
      return updateStatus.run({ id, from, to }).changes === 1;
    },
  };
}

module.exports = { createOrderRepository };
