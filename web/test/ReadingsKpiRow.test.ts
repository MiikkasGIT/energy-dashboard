import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import ReadingsKpiRow from '../src/readings/ReadingsKpiRow.vue';
import type { ReadingsSummary } from '../src/readings/readings.types';

const summary: ReadingsSummary = {
  totalEnergyMwh: 382.0192,
  averagePricePaidEurMwh: 102.488,
  highPriceEnergyShare: 0.22607,
  highPriceCostShare: 0.3239,
};

const previousSummary: ReadingsSummary = {
  totalEnergyMwh: 393.2569,
  averagePricePaidEurMwh: 97.53,
  highPriceEnergyShare: 0.21693,
  highPriceCostShare: 0.31397,
};

/** Returns "label: value" for each card. */
function cardTexts(summaryToShow: ReadingsSummary | null): string[] {
  const wrapper = mount(ReadingsKpiRow, {
    props: {
      summary: summaryToShow,
      previousSummary: null,
      comparison: 'vs. prior 7 days',
      assetLabel: 'All assets',
    },
  });
  const texts: string[] = [];
  for (const card of wrapper.findAll('section')) {
    const paragraphs = card.findAll('p');
    const label = paragraphs[0]!.text();
    const value = paragraphs[1]!.text().replace(/\s+/g, ' ');
    texts.push(`${label}: ${value}`);
  }
  return texts;
}

describe('ReadingsKpiRow', () => {
  it('shows the four figures with their labels and units', () => {
    expect(cardTexts(summary)).toEqual([
      'Consumption: 382.0 MWh',
      'Weighted avg. price: 102.49 €/MWh',
      'Consumption in high-price hours: 22.6%',
      'Cost in high-price hours: 32.4%',
    ]);
  });

  it('shows a dash for each figure while the summary is loading', () => {
    expect(cardTexts(null)).toEqual([
      'Consumption: –',
      'Weighted avg. price: –',
      'Consumption in high-price hours: –',
      'Cost in high-price hours: –',
    ]);
  });

  it('shows an icon before each label that takes its colour when the card is hovered', () => {
    const wrapper = mount(ReadingsKpiRow, {
      props: {
        summary,
        previousSummary: null,
        comparison: 'vs. prior 7 days',
        assetLabel: 'All assets',
      },
    });

    const hoverClasses: string[] = [];
    for (const card of wrapper.findAll('section')) {
      const icon = card.find('p svg');
      expect(icon.classes()).toContain('text-white/40');
      hoverClasses.push(icon.classes().find((name) => name.startsWith('group-hover:'))!);
    }
    expect(hoverClasses).toEqual([
      'group-hover:text-warn',
      'group-hover:text-good',
      'group-hover:text-brand',
      'group-hover:text-bad',
    ]);
  });

  it('shows the change against the previous period under each figure, green down and red up', () => {
    const wrapper = mount(ReadingsKpiRow, {
      props: { summary, previousSummary, comparison: 'vs. prior 7 days', assetLabel: 'All assets' },
    });

    const changes: string[] = [];
    for (const card of wrapper.findAll('section')) {
      const change = card.findAll('p').at(-1)!;
      const tone = change.classes().find((name) => name === 'text-good' || name === 'text-bad')!;
      changes.push(`${change.text().replace(/\s+/g, ' ')} ${tone}`);
    }
    expect(changes).toEqual([
      'Down 2.9% vs. prior 7 days text-good',
      'Up 5.1% vs. prior 7 days text-bad',
      'Up +0.9 pp vs. prior 7 days text-bad',
      'Up +1.0 pp vs. prior 7 days text-bad',
    ]);
  });

  it('points the triangle down for a decrease and up for an increase', () => {
    const wrapper = mount(ReadingsKpiRow, {
      props: { summary, previousSummary, comparison: 'vs. prior 7 days', assetLabel: 'All assets' },
    });
    const triangles = wrapper.findAll('section > p:last-child svg');

    expect(triangles[0]!.classes()).toContain('rotate-180');
    expect(triangles[1]!.classes()).not.toContain('rotate-180');
  });

  it('shows the static sublabels when there is no previous period', () => {
    const wrapper = mount(ReadingsKpiRow, {
      props: {
        summary,
        previousSummary: null,
        comparison: 'vs. prior 7 days',
        assetLabel: 'All assets',
      },
    });

    const sublabels: string[] = [];
    for (const card of wrapper.findAll('section')) {
      sublabels.push(card.findAll('p').at(-1)!.text());
    }
    expect(sublabels).toEqual([
      'All assets',
      'Weighted by consumption',
      'Share of total consumption',
      'Share of energy cost',
    ]);
  });

  it('has exactly one line under the value of each figure', () => {
    const wrapper = mount(ReadingsKpiRow, {
      props: { summary, previousSummary, comparison: 'vs. prior 7 days', assetLabel: 'All assets' },
    });

    for (const card of wrapper.findAll('section')) {
      expect(card.findAll('p')).toHaveLength(3);
    }
  });
});
