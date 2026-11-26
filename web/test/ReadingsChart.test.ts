import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, type VNode } from 'vue';
import ReadingsChart from '../src/readings/ReadingsChart.vue';
import { buildChartOption, findHighPriceRanges } from '../src/readings/readings.chart';
import type { HourlyReading, PriceLevel } from '../src/readings/readings.types';

// The real chart needs a canvas. The stub keeps the option so the tests can look at it.
vi.mock('vue-echarts', () => {
  return {
    default: defineComponent({
      name: 'VChart',
      props: { option: { type: Object, required: true } },
      render(): VNode {
        return h('div');
      },
    }),
  };
});

/** Hours in local time, starting at 22:00 on Monday 16 November 2026. */
function buildHours(priceLevels: PriceLevel[]): HourlyReading[] {
  const hours: HourlyReading[] = [];
  for (let index = 0; index < priceLevels.length; index += 1) {
    hours.push({
      hour: new Date(2026, 10, 16, 22 + index),
      totalEnergyKwh: 600 + index,
      priceEurMwh: 80 + index,
      priceLevel: priceLevels[index]!,
    });
  }
  return hours;
}

const hours = buildHours(['LOW', 'HIGH', 'HIGH', 'MEDIUM', 'HIGH']);

describe('findHighPriceRanges', () => {
  it('returns one range per run of neighbouring HIGH hours', () => {
    expect(findHighPriceRanges(hours)).toEqual([
      { firstIndex: 1, lastIndex: 2 },
      { firstIndex: 4, lastIndex: 4 },
    ]);
  });

  it('returns nothing when there is no HIGH hour', () => {
    expect(findHighPriceRanges(buildHours(['LOW', 'MEDIUM']))).toEqual([]);
  });
});

describe('buildChartOption', () => {
  const option = buildChartOption(hours);

  it('labels every hour with day and hour for the tooltip', () => {
    expect(option.xAxis).toMatchObject({
      data: [
        'Mon 16 Nov, 22:00',
        'Mon 16 Nov, 23:00',
        'Tue 17 Nov, 00:00',
        'Tue 17 Nov, 01:00',
        'Tue 17 Nov, 02:00',
      ],
    });
  });

  it('shows the energy as bars with a band behind each run of HIGH hours', () => {
    expect(option.series).toMatchObject([
      {
        name: 'Energy',
        type: 'bar',
        data: [600, 601, 602, 603, 604],
        markArea: {
          data: [
            [{ xAxis: 1 }, { xAxis: 2 }],
            [{ xAxis: 4 }, { xAxis: 4 }],
          ],
        },
      },
      {},
    ]);
  });

  it('shows the price as a line on the second axis', () => {
    expect(option.series).toMatchObject([
      {},
      { name: 'Price', type: 'line', yAxisIndex: 1, data: [80, 81, 82, 83, 84] },
    ]);
  });
});

describe('ReadingsChart', () => {
  it('shows the title, the legend and a chart built from the hours', () => {
    const wrapper = mount(ReadingsChart, { props: { hours } });

    expect(wrapper.find('h2').text()).toBe('Energy and price per hour');

    const legendTexts: string[] = [];
    for (const legendItem of wrapper.findAll('li')) {
      legendTexts.push(legendItem.text());
    }
    expect(legendTexts).toEqual(['Energy (kWh)', 'Price (€/MWh)', 'HIGH price hours']);

    const chart = wrapper.findComponent({ name: 'VChart' });
    expect(chart.props('option')).toMatchObject({
      series: [{ data: [600, 601, 602, 603, 604] }, { data: [80, 81, 82, 83, 84] }],
    });
  });
});
