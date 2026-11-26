<script setup lang="ts">
interface Props {
  title?: string;
  /** A secondary line below the title. */
  subtitle?: string;
  /** Content that brings its own padding, like a table, reaches the card border. */
  isFlush?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  title: undefined,
  subtitle: undefined,
  isFlush: false,
});

function bodyClass(): string {
  if (props.isFlush) {
    return '';
  }
  if (props.title === undefined) {
    return 'p-4 sm:p-6';
  }
  return 'px-4 pb-4 sm:px-6 sm:pb-6';
}
</script>

<template>
  <section class="overflow-hidden rounded-[20px] bg-module sm:rounded-3xl">
    <header
      v-if="title !== undefined"
      class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-4 pb-4 sm:px-6 sm:pt-6"
    >
      <div>
        <h2 class="text-[17px] font-semibold tracking-[-0.01em]">{{ title }}</h2>
        <p v-if="subtitle !== undefined" class="text-[13px] text-white/60">{{ subtitle }}</p>
      </div>
      <slot name="aside" />
    </header>
    <div :class="bodyClass()">
      <slot />
    </div>
    <footer v-if="$slots.footer" class="border-t border-white/5 px-4 py-4 sm:px-6">
      <slot name="footer" />
    </footer>
  </section>
</template>
