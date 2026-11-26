<script setup lang="ts">
export type SystemIconName = 'thunder' | 'coins' | 'clock' | 'receipt' | 'chevronDown';

interface Props {
  name: SystemIconName;
  /** Width and height in pixels. */
  size: number;
}

defineProps<Props>();

/** The inner SVG of each icon, copied from the SystemOS icon library. Painted with currentColor. */
const ICON_BODIES: Record<SystemIconName, string> = {
  thunder:
    '<g clip-path="url(#clip0_6128_553)"><path d="M16.4173 2.64492C17.0668 0.634213 14.4871 -0.985067 13.0168 0.709689L3.49247 11.6886C2.38371 12.9666 3.26001 15.009 4.99594 15.009H9.63186L7.5819 21.3551C6.93237 23.3658 9.51215 24.9851 10.9824 23.2903L20.5067 12.3114C21.6155 11.0334 20.7392 8.991 19.0032 8.991H14.3673L16.4173 2.64492Z" fill="currentColor"/></g><defs><clipPath id="clip0_6128_553"><rect width="24" height="24" fill="white"/></clipPath></defs>',
  coins:
    '<path d="M13.959 5.05956C9.47883 5.57556 6 9.38152 6 14C6 14.8599 6.1206 15.6917 6.34582 16.4793C3.79594 15.4336 2 12.9266 2 10C2 6.13401 5.13401 3 9 3C10.9377 3 12.6916 3.78734 13.959 5.05956Z" fill="currentColor"/><path d="M22 14C22 17.866 18.866 21 15 21C11.134 21 8 17.866 8 14C8 10.134 11.134 7 15 7C18.866 7 22 10.134 22 14Z" fill="currentColor"/>',
  clock:
    '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22ZM13 8C13 7.44772 12.5523 7 12 7C11.4477 7 11 7.44772 11 8V12C11 12.2652 11.1054 12.5196 11.2929 12.7071L13.7929 15.2071C14.1834 15.5976 14.8166 15.5976 15.2071 15.2071C15.5976 14.8166 15.5976 14.1834 15.2071 13.7929L13 11.5858V8Z" fill="currentColor"/>',
  receipt:
    '<path fill-rule="evenodd" clip-rule="evenodd" d="M4 6C4 3.79086 5.79086 2 8 2H16C18.2091 2 20 3.79086 20 6V21C20 21.3905 19.7727 21.7453 19.4179 21.9085C19.0631 22.0717 18.6457 22.0134 18.3492 21.7593L16.6667 20.3171L14.9841 21.7593C14.6096 22.0802 14.057 22.0802 13.6825 21.7593L12 20.3171L10.3175 21.7593C9.94297 22.0802 9.39036 22.0802 9.01588 21.7593L7.33333 20.3171L5.65079 21.7593C5.35428 22.0134 4.93694 22.0717 4.58214 21.9085C4.22734 21.7453 4 21.3905 4 21V6ZM8 8C8 7.44772 8.44772 7 9 7H15C15.5523 7 16 7.44772 16 8C16 8.55228 15.5523 9 15 9H9C8.44772 9 8 8.55228 8 8ZM8 12C8 11.4477 8.44772 11 9 11H11C11.5523 11 12 11.4477 12 12C12 12.5523 11.5523 13 11 13H9C8.44772 13 8 12.5523 8 12Z" fill="currentColor"/>',
  chevronDown:
    '<path d="M6 9.5L12 15.5L18 9.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
};
</script>

<template>
  <!-- eslint-disable vue/no-v-html -- the bodies are fixed strings from this file -->
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    v-html="ICON_BODIES[name]"
  />
</template>
