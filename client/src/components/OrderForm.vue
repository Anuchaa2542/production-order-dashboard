<script setup>
import { nextTick, reactive, ref } from 'vue';
import { useOrdersStore } from '../stores/orders';
import { localToday } from '../utils/orders';

const emit = defineEmits(['created']);
const orders = useOrdersStore();

const emptyForm = () => ({ productName: '', quantity: '', dueDate: '' });
const form = reactive(emptyForm());
const errors = ref({});
const formError = ref('');
const isSubmitting = ref(false);
const formElement = ref(null);

function validate() {
  const found = {};
  if (!form.productName.trim()) found.productName = 'Enter a product name.';
  if (!Number.isInteger(form.quantity) || form.quantity <= 0) {
    found.quantity = 'Quantity must be a whole number greater than 0.';
  }
  if (!form.dueDate) found.dueDate = 'Choose a due date.';
  else if (form.dueDate < localToday()) found.dueDate = 'Due date cannot be in the past.';
  return found;
}

async function showErrors(found) {
  errors.value = found;
  await nextTick();
  formElement.value?.querySelector('[aria-invalid="true"]')?.focus();
}

async function submit() {
  formError.value = '';
  const found = validate();
  if (Object.keys(found).length > 0) return showErrors(found);

  errors.value = {};
  isSubmitting.value = true;
  try {
    const order = await orders.create({ ...form });
    Object.assign(form, emptyForm());
    emit('created', order);
  } catch (error) {
    if (Object.keys(error.details ?? {}).length > 0) await showErrors(error.details);
    else formError.value = error.message;
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <section class="panel" aria-labelledby="new-order-heading">
    <h2 id="new-order-heading">New order</h2>
    <form ref="formElement" novalidate @submit.prevent="submit">
      <p v-if="formError" class="message error" role="alert">{{ formError }}</p>

      <div class="field">
        <label for="product-name">Product name</label>
        <input
          id="product-name"
          v-model="form.productName"
          maxlength="120"
          autocomplete="off"
          aria-required="true"
          :aria-invalid="Boolean(errors.productName)"
          :aria-describedby="errors.productName ? 'product-name-error' : undefined"
        />
        <p v-if="errors.productName" id="product-name-error" class="field-error">
          {{ errors.productName }}
        </p>
      </div>

      <div class="field">
        <label for="quantity">Quantity</label>
        <input
          id="quantity"
          v-model.number="form.quantity"
          type="number"
          inputmode="numeric"
          min="1"
          step="1"
          aria-required="true"
          :aria-invalid="Boolean(errors.quantity)"
          :aria-describedby="errors.quantity ? 'quantity-error' : undefined"
        />
        <p v-if="errors.quantity" id="quantity-error" class="field-error">{{ errors.quantity }}</p>
      </div>

      <div class="field">
        <label for="due-date">Due date</label>
        <input
          id="due-date"
          v-model="form.dueDate"
          type="date"
          :min="localToday()"
          aria-required="true"
          :aria-invalid="Boolean(errors.dueDate)"
          :aria-describedby="errors.dueDate ? 'due-date-error' : undefined"
        />
        <p v-if="errors.dueDate" id="due-date-error" class="field-error">{{ errors.dueDate }}</p>
      </div>

      <button class="button primary" :disabled="isSubmitting">
        {{ isSubmitting ? 'Creating…' : 'Create order' }}
      </button>
    </form>
  </section>
</template>
