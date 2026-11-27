<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue';
import SystemIcon from '../components/SystemIcon.vue';
import type { AssetFilter } from './readings.types';

interface AssetOption {
  label: string;
  /** null stands for all assets. */
  value: AssetFilter;
}

interface Props {
  /** The names of all assets, in the order of "Consumption by asset". */
  assetNames: string[];
  selectedAsset: AssetFilter;
}

interface Emits {
  select: [asset: AssetFilter];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const ALL_ASSETS_LABEL = 'All assets';

const root = ref<HTMLElement | null>(null);
const isOpen = ref(false);
/** The option the arrow keys or the pointer are on while the menu is open. */
const activeIndex = ref(0);
/** The button names the active option to screen readers by its id. */
const menuId = useId();

const options = computed((): AssetOption[] => {
  const assetOptions: AssetOption[] = [{ label: ALL_ASSETS_LABEL, value: null }];
  for (const assetName of props.assetNames) {
    assetOptions.push({ label: assetName, value: assetName });
  }
  return assetOptions;
});

const buttonLabel = computed((): string => {
  if (props.selectedAsset === null) {
    return ALL_ASSETS_LABEL;
  }
  return props.selectedAsset;
});

const buttonClass = computed((): string => {
  if (props.selectedAsset === null) {
    return 'text-white/60 hover:text-white';
  }
  return 'text-white';
});

function optionId(index: number): string {
  return `${menuId}-${index}`;
}

/** Only an open menu has an active option. */
const activeOptionId = computed((): string | undefined => {
  if (!isOpen.value) {
    return undefined;
  }
  return optionId(activeIndex.value);
});

function optionClass(option: AssetOption, index: number): string[] {
  const classes: string[] = [];
  if (option.value === props.selectedAsset) {
    classes.push('text-white');
  } else {
    classes.push('text-white/60');
  }
  if (index === activeIndex.value) {
    classes.push('bg-white/8');
  }
  return classes;
}

/** The menu opens with the selected option active. */
function openMenu(): void {
  for (let index = 0; index < options.value.length; index++) {
    if (options.value[index]!.value === props.selectedAsset) {
      activeIndex.value = index;
    }
  }
  isOpen.value = true;
}

function closeMenu(): void {
  isOpen.value = false;
}

function toggleMenu(): void {
  if (isOpen.value) {
    closeMenu();
  } else {
    openMenu();
  }
}

function selectOption(option: AssetOption): void {
  closeMenu();
  emit('select', option.value);
}

function activateOption(index: number): void {
  activeIndex.value = index;
}

function moveDown(): void {
  if (!isOpen.value) {
    openMenu();
    return;
  }
  if (activeIndex.value < options.value.length - 1) {
    activeIndex.value = activeIndex.value + 1;
  }
}

function moveUp(): void {
  if (!isOpen.value) {
    openMenu();
    return;
  }
  if (activeIndex.value > 0) {
    activeIndex.value = activeIndex.value - 1;
  }
}

/** Enter selects the active option. While the menu is closed it opens it like a click. */
function selectActiveOption(event: KeyboardEvent): void {
  if (!isOpen.value) {
    return;
  }
  event.preventDefault();
  selectOption(options.value[activeIndex.value]!);
}

function closeOnOutsidePointer(event: PointerEvent): void {
  if (!root.value!.contains(event.target as Node)) {
    closeMenu();
  }
}

onMounted((): void => {
  document.addEventListener('pointerdown', closeOnOutsidePointer);
});

onBeforeUnmount((): void => {
  document.removeEventListener('pointerdown', closeOnOutsidePointer);
});
</script>

<template>
  <div ref="root" class="relative">
    <button
      type="button"
      role="combobox"
      aria-label="Asset"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      :aria-controls="menuId"
      :aria-activedescendant="activeOptionId"
      class="flex h-[34px] cursor-pointer items-center gap-1 rounded-xl bg-white/5 ps-3.5 pe-2.5 text-sm font-semibold transition-[color,background-color,scale] duration-150 ease-out motion-reduce:transition-none focus-visible:outline-2 motion-safe:active:scale-[0.97] focus-visible:outline-offset-2 focus-visible:outline-brand"
      :class="buttonClass"
      @click="toggleMenu"
      @keydown.down.prevent="moveDown"
      @keydown.up.prevent="moveUp"
      @keydown.enter="selectActiveOption"
      @keydown.esc="closeMenu"
    >
      {{ buttonLabel }}
      <SystemIcon name="chevronDown" :size="16" aria-hidden="true" class="shrink-0 text-white/60" />
    </button>
    <ul
      v-if="isOpen"
      :id="menuId"
      role="listbox"
      aria-label="Asset"
      class="absolute top-full left-0 z-20 mt-1 min-w-full origin-top-left rounded-xl border border-white/10 bg-module p-1 whitespace-nowrap shadow-lg shadow-black/40 transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none starting:scale-95 starting:opacity-0"
    >
      <li
        v-for="(option, index) in options"
        :id="optionId(index)"
        :key="option.label"
        role="option"
        :aria-selected="option.value === selectedAsset"
        class="cursor-pointer rounded-lg px-2.5 py-1.5 text-sm"
        :class="optionClass(option, index)"
        @pointerenter="activateOption(index)"
        @click="selectOption(option)"
      >
        {{ option.label }}
      </li>
    </ul>
  </div>
</template>
