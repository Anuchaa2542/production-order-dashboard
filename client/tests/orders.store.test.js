import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, expect, test, vi } from 'vitest';
import { ApiRequestError } from '../src/api/client';
import { useAuthStore } from '../src/stores/auth';
import { useOrdersStore } from '../src/stores/orders';

const pageOf = (items, extra = {}) => ({
  items,
  pagination: { page: 1, pageSize: 10, total: items.length, totalPages: 1, ...extra },
});

let auth;
let orders;
beforeEach(() => {
  setActivePinia(createPinia());
  auth = useAuthStore();
  auth.request = vi.fn();
  orders = useOrdersStore();
});

test('a slow, outdated response does not overwrite a newer one', async () => {
  let answerFirst;
  auth.request
    .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
    .mockResolvedValueOnce(pageOf([{ id: 2 }]));

  const first = orders.setFilters({ search: 'ge' });
  await orders.setFilters({ search: 'gear' });
  answerFirst(pageOf([{ id: 1 }]));
  await first;

  expect(orders.items).toEqual([{ id: 2 }]);
  expect(orders.isLoading).toBe(false);
});

test('goes back to the last page when the current one no longer exists', async () => {
  auth.request
    .mockResolvedValueOnce(pageOf([], { page: 3, total: 20, totalPages: 2 }))
    .mockResolvedValueOnce(pageOf([{ id: 20 }], { page: 2, total: 20, totalPages: 2 }));
  await orders.load(3);
  expect(orders.items).toEqual([{ id: 20 }]);
  expect(orders.pagination.page).toBe(2);
});

test('reloads the list when a status change is refused', async () => {
  auth.request
    .mockRejectedValueOnce(new ApiRequestError(409, 'Changed by someone else'))
    .mockResolvedValueOnce(pageOf([{ id: 1, status: 'Completed' }]));

  await expect(orders.changeStatus(1, 'Pending')).rejects.toThrow('Changed by someone else');
  expect(orders.items[0].status).toBe('Completed');
  expect(orders.updatingIds.size).toBe(0);
});
