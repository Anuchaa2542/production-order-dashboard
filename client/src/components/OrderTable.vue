<script setup>
import { formatDate, formatNumber, formatOrderId, isOverdue } from '../utils/orders';
import OrderActions from './OrderActions.vue';

defineProps({
  orders: { type: Array, required: true },
  isLoading: { type: Boolean, default: false },
  updatingIds: { type: Set, default: () => new Set() },
});
const emit = defineEmits(['change-status']);
</script>

<template>
  <!-- Explicit roles: the mobile card layout (display: block) would otherwise drop them. -->
  <table role="table" class="order-table" :aria-busy="isLoading">
    <caption class="visually-hidden">
      Production orders. Priority runs from 0 to 100 and is based on due date and quantity.
    </caption>
    <thead role="rowgroup">
      <tr role="row">
        <th role="columnheader" scope="col">Order ID</th>
        <th role="columnheader" scope="col">Product name</th>
        <th role="columnheader" scope="col" class="number">Quantity</th>
        <th role="columnheader" scope="col">Status</th>
        <th role="columnheader" scope="col">Due date</th>
        <th role="columnheader" scope="col">Priority</th>
        <th role="columnheader" scope="col">Update status</th>
      </tr>
    </thead>
    <tbody role="rowgroup">
      <tr v-for="order in orders" :key="order.id" role="row">
        <th role="rowheader" scope="row" data-label="Order ID">{{ formatOrderId(order.id) }}</th>
        <td role="cell" data-label="Product name" class="product">{{ order.productName }}</td>
        <td role="cell" data-label="Quantity" class="number">{{ formatNumber(order.quantity) }}</td>
        <td role="cell" data-label="Status">
          <span class="status" :data-status="order.status">{{ order.status }}</span>
        </td>
        <td role="cell" data-label="Due date">
          <span class="due">
            {{ formatDate(order.dueDate) }}
            <strong v-if="isOverdue(order)" class="overdue">Overdue</strong>
          </span>
        </td>
        <td role="cell" data-label="Priority">
          <span v-if="order.status === 'Completed'" class="muted">Done</span>
          <span v-else class="priority">
            <span class="priority-value">{{ order.priorityScore }}</span>
            <span class="priority-track" aria-hidden="true">
              <span :style="{ width: `${order.priorityScore}%` }"></span>
            </span>
          </span>
        </td>
        <td role="cell" data-label="Update status">
          <OrderActions
            :order="order"
            :is-updating="updatingIds.has(order.id)"
            @change-status="(to) => emit('change-status', { order, to })"
          />
        </td>
      </tr>
      <tr v-if="orders.length === 0" role="row">
        <td role="cell" colspan="7" class="empty">
          {{ isLoading ? 'Loading orders…' : 'No orders to show. Create one or change the filters.' }}
        </td>
      </tr>
    </tbody>
  </table>
</template>
