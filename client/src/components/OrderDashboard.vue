<script setup>
import { onMounted, ref } from 'vue';
import { useOrdersStore } from '../stores/orders';
import { formatNumber, formatOrderId } from '../utils/orders';
import OrderFilters from './OrderFilters.vue';
import OrderForm from './OrderForm.vue';
import OrderTable from './OrderTable.vue';
import PaginationNav from './PaginationNav.vue';

const orders = useOrdersStore();
const announcement = ref('');
const updateError = ref('');

onMounted(() => orders.load());

function onCreated(order) {
  updateError.value = '';
  announcement.value = `${formatOrderId(order.id)} was created.`;
}

async function onChangeStatus({ order, to }) {
  updateError.value = '';
  announcement.value = '';
  try {
    await orders.changeStatus(order.id, to);
    announcement.value = `${formatOrderId(order.id)} is now ${to}.`;
  } catch (error) {
    updateError.value = `${formatOrderId(order.id)}: ${error.message}`;
  }
}
</script>

<template>
  <main class="dashboard">
    <OrderForm @created="onCreated" />

    <section class="orders" aria-labelledby="orders-heading">
      <div class="orders-head">
        <h1 id="orders-heading">
          Orders <span class="count">{{ formatNumber(orders.pagination.total) }}</span>
        </h1>
        <OrderFilters />
      </div>

      <!-- Always present, so screen readers announce changes to it. -->
      <p class="message success" role="status">{{ announcement }}</p>
      <p v-if="updateError" class="message error" role="alert">{{ updateError }}</p>
      <p v-if="orders.loadError" class="message error" role="alert">
        {{ orders.loadError }}
        <button type="button" class="button quiet" @click="orders.load()">Try again</button>
      </p>

      <OrderTable
        :orders="orders.items"
        :is-loading="orders.isLoading"
        :updating-ids="orders.updatingIds"
        @change-status="onChangeStatus"
      />
      <PaginationNav :pagination="orders.pagination" @go-to="orders.load" />
    </section>
  </main>
</template>
