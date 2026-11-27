<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  /** The number as it is shown, like "382.0" or "2,418". */
  formattedValue: string;
  /** Everything from the first separator on is shown in the secondary text colour. */
  separator: '.' | ',';
  /** Shown after the number in the secondary text colour, like "MWh". */
  unit?: string;
}

const { formattedValue, separator, unit = '' } = defineProps<Props>();

const separatorIndex = computed((): number => {
  return formattedValue.indexOf(separator);
});

const primaryPart = computed((): string => {
  if (separatorIndex.value === -1) {
    return formattedValue;
  }
  return formattedValue.slice(0, separatorIndex.value);
});

const secondaryPart = computed((): string => {
  let secondary = '';
  if (separatorIndex.value !== -1) {
    secondary = formattedValue.slice(separatorIndex.value);
  }
  if (unit === '') {
    return secondary;
  }
  return `${secondary} ${unit}`;
});
</script>

<template>
  {{ primaryPart }}<span class="text-white/60">{{ secondaryPart }}</span>
</template>
