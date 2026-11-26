<script setup lang="ts">
export type BadgeTone = 'good' | 'neutral' | 'bad';

interface Props {
  tone: BadgeTone;
}

const props = defineProps<Props>();

function toneClass(): string {
  if (props.tone === 'good') {
    return 'bg-good/25 text-good';
  }
  if (props.tone === 'neutral') {
    return 'bg-neutral/25 text-neutral';
  }
  return 'bg-bad/25 text-bad';
}
</script>

<template>
  <span class="inline-block rounded-md px-2 py-0.5 text-xs font-semibold" :class="toneClass()">
    <slot />
  </span>
</template>
