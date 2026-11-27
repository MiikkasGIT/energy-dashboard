import { mount, type VueWrapper } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import WorkdayProfile from '../src/readings/WorkdayProfile.vue';
import type { WorkdayHour } from '../src/readings/readings.types';
import {
  buildWorkdayChart,
  mixWorkdayHours,
  revealWorkdayChart,
  smoothstep,
} from '../src/readings/readings.workday';

/** A whole day: little energy at night, HIGH prices from 17:00 to 20:00, the peak at 18:00. */
function createWorkdayProfile(): WorkdayHour[] {
  const workdayProfile: WorkdayHour[] = [];
  for (let hourOfDay = 0; hourOfDay < 24; hourOfDay += 1) {
    workdayProfile.push({
      hourOfDay,
      averageEnergyKwh: 2000,
      averagePriceEurMwh: 80,
      priceLevel: 'MEDIUM',
    });
  }
  workdayProfile[3] = {
    hourOfDay: 3,
    averageEnergyKwh: 500,
    averagePriceEurMwh: 40,
    priceLevel: 'LOW',
  };
  for (let hourOfDay = 17; hourOfDay <= 20; hourOfDay += 1) {
    workdayProfile[hourOfDay] = {
      hourOfDay,
      averageEnergyKwh: 3000,
      averagePriceEurMwh: 130,
      priceLevel: 'HIGH',
    };
  }
  workdayProfile[18] = {
    hourOfDay: 18,
    averageEnergyKwh: 3932,
    averagePriceEurMwh: 162,
    priceLevel: 'HIGH',
  };
  return workdayProfile;
}

describe('buildWorkdayChart', () => {
  const chart = buildWorkdayChart(createWorkdayProfile());

  it('scales the bars to the next round energy and leaves room for its label', () => {
    expect(chart.energyScaleLabel).toBe('4,000 kWh');
    expect(chart.energyScaleTop).toBe(16);
    expect(chart.hours[18]!.barHeight).toBeCloseTo((3932 / 4000) * 104, 10);
    expect(chart.hours[18]!.barTop).toBeCloseTo(120 - (3932 / 4000) * 104, 10);
    expect(chart.hours[0]!.barHeight).toBeCloseTo((2000 / 4000) * 104, 10);
  });

  it('puts each hour into its own column', () => {
    expect(chart.hours).toHaveLength(24);
    expect(chart.hours[0]!.columnStart).toBe('0%');
    expect(chart.hours[18]!.columnStart).toBe('75%');
  });

  it('puts the highest price at the top and the lowest at the bottom of the price chart', () => {
    expect(chart.hours[18]!.priceTop).toBe(8);
    expect(chart.hours[3]!.priceTop).toBe(112);
  });

  it('draws the price as one curve through the middle of every hour', () => {
    expect(chart.priceLine.startsWith('M0.5 ')).toBe(true);
    expect(chart.priceLine.split(' C')).toHaveLength(24);
    const lastTop = Math.round(chart.hours[23]!.priceTop * 100) / 100;
    expect(chart.priceLine.endsWith(` 23.5 ${lastTop}`)).toBe(true);
  });

  it('closes the fill below the curve along the bottom of the chart', () => {
    expect(chart.priceArea).toBe(`${chart.priceLine} L23.5 120 L0.5 120 Z`);
  });

  it('puts a grid line at every 50 €/MWh between the lowest and the highest price', () => {
    const labels: string[] = [];
    for (const gridLine of chart.priceGridLines) {
      labels.push(gridLine.label);
    }
    expect(labels).toEqual(['50', '100', '150']);
    expect(chart.priceGridLines[0]!.top).toBeGreaterThan(chart.priceGridLines[2]!.top);
  });

  it('puts the threshold at the lowest price of the HIGH hours', () => {
    expect(chart.thresholdTop).toBe(chart.hours[17]!.priceTop);
  });

  it('describes each hour with energy, price and cost', () => {
    expect(chart.hours[18]!.energyAndCostLabel).toBe('3,932 kWh · 637 € per hour');
  });
});

