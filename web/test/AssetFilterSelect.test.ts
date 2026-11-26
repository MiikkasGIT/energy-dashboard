import { mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import AssetFilterSelect from '../src/readings/AssetFilterSelect.vue';
import type { AssetFilter } from '../src/readings/readings.types';

const assetNames = ['Induction furnace 1', 'Paint shop dryer'];

let wrapper: VueWrapper;

function mountSelect(selectedAsset: AssetFilter): VueWrapper {
  wrapper = mount(AssetFilterSelect, {
    props: { assetNames, selectedAsset },
    attachTo: document.body,
  });
  return wrapper;
}

function optionTexts(): string[] {
  const texts: string[] = [];
  for (const option of wrapper.findAll('[role="option"]')) {
    texts.push(option.text());
  }
  return texts;
}

afterEach((): void => {
  wrapper.unmount();
});

describe('AssetFilterSelect', () => {
  it('shows "All assets" without a filter and the asset name with one', () => {
    expect(mountSelect(null).find('button').text()).toBe('All assets');
    wrapper.unmount();
    expect(mountSelect('Paint shop dryer').find('button').text()).toBe('Paint shop dryer');
  });

  it('opens a menu with "All assets" and the assets in the given order', async () => {
    mountSelect(null);
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false);

    await wrapper.find('button').trigger('click');

    expect(optionTexts()).toEqual(['All assets', 'Induction furnace 1', 'Paint shop dryer']);
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('true');
  });

  it('emits the clicked asset and closes', async () => {
    mountSelect(null);
    await wrapper.find('button').trigger('click');

    await wrapper.findAll('[role="option"]')[2]!.trigger('click');

    expect(wrapper.emitted('select')).toEqual([['Paint shop dryer']]);
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false);
  });

  it('emits null for "All assets"', async () => {
    mountSelect('Paint shop dryer');
    await wrapper.find('button').trigger('click');

    await wrapper.findAll('[role="option"]')[0]!.trigger('click');

    expect(wrapper.emitted('select')).toEqual([[null]]);
  });

  it('opens on the selected option, moves with the arrow keys and selects with Enter', async () => {
    mountSelect('Induction furnace 1');
    const button = wrapper.find('button');

    await button.trigger('keydown', { key: 'ArrowDown' });
    expect(button.attributes('aria-activedescendant')).toBe(
      wrapper.findAll('[role="option"]')[1]!.attributes('id'),
    );

    await button.trigger('keydown', { key: 'ArrowDown' });
    await button.trigger('keydown', { key: 'ArrowDown' });
    await button.trigger('keydown', { key: 'ArrowUp' });
    await button.trigger('keydown', { key: 'ArrowDown' });
    await button.trigger('keydown', { key: 'Enter' });

    expect(wrapper.emitted('select')).toEqual([['Paint shop dryer']]);
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false);
  });

  it('closes on Escape and on a pointer press outside without selecting', async () => {
    mountSelect(null);
    const button = wrapper.find('button');

    await button.trigger('click');
    await button.trigger('keydown', { key: 'Escape' });
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false);

    await button.trigger('click');
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false);
    expect(wrapper.emitted('select')).toBeUndefined();
  });
});
