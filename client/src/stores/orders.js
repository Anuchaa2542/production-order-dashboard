import { defineStore } from 'pinia';
import { reactive, ref } from 'vue';
import { useAuthStore } from './auth';

export const useOrdersStore = defineStore('orders', () => {
  const auth = useAuthStore();

  const items = ref([]);
  const pagination = ref({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const filters = reactive({ search: '', status: '', sort: 'priority' });
  const isLoading = ref(false);
  const loadError = ref('');
  const updatingIds = ref(new Set());

  let latestRequest = 0;

  async function load(page = pagination.value.page) {
    const requestNumber = ++latestRequest;
    const isStale = () => requestNumber !== latestRequest;
    isLoading.value = true;
    loadError.value = '';

    const query = new URLSearchParams({ page, pageSize: pagination.value.pageSize });
    for (const [name, value] of Object.entries(filters)) if (value) query.set(name, value);

    try {
      const result = await auth.request(`/orders?${query}`);
      if (isStale()) return; // a newer search or page change has replaced this one
      if (page > result.pagination.totalPages) {
        await load(result.pagination.totalPages); // the last order on this page has moved away
        return;
      }
      items.value = result.items;
      pagination.value = result.pagination;
    } catch (error) {
      if (!isStale()) loadError.value = error.message;
    } finally {
      if (!isStale()) isLoading.value = false;
    }
  }

  function setFilters(changes) {
    Object.assign(filters, changes);
    return load(1);
  }

  async function create(newOrder) {
    const order = await auth.request('/orders', { method: 'POST', body: newOrder });
    await load(1);
    return order;
  }

  async function changeStatus(id, status) {
    updatingIds.value.add(id);
    try {
      return await auth.request(`/orders/${id}`, { method: 'PATCH', body: { status } });
    } finally {
      // Reload after a failure too: a conflict means the list on screen is out of date.
      await load();
      updatingIds.value.delete(id);
    }
  }

  return {
    items, pagination, filters, isLoading, loadError, updatingIds,
    load, setFilters, create, changeStatus,
  };
});
