<template>
  <div 
    class="bg-white rounded-3xl border border-gray-200/80 transition-premium"
    :class="[
      padding ? 'p-5 sm:p-7' : '',
      overflowVisible ? '' : 'overflow-hidden hover:border-brand-blue/20'
    ]"
  >
    <div v-if="$slots.header || title" class="mb-6 flex items-center justify-between">
      <slot name="header">
        <h3 v-if="title" class="text-lg font-bold text-gray-900">{{ title }}</h3>
      </slot>
    </div>
    
    <slot />

    <div v-if="$slots.footer" class="mt-8 pt-6 border-t border-gray-200">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title?: string
  padding?: boolean
  overflowVisible?: boolean
}>()
</script>
