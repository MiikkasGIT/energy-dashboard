import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import ReadingsKpiRow from '../src/readings/ReadingsKpiRow.vue';
import type { ReadingsSummary } from '../src/readings/readings.types';

const summary: ReadingsSummary = {
  totalEnergyMwh: 382.0192,
  averagePricePaidEurMwh: 102.488,
  highPriceEnergyShare: 0.22607,
};

/** Returns "label: value" for each card. */
function cardTexts(summaryToShow: ReadingsSummary | null): string[] {
  const wrapper = mount(ReadingsKpiRow, { props: { summary: summaryToShow } });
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
  it('shows the three figures with their labels and units', () => {
    expect(cardTexts(summary)).toEqual([
      'Total energy: 382.0 MWh',
      'Average price paid: 102.49 €/MWh',
      'Energy in HIGH price hours: 22.6%',
    ]);
  });

  it('shows a dash for each figure while the summary is loading', () => {
    expect(cardTexts(null)).toEqual([
      'Total energy: –',
      'Average price paid: –',
      'Energy in HIGH price hours: –',
    ]);
  });
});
