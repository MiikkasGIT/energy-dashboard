import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import ReadingsHeatmap from '../src/readings/ReadingsHeatmap.vue';
import { buildEnergyHeatmap, buildPriceHeatmap } from '../src/readings/readings.heatmap';
import type { WeekdayHour } from '../src/readings/readings.types';

/** Monday 22:00 and 23:00 and Tuesday 0:00. */
const weekdayHours: WeekdayHour[] = [
  {
    weekday: 1,
    hourOfDay: 22,
    averageEnergyKwh: 600,
    averagePriceEurMwh: 150,
    priceLevel: 'HIGH',
  },
  {
    weekday: 1,
    hourOfDay: 23,
    averageEnergyKwh: 1600,
    averagePriceEurMwh: 90,
    priceLevel: 'MEDIUM',
  },
  {
    weekday: 2,
    hourOfDay: 0,
    averageEnergyKwh: 1100,
    averagePriceEurMwh: -50,
    priceLevel: 'LOW',
  },
];

describe('buildEnergyHeatmap', () => {
  const days = buildEnergyHeatmap(weekdayHours);

  it('puts the hours of each weekday into one row', () => {
    expect(days).toHaveLength(2);
    expect(days[0]!.label).toBe('Mon');
    expect(days[1]!.label).toBe('Tue');

    const firstDayColumns: number[] = [];
    for (const cell of days[0]!.cells) {
      firstDayColumns.push(cell.hourOfDay);
    }
    expect(firstDayColumns).toEqual([22, 23]);
    expect(days[1]!.cells[0]!.hourOfDay).toBe(0);
  });

  it('scales the opacity from the lowest to the highest energy', () => {
    expect(days[0]!.cells[0]!.opacity).toBeCloseTo(0.1, 10);
    expect(days[0]!.cells[1]!.opacity).toBeCloseTo(1, 10);
    expect(days[1]!.cells[0]!.opacity).toBeCloseTo(0.55, 10);
  });

  it('describes each cell with weekday, hour and energy', () => {
    expect(days[0]!.cells[1]!.tooltip).toBe('Mon, 23:00 · 1,600.0 kWh');
  });
});

describe('buildPriceHeatmap', () => {
  const days = buildPriceHeatmap(weekdayHours);

  it('sets the opacity by the price level of the hour', () => {
    expect(days[0]!.cells[0]!.opacity).toBe(1);
    expect(days[0]!.cells[1]!.opacity).toBe(0.35);
    expect(days[1]!.cells[0]!.opacity).toBe(0.08);
  });

  it('describes each cell with weekday, hour and price', () => {
    expect(days[1]!.cells[0]!.tooltip).toBe('Tue, 00:00 · -50.00 €/MWh');
  });
});

describe('ReadingsHeatmap', () => {
  it('shows the title, one cell per hour in its column, the hour labels and the legend', () => {
    const wrapper = mount(ReadingsHeatmap, {
      props: {
        title: 'When the plant uses power',
        subtitle: 'Total kWh per hour',
        days: buildEnergyHeatmap(weekdayHours),
        tone: 'brand',
      },
    });

    expect(wrapper.find('h2').text()).toBe('When the plant uses power');
    expect(wrapper.find('header p').text()).toBe('Total kWh per hour');

    const cells = wrapper.findAll('.group');
    expect(cells).toHaveLength(3);
    expect(cells[0]!.attributes('style')).toContain('grid-column-start: 23');
    expect(cells[0]!.find('.bg-brand').attributes('style')).toContain('opacity: 0.1');
    expect(cells[0]!.text()).toBe('Mon, 22:00 · 600.0 kWh');

    expect(wrapper.text()).toContain('12 AM');
    expect(wrapper.text()).toContain('11 PM');
    expect(wrapper.text()).toContain('Low');
    expect(wrapper.text()).toContain('High');
    expect(wrapper.text()).not.toContain('Medium');
  });

  it('uses the red tone and a legend with the three price levels for the price', () => {
    const wrapper = mount(ReadingsHeatmap, {
      props: {
        title: 'When power is expensive',
        subtitle: 'Day-ahead price per hour',
        days: buildPriceHeatmap(weekdayHours),
        tone: 'bad',
      },
    });

    expect(wrapper.findAll('.group .bg-bad')).toHaveLength(3);

    const legendEntries = wrapper.findAll('li');
    expect(legendEntries).toHaveLength(3);
    expect(legendEntries[1]!.text()).toBe('Medium');
    expect(legendEntries[1]!.find('span').attributes('style')).toContain('opacity: 0.35');
  });

  it('stays empty while the hours are loading', () => {
    const wrapper = mount(ReadingsHeatmap, {
      props: {
        title: 'When the plant uses power',
        subtitle: 'Total kWh per hour',
        days: [],
        tone: 'brand',
      },
    });

    expect(wrapper.findAll('.group')).toHaveLength(0);
  });
});
