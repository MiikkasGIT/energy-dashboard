<script setup lang="ts" generic="Value extends string">
export interface SegmentedOption<OptionValue extends string> {
  value: OptionValue;
  label: string;
}

interface Props {
  /** Read out by screen readers as the name of the group. */
  label: string;
  options: SegmentedOption<Value>[];
  selected: Value;
}

interface Emits {
  select: [value: Value];
}

defineProps<Props>();
defineEmits<Emits>();
</script>

<template>
  <div role="group" :aria-label="label" class="flex gap-1">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :aria-pressed="selected === option.value"
      class="h-[34px] cursor-pointer rounded-xl bg-white/5 px-3.5 text-sm font-semibold text-white/60 transition-[color,background-color,scale] duration-150 ease-out motion-reduce:transition-none hover:text-white motion-safe:active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-pressed:bg-white/80 aria-pressed:text-black"
      @click="$emit('select', option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
