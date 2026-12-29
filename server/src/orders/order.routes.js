const { Router } = require('express');
const { parseNewOrder, parseStatus, parseId, parseListQuery } = require('./order.validation');

function createOrderRouter({ orderService, getToday }) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(orderService.listOrders(parseListQuery(req.query)));
  });

  router.post('/', (req, res) => {
    const order = orderService.createOrder(parseNewOrder(req.body, getToday()));
    res.status(201).json(order);
  });

  router.patch('/:id', (req, res) => {
    res.json(orderService.changeStatus(parseId(req.params.id), parseStatus(req.body)));
  });

  return router;
}

module.exports = { createOrderRouter };
