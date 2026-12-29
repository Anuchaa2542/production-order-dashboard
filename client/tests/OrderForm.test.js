import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, expect, test, vi } from 'vitest';
import { ApiRequestError } from '../src/api/client';
import OrderForm from '../src/components/OrderForm.vue';
import { useOrdersStore } from '../src/stores/orders';

let orders;
let wrapper;
beforeEach(() => {
  setActivePinia(createPinia());
  orders = useOrdersStore();
  orders.create = vi.fn().mockResolvedValue({ id: 1 });
  wrapper = mount(OrderForm);
});

async function fillAndSubmit({ name = 'Drive shaft', quantity = '25', dueDate = '2999-01-31' } = {}) {
  await wrapper.get('#product-name').setValue(name);
  await wrapper.get('#quantity').setValue(quantity);
  await wrapper.get('#due-date').setValue(dueDate);
  await wrapper.get('form').trigger('submit');
  await flushPromises();
}

test('sends the order with a numeric quantity, then clears the form', async () => {
  await fillAndSubmit();
  expect(orders.create).toHaveBeenCalledWith({
    productName: 'Drive shaft',
    quantity: 25,
    dueDate: '2999-01-31',
  });
  expect(wrapper.emitted('created')).toEqual([[{ id: 1 }]]);
  expect(wrapper.get('#product-name').element.value).toBe('');
});

test('shows errors next to the fields and does not call the API', async () => {
  await fillAndSubmit({ name: ' ', quantity: '-1', dueDate: '2000-01-01' });
  expect(orders.create).not.toHaveBeenCalled();
  expect(wrapper.findAll('.field-error')).toHaveLength(3);
  expect(wrapper.get('#quantity').attributes('aria-invalid')).toBe('true');
});

test('shows field errors that only the server can detect, and keeps the input', async () => {
  orders.create.mockRejectedValue(
    new ApiRequestError(400, 'Invalid', { dueDate: 'Due date cannot be in the past.' }),
  );
  await fillAndSubmit();
  expect(wrapper.get('#due-date-error').text()).toBe('Due date cannot be in the past.');
  expect(wrapper.get('#product-name').element.value).toBe('Drive shaft');
});
