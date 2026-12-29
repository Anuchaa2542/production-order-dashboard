import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';
import OrderTable from '../src/components/OrderTable.vue';

const order = (overrides = {}) => ({
  id: 7,
  productName: 'Gearbox housing',
  quantity: 1200,
  status: 'Pending',
  dueDate: '2999-01-31',
  priorityScore: 42,
  ...overrides,
});
const mountTable = (...orders) => mount(OrderTable, { props: { orders } });
const button = (wrapper, text) => wrapper.findAll('button').find((b) => b.text() === text);

describe('OrderTable', () => {
  test('shows every required column for an order', () => {
    const row = mountTable(order()).find('tbody tr').text();
    for (const value of ['PO-00007', 'Gearbox housing', '1,200', 'Pending', '31 Jan 2999']) {
      expect(row).toContain(value);
    }
  });

  test('asks the parent to start a pending order', async () => {
    const wrapper = mountTable(order());
    await button(wrapper, 'Start').trigger('click');
    expect(wrapper.emitted('change-status')).toEqual([[{ order: order(), to: 'In Progress' }]]);
  });

  test('completes an order only after confirmation', async () => {
    const wrapper = mountTable(order({ status: 'In Progress' }));
    await button(wrapper, 'Complete').trigger('click');
    expect(wrapper.emitted('change-status')).toBeUndefined();

    await button(wrapper, 'Confirm, it is final').trigger('click');
    expect(wrapper.emitted('change-status')[0][0].to).toBe('Completed');
  });

  test('marks late orders as overdue, but not completed ones', () => {
    const late = { dueDate: '2000-01-01' };
    expect(mountTable(order(late)).text()).toContain('Overdue');
    expect(mountTable(order({ ...late, status: 'Completed' })).text()).not.toContain('Overdue');
  });

  test('explains an empty list', () => {
    expect(mountTable().text()).toContain('No orders to show');
  });
});
