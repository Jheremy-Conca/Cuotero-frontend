<script setup>
import { ComboboxRoot } from 'reka-ui';

// Raíz del combobox (reka-ui). Props y v-model pasan tal cual (modelValue, open, ignoreFilter, by...).
</script>

<template>
  <ComboboxRoot data-slot="combobox" class="relative">
    <template #default="slotProps"><slot v-bind="slotProps" /></template>
  </ComboboxRoot>
</template>
