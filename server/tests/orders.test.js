const { createTestApi, newOrder } = require('./helpers');

let api;
beforeEach(async () => {
  api = await createTestApi();
});
afterEach(() => api.db.close());

describe('POST /api/orders', () => {
  test('creates a pending order and returns it', async () => {
    const res = await api.post('/api/orders', newOrder({ productName: '  Drive shaft  ' }));

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: 1,
      productName: 'Drive shaft',
      quantity: 100,
      status: 'Pending',
      dueDate: '2027-01-25',
    });
  });

  test.each([
    ['an empty name', { productName: '   ' }, 'productName'],
    ['a name that is too long', { productName: 'x'.repeat(121) }, 'productName'],
    ['zero quantity', { quantity: 0 }, 'quantity'],
    ['negative quantity', { quantity: -5 }, 'quantity'],
    ['a fractional quantity', { quantity: 1.5 }, 'quantity'],
    ['quantity sent as text', { quantity: '100' }, 'quantity'],
    ['a date that does not exist', { dueDate: '2027-02-30' }, 'dueDate'],
    ['the wrong date format', { dueDate: '25/01/2027' }, 'dueDate'],
    ['a past due date', { dueDate: '2027-01-09' }, 'dueDate'],
  ])('rejects %s', async (_case, overrides, field) => {
    const res = await api.post('/api/orders', newOrder(overrides));

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details)).toEqual([field]);
    expect((await api.get('/api/orders')).body.pagination.total).toBe(0);
  });

  test('accepts an order due today', async () => {
    expect((await api.post('/api/orders', newOrder({ dueDate: '2027-01-10' }))).status).toBe(201);
  });

  test('reports every invalid field at once', async () => {
    const res = await api.post('/api/orders', {});
    expect(Object.keys(res.body.error.details)).toEqual(['productName', 'quantity', 'dueDate']);
  });

  test('explains malformed JSON', async () => {
    const res = await api.post('/api/orders').set('Content-Type', 'application/json').send('{oops');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('PATCH /api/orders/:id', () => {
  beforeEach(() => api.post('/api/orders', newOrder()));

  test('moves an order through its life cycle', async () => {
    for (const status of ['In Progress', 'Pending', 'In Progress', 'Completed']) {
      const res = await api.patch('/api/orders/1', { status });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe(status);
    }
  });

  test('does not let a pending order skip to completed', async () => {
    const res = await api.patch('/api/orders/1', { status: 'Completed' });
    expect(res.status).toBe(409);
    expect((await api.get('/api/orders')).body.items[0].status).toBe('Pending');
  });

  test('keeps completed orders final', async () => {
    await api.patch('/api/orders/1', { status: 'In Progress' });
    await api.patch('/api/orders/1', { status: 'Completed' });
    expect((await api.patch('/api/orders/1', { status: 'Pending' })).status).toBe(409);
  });

  test('returns 400 for an unknown status or a bad ID, and 404 for a missing order', async () => {
    expect((await api.patch('/api/orders/1', { status: 'Lost' })).status).toBe(400);
    expect((await api.patch('/api/orders/abc', { status: 'Pending' })).status).toBe(400);
    expect((await api.patch('/api/orders/99', { status: 'Pending' })).status).toBe(404);
  });
});

describe('GET /api/orders', () => {
  const names = (res) => res.body.items.map((order) => order.productName);

  beforeEach(async () => {
    await api.post('/api/orders', newOrder({ productName: 'Later', dueDate: '2027-06-01' }));
    await api.post('/api/orders', newOrder({ productName: 'Soon', dueDate: '2027-01-12' }));
    await api.post('/api/orders', newOrder({ productName: 'Middle', dueDate: '2027-01-25' }));
    await api.patch('/api/orders/3', { status: 'In Progress' });
  });

  test('puts the most urgent order first by default', async () => {
    expect(names(await api.get('/api/orders'))).toEqual(['Soon', 'Middle', 'Later']);
  });

  test('splits results into pages', async () => {
    const res = await api.get('/api/orders?sort=createdAt&page=2&pageSize=2');
    expect(names(res)).toEqual(['Later']);
    expect(res.body.pagination).toEqual({ page: 2, pageSize: 2, total: 3, totalPages: 2 });
  });

  test('filters by status and by product name', async () => {
    expect(names(await api.get('/api/orders?status=In%20Progress'))).toEqual(['Middle']);
    expect(names(await api.get('/api/orders?search=soo'))).toEqual(['Soon']);
  });

  test('treats % in a search as plain text', async () => {
    expect(names(await api.get('/api/orders?search=%25'))).toEqual([]);
  });

  test('rejects unsupported query values', async () => {
    const res = await api.get('/api/orders?sort=password&pageSize=5000&status=Lost');
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details).sort()).toEqual(['pageSize', 'sort', 'status']);
  });
});
