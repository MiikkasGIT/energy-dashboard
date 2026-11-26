import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import EnergyByAsset from '../src/readings/EnergyByAsset.vue';
import type { AssetEnergyShare } from '../src/readings/readings.types';

const assets: AssetEnergyShare[] = [
  {
    asset: 'Paint shop dryer',
    assetType: 'process_heat',
    totalEnergyKwh: 68308.3,
    highPriceEnergyKwh: 16462.3,
    energyShare: 0.6,
    highPriceEnergyShare: 0.241,
  },
  {
    asset: 'Hall ventilation and HVAC',
    assetType: 'hvac',
    totalEnergyKwh: 22769.4,
    highPriceEnergyKwh: 0,
    energyShare: 0.15,
    highPriceEnergyShare: 0,
  },
];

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
      props: { assets, period: '16–22 Nov 2026', hasError: false },
    });

    expect(wrapper.find('h2').text()).toBe('Energy by asset');
    expect(wrapper.find('header p').text()).toBe('16–22 Nov 2026, all hours');

    const headers: string[] = [];
    for (const header of wrapper.findAll('th')) {
      headers.push(header.text());
    }
    expect(headers).toEqual(['Asset', '', 'Energy (kWh)', 'Share', 'In HIGH hours']);
  });

  it('shows one row per asset with icon, name, type, energy and both shares', () => {
    const wrapper = mount(EnergyByAsset, {
      props: { assets, period: '16–22 Nov 2026', hasError: false },
    });

    const rows = wrapper.findAll('tbody tr');
    expect(rows).toHaveLength(2);
    expect(rows[0]!.find('svg').exists()).toBe(true);
    expect(cellTexts(rows[0]!)).toEqual([
      'Paint shop dryerProcess heat',
      '',
      '68,308.3',
      '60.0%',
      '24.1%',
    ]);
    expect(cellTexts(rows[1]!)[0]).toBe('Hall ventilation and HVACHVAC');
    expect(cellTexts(rows[1]!)[4]).toBe('0.0%');
  });

  it('shows the decimals in the secondary colour', () => {
    const wrapper = mount(EnergyByAsset, {
      props: { assets, period: '16–22 Nov 2026', hasError: false },
    });

    const cells = wrapper.findAll('tbody tr')[0]!.findAll('td');
    expect(cells[2]!.find('span').text()).toBe('.3');
    expect(cells[4]!.find('span').text()).toBe('.1%');
  });

  it('draws the bars relative to the largest asset', () => {
    const wrapper = mount(EnergyByAsset, {
      props: { assets, period: '16–22 Nov 2026', hasError: false },
    });

    const bars = wrapper.findAll('.bg-brand');
    expect(bars[0]!.attributes('style')).toContain('width: 100%');
    expect(bars[1]!.attributes('style')).toContain('width: 25%');
  });

  it('shows an error message and no table when loading failed', () => {
    const wrapper = mount(EnergyByAsset, { props: { assets: [], period: '', hasError: true } });

    expect(wrapper.find('[role="alert"]').text()).toContain('could not be loaded');
    expect(wrapper.find('table').exists()).toBe(false);
  });
});
