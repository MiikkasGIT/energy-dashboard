import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ReadingsTable from '../src/readings/ReadingsTable.vue';
import { fetchReadings } from '../src/readings/readings.api';
import type { ReadingsPage } from '../src/readings/readings.types';

vi.mock('../src/readings/readings.api');

const fetchReadingsMock = vi.mocked(fetchReadings);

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

function findButton(wrapper: VueWrapper, label: string): ReturnType<VueWrapper['find']> {
  const buttons = wrapper.findAll('button');
  for (const button of buttons) {
    if (button.text().startsWith(label)) {
      return button;
    }
  }
  throw new Error(`Button "${label}" not found`);
}

async function mountLoadedTable(): Promise<VueWrapper> {
  const wrapper = mount(ReadingsTable);
  await flushPromises();
  return wrapper;
}

describe('ReadingsTable', () => {
  beforeEach(() => {
    fetchReadingsMock.mockReset();
    fetchReadingsMock.mockResolvedValue(firstPage);
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('shows a loading text until the first page has arrived', async () => {
    const wrapper = mount(ReadingsTable);
    await wrapper.vm.$nextTick();

    expect(wrapper.text()).toContain('Loading readings');
    expect(wrapper.find('table').exists()).toBe(false);

    await flushPromises();

    expect(wrapper.text()).not.toContain('Loading readings');
    expect(wrapper.find('table').exists()).toBe(true);
  });

  it('loads the first page sorted by time', async () => {
    await mountLoadedTable();

    expect(fetchReadingsMock).toHaveBeenCalledWith({
      page: 0,
      size: 10,
      sortBy: 'measuredAt',
      direction: 'asc',
    });
  });

  it('shows one row per reading with formatted values and a badge', async () => {
    const wrapper = await mountLoadedTable();

    const rows = wrapper.findAll('tbody tr');
    expect(rows).toHaveLength(2);

    const cells = rows[0]!.findAll('td');
    expect(cells[0]!.text()).toBe('Compressed air station');
    expect(cells[1]!.text()).toBe('compressor');
    expect(cells[2]!.text()).toContain('2026');
    expect(cells[3]!.text()).toBe('169.0');
    expect(cells[4]!.text()).toBe('87.50');
    expect(cells[5]!.find('span').text()).toBe('MEDIUM');
    expect(cells[5]!.find('span').classes()).toContain('bg-amber-100');
    expect(rows[1]!.findAll('td')[5]!.find('span').classes()).toContain('bg-red-100');
  });

  it('sorts ascending on the first click on a header and descending on the second', async () => {
    const wrapper = await mountLoadedTable();

    await findButton(wrapper, 'Energy (kWh)').trigger('click');
    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      page: 0,
      size: 10,
      sortBy: 'energyKwh',
      direction: 'asc',
    });

    await findButton(wrapper, 'Energy (kWh)').trigger('click');
    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      page: 0,
      size: 10,
      sortBy: 'energyKwh',
      direction: 'desc',
    });
    expect(wrapper.findAll('th')[3]!.attributes('aria-sort')).toBe('descending');
  });

  it('moves between pages and goes back to the first page when the sorting changes', async () => {
    const wrapper = await mountLoadedTable();

    expect(findButton(wrapper, 'Previous').attributes('disabled')).toBeDefined();

    await findButton(wrapper, 'Next').trigger('click');
    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      page: 1,
      size: 10,
      sortBy: 'measuredAt',
      direction: 'asc',
    });

    await findButton(wrapper, 'Asset').trigger('click');
    expect(fetchReadingsMock).toHaveBeenLastCalledWith({
      page: 0,
      size: 10,
      sortBy: 'asset',
      direction: 'asc',
    });
  });

  it('disables "Next" on the last page', async () => {
    fetchReadingsMock.mockResolvedValue({ ...firstPage, totalPages: 1 });

    const wrapper = await mountLoadedTable();

    expect(findButton(wrapper, 'Next').attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('Page 1 of 1');
  });

  it('shows a neutral message when loading fails', async () => {
    fetchReadingsMock.mockRejectedValue(new Error('Loading readings failed with status 500'));

    const wrapper = await mountLoadedTable();

    expect(wrapper.find('[role="alert"]').text()).toContain('could not be loaded');
    expect(wrapper.text()).not.toContain('status 500');
    expect(wrapper.find('table').exists()).toBe(false);
  });
});
