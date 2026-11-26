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

interface Props {
  assetType: string;
}

const props = defineProps<Props>();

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
</script>

<template>
  <span
    class="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-white/60"
  >
    <component :is="iconComponent()" :size="16" :stroke-width="2" aria-hidden="true" />
  </span>
</template>