describe('revealWorkdayChart', () => {
  const chart = buildWorkdayChart(createWorkdayProfile());

  it('is the chart at rest once it has appeared', () => {
    const revealedChart = revealWorkdayChart(chart, chart.hours, 1);

    expect(revealedChart).toEqual(chart);
  });

  it('starts with a flat price line in the middle and no bars', () => {
    const revealedChart = revealWorkdayChart(chart, chart.hours, 0);

    expect(revealedChart.priceLine.startsWith('M0.5 60 ')).toBe(true);
    expect(revealedChart.priceLine.endsWith(' 23.5 60')).toBe(true);
    expect(revealedChart.hours[18]!.priceTop).toBe(60);
    expect(revealedChart.hours[0]!.barHeight).toBe(0);
    expect(revealedChart.hours[0]!.barTop).toBe(120);
    expect(revealedChart.thresholdTop).toBe(chart.thresholdTop);
  });

  it('lets the price line grow into its shape and each bar start a little later', () => {
    const revealedChart = revealWorkdayChart(chart, chart.hours, 0.5);

    expect(revealedChart.hours[18]!.priceTop).toBe(34);
    expect(revealedChart.hours[3]!.priceTop).toBe(86);
    expect(revealedChart.hours[0]!.barHeight).toBeCloseTo(chart.hours[0]!.barHeight * 0.5, 10);
    const lateShare = (0.5 - 20 * 0.015) / (1 - 20 * 0.015);
    expect(revealedChart.hours[20]!.barHeight).toBeCloseTo(
      chart.hours[20]!.barHeight * lateShare,
      10,
    );
  });

  it('leaves a bar at the bottom until its turn has come', () => {
    const revealedChart = revealWorkdayChart(chart, chart.hours, 0.1);

    expect(revealedChart.hours[20]!.barHeight).toBe(0);
  });
});

describe('mixWorkdayHours', () => {
  const targetHours = buildWorkdayChart(createWorkdayProfile()).hours;
  const quietProfile = createWorkdayProfile();
  quietProfile[18] = { ...quietProfile[18]!, averageEnergyKwh: 1000, averagePriceEurMwh: 101 };
  const startHours = buildWorkdayChart(quietProfile).hours;

  it('starts at the hours of the range before and ends at the hours of the new one', () => {
    expect(mixWorkdayHours(startHours, targetHours, 0)[18]!.barHeight).toBe(
      startHours[18]!.barHeight,
    );
    expect(mixWorkdayHours(startHours, targetHours, 1)).toEqual(targetHours);
  });

  it('lets an hour grow from the bottom that the hours before did not have', () => {
    // An asset that only runs during the day has no hours at night.
    const dayHours = startHours.slice(6, 22);

    const mixedHours = mixWorkdayHours(dayHours, targetHours, 0.5);

    expect(mixedHours).toHaveLength(24);
    expect(mixedHours[0]!.barHeight).toBeCloseTo(targetHours[0]!.barHeight / 2, 10);
    expect(mixedHours[0]!.priceTop).toBe(targetHours[0]!.priceTop);
    expect(mixWorkdayHours(targetHours, dayHours, 0.5)).toHaveLength(16);
  });

  it('moves the bars and the price line and takes everything else from the new range', () => {
    const mixedHour = mixWorkdayHours(startHours, targetHours, 0.5)[18]!;

    const barHeight = (startHours[18]!.barHeight + targetHours[18]!.barHeight) / 2;
    expect(mixedHour.barHeight).toBeCloseTo(barHeight, 10);
    expect(mixedHour.barTop).toBeCloseTo(120 - barHeight, 10);
    expect(mixedHour.priceTop).toBeCloseTo(
      (startHours[18]!.priceTop + targetHours[18]!.priceTop) / 2,
      10,
    );
    expect(mixedHour.priceLabel).toBe('162 €/MWh');
  });
});

