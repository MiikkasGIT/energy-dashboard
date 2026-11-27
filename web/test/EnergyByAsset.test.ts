import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import EnergyByAsset from '../src/readings/EnergyByAsset.vue';
import type { AssetEnergyShare } from '../src/readings/readings.types';

const assets: AssetEnergyShare[] = [
  {
    asset: 'Paint shop dryer',
    assetType: 'process_heat',
    totalEnergyMwh: 68.3083,
    highPriceCostEur: 2417.6,
    energyShare: 0.6,
  },
  {
    asset: 'Hall ventilation and HVAC',
    assetType: 'hvac',
    totalEnergyMwh: 22.7694,
    highPriceCostEur: 0,
    energyShare: 0.15,
  },
];

const sorting = { sortBy: 'totalEnergyMwh', direction: 'desc' } as const;

function cellTexts(row: ReturnType<ReturnType<typeof mount>['find']>): string[] {
  const texts: string[] = [];
  for (const cell of row.findAll('td')) {
    texts.push(cell.text().replace(/\s+/g, ' '));
  }
  return texts;
}

describe('EnergyByAsset', () => {
  it('shows the title, the period and the column headers', () => {
    const wrapper = mount(EnergyByAsset, {
      props: { assets, period: '16–22 Nov 2026', hasError: false, selectedAsset: null, ...sorting },
    });

    expect(wrapper.find('h2').text()).toBe('Consumption by asset');
    expect(wrapper.find('header p').text()).toBe('16–22 Nov 2026');

    const headers: string[] = [];
    for (const header of wrapper.findAll('th')) {
      headers.push(header.text());
    }
    expect(headers).toEqual(['Asset', '', 'Consumption (MWh)', 'Share', 'High-price cost (€)']);
  });

  it('marks the sorted column with an arrow that points down for descending', () => {
    const wrapper = mount(EnergyByAsset, {
      props: { assets, period: '16–22 Nov 2026', hasError: false, selectedAsset: null, ...sorting },
    });

    const headers = wrapper.findAll('th');
    expect(headers[2]!.attributes('aria-sort')).toBe('descending');
    expect(headers[2]!.find('svg').classes()).toContain('rotate-180');
    expect(headers[0]!.attributes('aria-sort')).toBe('none');
    expect(headers[0]!.find('svg').exists()).toBe(false);
  });

  it('points the arrow up for ascending', () => {
    const wrapper = mount(EnergyByAsset, {
      props: {
        assets,
        period: '16–22 Nov 2026',
        hasError: false,
        selectedAsset: null,
        sortBy: 'asset',
        direction: 'asc',
      },
    });

    const header = wrapper.findAll('th')[0]!;
    expect(header.attributes('aria-sort')).toBe('ascending');
    expect(header.find('svg').classes()).not.toContain('rotate-180');
  });

  it('emits the field of the clicked header and does not select an asset', async () => {
    const wrapper = mount(EnergyByAsset, {
      props: { assets, period: '16–22 Nov 2026', hasError: false, selectedAsset: null, ...sorting },
    });

    for (const button of wrapper.findAll('thead button')) {
      await button.trigger('click');
    }

    expect(wrapper.emitted('sort')).toEqual([['asset'], ['totalEnergyMwh'], ['highPriceCostEur']]);
    expect(wrapper.emitted('select')).toBeUndefined();
  });

  it('has no sort button for the share', () => {
    const wrapper = mount(EnergyByAsset, {
      props: { assets, period: '16–22 Nov 2026', hasError: false, selectedAsset: null, ...sorting },
    });

    const shareHeader = wrapper.findAll('th')[3]!;
    expect(shareHeader.text()).toBe('Share');
    expect(shareHeader.find('button').exists()).toBe(false);
    expect(shareHeader.attributes('aria-sort')).toBeUndefined();
  });

  it('shows one row per asset with name, type, energy, share and high-price cost', () => {
    const wrapper = mount(EnergyByAsset, {
      props: { assets, period: '16–22 Nov 2026', hasError: false, selectedAsset: null, ...sorting },
    });

    const rows = wrapper.findAll('tbody tr');
    expect(rows).toHaveLength(2);
    expect(cellTexts(rows[0]!)).toEqual([
      'Paint shop dryerProcess heat',
      '',
      '68.3',
      '60.0%',
      '2,418',
    ]);
    expect(cellTexts(rows[1]!)[0]).toBe('Hall ventilation and HVACHVAC');
    expect(cellTexts(rows[1]!)[4]).toBe('0');
  });

  it('shows the decimals in the secondary colour', () => {
    const wrapper = mount(EnergyByAsset, {
      props: { assets, period: '16–22 Nov 2026', hasError: false, selectedAsset: null, ...sorting },
    });

    const cells = wrapper.findAll('tbody tr')[0]!.findAll('td');
    expect(cells[2]!.find('span').text()).toBe('.3');
    expect(cells[4]!.find('span').text()).toBe(',418');
  });

  it('draws the bars relative to the largest asset', () => {
    const wrapper = mount(EnergyByAsset, {
      props: { assets, period: '16–22 Nov 2026', hasError: false, selectedAsset: null, ...sorting },
    });

    const bars = wrapper.findAll('.bg-brand');
    expect(bars[0]!.attributes('style')).toContain('width: 100%');
    expect(bars[1]!.attributes('style')).toContain('width: 25%');
  });

  it('emits the asset of the clicked row', async () => {
    const wrapper = mount(EnergyByAsset, {
      props: { assets, period: '16–22 Nov 2026', hasError: false, selectedAsset: null, ...sorting },
    });

    await wrapper.findAll('tbody button')[1]!.trigger('click');

    expect(wrapper.emitted('select')).toEqual([['Hall ventilation and HVAC']]);
  });

  it('does not dim or mark any row when no asset is selected', () => {
    const wrapper = mount(EnergyByAsset, {
      props: { assets, period: '16–22 Nov 2026', hasError: false, selectedAsset: null, ...sorting },
    });

    for (const row of wrapper.findAll('tbody tr')) {
      expect(row.findAll('td')[1]!.classes()).not.toContain('opacity-50');
      expect(row.find('button').attributes('aria-pressed')).toBe('false');
    }
  });

  it('marks the selected asset and dims only the bars of the others', () => {
    const wrapper = mount(EnergyByAsset, {
      props: {
        assets,
        period: '16–22 Nov 2026',
        hasError: false,
        selectedAsset: 'Hall ventilation and HVAC',
        ...sorting,
      },
    });

    const rows = wrapper.findAll('tbody tr');
    expect(rows[0]!.classes()).not.toContain('opacity-50');
    expect(rows[0]!.findAll('td')[1]!.classes()).toContain('opacity-50');
    expect(rows[1]!.findAll('td')[1]!.classes()).not.toContain('opacity-50');
    expect(rows[1]!.classes()).toContain('bg-white/8');
    expect(rows[1]!.find('button').attributes('aria-pressed')).toBe('true');
  });

  it('shows an error message and no table when loading failed', () => {
    const wrapper = mount(EnergyByAsset, {
      props: { assets: [], period: '', hasError: true, selectedAsset: null, ...sorting },
    });

    expect(wrapper.find('[role="alert"]').text()).toContain('could not be loaded');
    expect(wrapper.find('table').exists()).toBe(false);
  });
});
