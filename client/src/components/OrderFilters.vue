<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { useOrdersStore } from '../stores/orders';
import { STATUSES } from '../utils/orders';

const SEARCH_DELAY_MS = 300;

const orders = useOrdersStore();
const search = ref(orders.filters.search);
let timer;

function onSearch() {
  clearTimeout(timer);
  timer = setTimeout(() => orders.setFilters({ search: search.value.trim() }), SEARCH_DELAY_MS);
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div class="filters" role="search" aria-label="Orders">
    <div class="field">
      <label for="search">Search product</label>
      <input id="search" v-model="search" type="search" @input="onSearch" />
    </div>
    <div class="field">
      <label for="status-filter">Status</label>
      <select
        id="status-filter"
        :value="orders.filters.status"
        @change="orders.setFilters({ status: $event.target.value })"
      >
        <option value="">All</option>
        <option v-for="status in STATUSES" :key="status">{{ status }}</option>
      </select>
    </div>
    <div class="field">
      <label for="sort">Sort by</label>
      <select
        id="sort"
        :value="orders.filters.sort"
        @change="orders.setFilters({ sort: $event.target.value })"
      >
        <option value="priority">Highest priority</option>
        <option value="dueDate">Earliest due date</option>
        <option value="createdAt">Newest first</option>
      </select>
    </div>
  </div>
</template>