describe('smoothstep', () => {
  it('fades in between the two points, slowly at both ends', () => {
    expect(smoothstep(0.1, 0.15, 0.7)).toBe(0);
    expect(smoothstep(0.425, 0.15, 0.7)).toBeCloseTo(0.5, 10);
    expect(smoothstep(0.2, 0, 1)).toBeCloseTo(0.104, 10);
    expect(smoothstep(0.9, 0.15, 0.7)).toBe(1);
  });
});

describe('WorkdayProfile', () => {
  function mountWorkdayProfile(): VueWrapper {
    return mount(WorkdayProfile, { props: { workdayProfile: createWorkdayProfile() } });
  }

  it('shows the title, a label above each chart and the hours below', () => {
    const wrapper = mountWorkdayProfile();

    expect(wrapper.find('h2').text()).toBe('Weekday load profile');
    expect(wrapper.text()).toContain('Consumption (kWh)');
    expect(wrapper.text()).toContain('Day-ahead price (€/MWh)');
    expect(wrapper.text()).toContain('0:006:0012:0018:00');
  });

  it('shows one bar per hour, red in HIGH price hours', () => {
    const wrapper = mountWorkdayProfile();
    const energyChart = wrapper.findAll('svg')[0]!;

    expect(energyChart.findAll('rect[rx="3"]')).toHaveLength(24);
    expect(energyChart.findAll('rect.fill-bad')).toHaveLength(4);
    expect(energyChart.findAll('rect.fill-brand\\/90')).toHaveLength(20);
    expect(energyChart.find('text').text()).toBe('4,000 kWh');
  });

  it('shows the price as a line with the threshold of the HIGH hours', () => {
    const wrapper = mountWorkdayProfile();
    const priceChart = wrapper.findAll('svg')[1]!;

    expect(priceChart.findAll('path.stroke-brand')).toHaveLength(1);
    expect(priceChart.findAll('line.stroke-bad\\/75')).toHaveLength(1);
    expect(priceChart.find('text.fill-bad').text()).toBe('High-price threshold');
    expect(priceChart.findAll('text.fill-white\\/60')).toHaveLength(3);
  });

  it('highlights a hovered hour in both charts and describes it', async () => {
    const wrapper = mountWorkdayProfile();
    expect(wrapper.findAll('rect.opacity-40')).toHaveLength(0);

    await wrapper.findAll('svg')[0]!.find('[data-hour="18"]').trigger('pointerenter');

    expect(wrapper.findAll('rect.opacity-40')).toHaveLength(23);
    expect(wrapper.findAll('rect[rx="3"]')[18]!.classes()).not.toContain('opacity-40');
    const crosshair = wrapper.find('line.stroke-white\\/15');
    expect(Number.parseFloat(crosshair.attributes('x1')!)).toBeCloseTo(77.0833, 3);
    expect(wrapper.findAll('circle')).toHaveLength(1);
    expect(wrapper.find('[data-tooltip]').text()).toBe(
      '162 €/MWh18:003,932 kWh · 637 € per hourHigh-price hour',
    );
  });

  it('names a high-price hour in the tooltip only when the hour is one', async () => {
    const wrapper = mountWorkdayProfile();

    await wrapper.findAll('svg')[0]!.find('[data-hour="6"]').trigger('pointerenter');

    expect(wrapper.find('[data-tooltip]').text()).not.toContain('High-price hour');
  });

  it('removes the highlight when the pointer leaves the charts', async () => {
    const wrapper = mountWorkdayProfile();
    await wrapper.findAll('svg')[1]!.find('[data-hour="6"]').trigger('pointerenter');

    await wrapper.find('svg').element.parentElement!.dispatchEvent(new Event('pointerleave'));
    await wrapper.vm.$nextTick();

    expect(wrapper.findAll('rect.opacity-40')).toHaveLength(0);
    expect(wrapper.findAll('circle')).toHaveLength(0);
    expect(wrapper.find('[data-tooltip]').exists()).toBe(false);
  });

  it('stays empty while the hours are loading', () => {
    const wrapper = mount(WorkdayProfile, { props: { workdayProfile: [] } });

    expect(wrapper.findAll('svg')).toHaveLength(0);
  });
});
