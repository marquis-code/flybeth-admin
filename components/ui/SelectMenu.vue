<template>
  <div ref="root" class="relative w-full" :class="{ 'opacity-60 pointer-events-none': disabled }">
    <button
      v-if="label"
      type="button"
      class="mb-1 block text-left text-xs font-bold text-gray-700"
    >{{ label }}</button>

    <button
      type="button"
      class="flex w-full items-center justify-between gap-2 rounded-xl border bg-gray-50/50 px-3 py-2.5 text-left text-sm transition"
      :class="open ? 'border-brand-blue ring-2 ring-brand-blue/10' : 'border-gray-200 hover:border-brand-blue/40'"
      :disabled="disabled"
      @click="toggle"
    > 
      <span class="truncate" :class="hasValue ? 'text-gray-800' : 'text-gray-400'">{{ selectedLabel || placeholder }}</span>
      <svg class="h-4 w-4 shrink-0 text-gray-400 transition-transform" :class="{ 'rotate-180': open }" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.39a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clip-rule="evenodd" />
      </svg>
    </button>

    <Transition
      enter-active-class="transition ease-out duration-150"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition ease-in duration-100"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="open" class="absolute z-[300] mt-1.5 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl shadow-slate-900/10">
        <div class="max-h-64 overflow-y-auto py-1">
          <button
            v-for="option in options"
            :key="String(option.value)"
            type="button"
            class="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm transition hover:bg-brand-blue/5"
            :class="option.value === modelValue ? 'bg-brand-blue/5 font-bold text-brand-blue' : 'text-gray-700'"
            @click="select(option)"
          >
            <span>{{ option.label }}</span>
            <span v-if="option.value === modelValue" class="text-brand-blue">✓</span>
          </button>
          <p v-if="!options.length" class="px-3 py-3 text-center text-xs text-gray-400">No options</p>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

const props = defineProps<{
  modelValue: any
  options: Array<{ label: string; value: any }>
  placeholder?: string
  label?: string
  disabled?: boolean
}>()

const emit = defineEmits<{ 'update:modelValue': [any] }>()

const root = ref<HTMLElement | null>(null)
const open = ref(false)

const selectedLabel = computed(() => props.options.find((o) => o.value === props.modelValue)?.label)
const hasValue = computed(() => selectedLabel.value !== undefined)

const toggle = () => { if (!props.disabled) open.value = !open.value }
const select = (option: { label: string; value: any }) => {
  emit('update:modelValue', option.value)
  open.value = false
}

const onDocClick = (event: MouseEvent) => {
  if (root.value && !root.value.contains(event.target as Node)) open.value = false
}
const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') open.value = false }

onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKey)
})
onUnmounted(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKey)
})
</script>
