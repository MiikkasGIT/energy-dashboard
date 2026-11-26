<script setup lang="ts">
import {
  BatteryCharging,
  Droplet,
  Factory,
  Fan,
  Flame,
  Gauge,
  Heater,
  Snowflake,
} from '@lucide/vue';
import type { Component } from 'vue';
import type { PriceLevel } from './readings.types';

interface Props {
  assetType: string;
  /** Adds a small dot in the colour of the price level. */
  priceLevel?: PriceLevel;
}

const props = withDefaults(defineProps<Props>(), { priceLevel: undefined });

function iconComponent(): Component {
  if (props.assetType === 'cooling') {
    return Snowflake;
  }
  if (props.assetType === 'furnace') {
    return Flame;
  }
  if (props.assetType === 'process_heat') {
    return Heater;
  }
  if (props.assetType === 'production') {
    return Factory;
  }
  if (props.assetType === 'hvac') {
    return Fan;
  }
  if (props.assetType === 'compressor') {
    return Gauge;
  }
  if (props.assetType === 'utility') {
    return Droplet;
  }
  return BatteryCharging;
}

function dotClass(): string {
  if (props.priceLevel === 'LOW') {
    return 'bg-good';
  }
  if (props.priceLevel === 'MEDIUM') {
    return 'bg-neutral';
  }
  return 'bg-bad';
}
</script>

<template>
  <span
    class="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-white/60"
  >
    <component :is="iconComponent()" :size="16" :stroke-width="2" aria-hidden="true" />
    <span
      v-if="priceLevel !== undefined"
      class="absolute -end-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-module"
      :class="dotClass()"
    />
  </span>
</template>
