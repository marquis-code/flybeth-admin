<template>
  <div ref="root" class="relative w-full">
    <label v-if="label" class="mb-1 block text-xs font-bold text-gray-700">{{ label }}</label>
    <div class="relative">
      <input
        :value="modelValue"
        type="text"
        :placeholder="placeholder"
        autocomplete="off"
        class="w-full rounded-xl border bg-gray-50/50 px-3 py-2.5 pr-9 text-sm text-gray-800 transition placeholder:text-gray-400 focus:outline-none"
        :class="open ? 'border-brand-blue ring-2 ring-brand-blue/10' : 'border-gray-200 hover:border-brand-blue/40'"
        @focus="onFocus"
        @input="onInput"
        @keydown.enter.prevent="open = false"
        @keydown.escape="open = false"
      />
      <button
        type="button"
        class="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 transition hover:text-brand-blue"
        tabindex="-1"
        @click="toggle"
      >
        <svg class="h-4 w-4 transition-transform" :class="{ 'rotate-180': open }" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.39a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clip-rule="evenodd" />
        </svg>
      </button>
    </div>

    <Transition
      enter-active-class="transition ease-out duration-100"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition ease-in duration-75"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="open" class="absolute z-[320] mt-1.5 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl shadow-slate-900/10">
        <div class="max-h-56 overflow-y-auto py-1">
          <button
            v-for="option in filtered"
            :key="option"
            type="button"
            class="flex w-full items-center justify-between px-3 py-2 text-left text-sm transition hover:bg-brand-blue/5"
            :class="option === modelValue ? 'font-bold text-brand-blue' : 'text-gray-700'"
            @mousedown.prevent="choose(option)"
          >
            <span>{{ option }}</span>
            <span v-if="option === modelValue">✓</span>
          </button>
          <p v-if="!filtered.length" class="px-3 py-3 text-center text-xs text-gray-400">
            {{ allowCustom ? 'Press Enter to use this value' : 'No matches' }}
          </p>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

const props = defineProps<{
  modelValue: string
  options: string[]
  label?: string
  placeholder?: string
  allowCustom?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [string] }>()

const root = ref<HTMLElement | null>(null)
const open = ref(false)

const filtered = computed(() => {
  const q = String(props.modelValue || '').trim().toLowerCase()
  if (!q) return props.options
  return props.options.filter((o) => o.toLowerCase().includes(q))
})

const onInput = (event: Event) => {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
  open.value = true
}

const onFocus = () => { open.value = true }
const choose = (option: string) => {
  emit('update:modelValue', option)
  open.value = false
}
const toggle = () => { open.value = !open.value }

const onDocClick = (event: MouseEvent) => {
  if (root.value && !root.value.contains(event.target as Node)) open.value = false
}
onMounted(() => document.addEventListener('click', onDocClick))
onUnmounted(() => document.removeEventListener('click', onDocClick))
</script>
