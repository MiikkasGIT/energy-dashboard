import { mount, type VueWrapper } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import ReadingsTable from '../src/readings/ReadingsTable.vue';
import type { ReadingsPage } from '../src/readings/readings.types';

const firstPage: ReadingsPage = {
  content: [
    {
      id: '0b0e5a0e-6f0c-4c58-9a59-0e4a3c1d2f10',
      externalId: 'R00002',
      asset: 'Compressed air station',
      assetType: 'compressor',
      measuredAt: new Date('2026-11-15T23:00:00.000Z'),
      energyKwh: 169,
      priceEurMwh: 87.5,
      priceLevel: 'MEDIUM',
    },
    {
      id: '5d1c2a44-0f5e-4b7c-8f43-3f1c7b9a6e21',
      externalId: 'R00003',
      asset: 'Chiller with cold storage',
      assetType: 'cooling',
      measuredAt: new Date('2026-11-16T00:00:00.000Z'),
      energyKwh: 241.3,
      priceEurMwh: 187.54,
      priceLevel: 'HIGH',
    },
  ],
  totalElements: 25,
  totalPages: 3,
  page: 0,
  size: 10,
};

type TableProps = InstanceType<typeof ReadingsTable>['$props'];

const loadedProps: TableProps = {
  readingsPage: firstPage,
  sortBy: 'measuredAt',
  direction: 'asc',
  isLoading: false,
  hasError: false,
};

function findButton(wrapper: VueWrapper, label: string): ReturnType<VueWrapper['find']> {
  const buttons = wrapper.findAll('button');
  for (const button of buttons) {
    if (button.text().startsWith(label)) {
      return button;
    }
  }
  throw new Error(`Button "${label}" not found`);
}

describe('ReadingsTable', () => {
  it('shows a loading text until the first page has arrived', () => {
    const wrapper = mount(ReadingsTable, {
      props: { ...loadedProps, readingsPage: null, isLoading: true },
    });

    expect(wrapper.text()).toContain('Loading readings');
    expect(wrapper.find('table').exists()).toBe(false);
  });

  it('shows one row per reading with formatted values and a badge', () => {
    const wrapper = mount(ReadingsTable, { props: loadedProps });

    const rows = wrapper.findAll('tbody tr');
    expect(rows).toHaveLength(2);

    const cells = rows[0]!.findAll('td');
    expect(cells[0]!.text()).toBe('Compressed air station');
    expect(cells[1]!.text()).toBe('Compressor');
    expect(cells[0]!.find('svg').exists()).toBe(true);
    expect(cells[0]!.find('.bg-neutral').exists()).toBe(false);
    expect(cells[3]!.find('span').text()).toBe('.0');
    expect(cells[2]!.text()).toContain('Nov, ');
    expect(cells[2]!.text()).not.toContain('2026');
    expect(cells[3]!.text()).toBe('169.0');
    expect(cells[4]!.text()).toBe('87.50');
    expect(cells[5]!.find('span').text()).toBe('MEDIUM');
    expect(cells[5]!.find('span').classes()).toContain('bg-neutral/25');
    expect(rows[1]!.findAll('td')[5]!.find('span').classes()).toContain('bg-bad/25');
  });

  it('marks the sorted column', () => {
    const wrapper = mount(ReadingsTable, {
      props: { ...loadedProps, sortBy: 'energyKwh', direction: 'desc' },
    });

    const headers = wrapper.findAll('th');
    expect(headers[3]!.attributes('aria-sort')).toBe('descending');
    expect(headers[3]!.find('svg').classes()).toContain('rotate-180');
    expect(headers[0]!.attributes('aria-sort')).toBe('none');
    expect(headers[0]!.find('svg').exists()).toBe(false);
  });

  it('emits the field of the clicked column header', async () => {
    const wrapper = mount(ReadingsTable, { props: loadedProps });

    await findButton(wrapper, 'Consumption (kWh)').trigger('click');

    expect(wrapper.emitted('sort')).toEqual([['energyKwh']]);
  });

  it('emits when a pagination button is clicked', async () => {
    const wrapper = mount(ReadingsTable, {
      props: { ...loadedProps, readingsPage: { ...firstPage, page: 1 } },
    });

    await findButton(wrapper, 'Previous').trigger('click');
    await findButton(wrapper, 'Next').trigger('click');

    expect(wrapper.emitted('previousPage')).toHaveLength(1);
    expect(wrapper.emitted('nextPage')).toHaveLength(1);
    expect(wrapper.text()).toContain('Page 2 of 3');
  });

  it('disables "Previous" on the first page and "Next" on the last page', () => {
    const firstPageWrapper = mount(ReadingsTable, { props: loadedProps });
    const lastPageWrapper = mount(ReadingsTable, {
      props: { ...loadedProps, readingsPage: { ...firstPage, page: 2 } },
    });

    expect(findButton(firstPageWrapper, 'Previous').attributes('disabled')).toBeDefined();
    expect(findButton(firstPageWrapper, 'Next').attributes('disabled')).toBeUndefined();
    expect(findButton(lastPageWrapper, 'Next').attributes('disabled')).toBeDefined();
  });

  it('shows a neutral message when loading failed', () => {
    const wrapper = mount(ReadingsTable, {
      props: { ...loadedProps, readingsPage: null, hasError: true },
    });

    expect(wrapper.find('[role="alert"]').text()).toContain('could not be loaded');
    expect(wrapper.find('table').exists()).toBe(false);
  });
});
