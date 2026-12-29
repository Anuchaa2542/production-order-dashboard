<script setup>
defineProps({ pagination: { type: Object, required: true } });
const emit = defineEmits(['go-to']);
</script>

<template>
  <nav v-if="pagination.totalPages > 1" class="pagination" aria-label="Order pages">
    <button
      type="button"
      class="button"
      :disabled="pagination.page <= 1"
      @click="emit('go-to', pagination.page - 1)"
    >
      Previous
    </button>
    <span aria-live="polite">Page {{ pagination.page }} of {{ pagination.totalPages }}</span>
    <button
      type="button"
      class="button"
      :disabled="pagination.page >= pagination.totalPages"
      @click="emit('go-to', pagination.page + 1)"
    >
      Next
    </button>
  </nav>
</template>
