<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import { STATUS_ACTIONS, formatOrderId } from '../utils/orders';

const props = defineProps({
  order: { type: Object, required: true },
  isUpdating: { type: Boolean, default: false },
});
const emit = defineEmits(['change-status']);

const actions = computed(() => STATUS_ACTIONS[props.order.status]);
const orderId = computed(() => formatOrderId(props.order.id));
const pendingAction = ref(null);
const confirmButton = ref(null);

watch(() => props.order.status, () => (pendingAction.value = null));

async function choose(action) {
  if (!action.needsConfirmation) return emit('change-status', action.to);
  pendingAction.value = action;
  await nextTick();
  confirmButton.value?.focus();
}

function confirm() {
  emit('change-status', pendingAction.value.to);
  pendingAction.value = null;
}
</script>

<template>
  <div class="actions">
    <template v-if="pendingAction">
      <!-- Completed is final, so one stray click must not be enough. -->
      <button
        ref="confirmButton"
        type="button"
        class="button primary small"
        :aria-label="`Confirm: mark ${orderId} as completed. This cannot be undone.`"
        @click="confirm"
        @keydown.esc="pendingAction = null"
      >
        Confirm, it is final
      </button>
      <button type="button" class="button quiet small" @click="pendingAction = null">Cancel</button>
    </template>
    <template v-else>
      <button
        v-for="action in actions"
        :key="action.to"
        type="button"
        class="button small"
        :disabled="isUpdating"
        :aria-label="`${action.label}: ${orderId}`"
        @click="choose(action)"
      >
        {{ action.label }}
      </button>
      <span v-if="actions.length === 0" class="muted">No changes left</span>
    </template>
  </div>
</template>
