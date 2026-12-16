<template>
  <div class="inline-flex">
    <button
      ref="triggerRef"
      type="button"
      class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
      aria-label="Open actions"
      aria-haspopup="menu"
      :aria-expanded="open"
      @click.stop="toggle"
    >
      <EllipsisVerticalIcon class="h-5 w-5" />
    </button>

    <Teleport to="body">
      <Transition
        enter-active-class="transition ease-out duration-100"
        enter-from-class="opacity-0 scale-95"
        enter-to-class="opacity-100 scale-100"
        leave-active-class="transition ease-in duration-75"
        leave-from-class="opacity-100 scale-100"
        leave-to-class="opacity-0 scale-95"
      >
        <div
          v-if="open"
          class="fixed z-[9999] origin-top-right overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-xl shadow-slate-900/15"
          :style="menuStyle"
          role="menu"
          @click.stop
        >
          <button
            v-for="item in items"
            :key="item.label"
            type="button"
            role="menuitem"
            class="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40"
            :class="item.danger ? 'text-red-600 hover:bg-red-50' : 'text-gray-700 hover:bg-gray-50'"
            :disabled="item.disabled"
            @click="run(item)"
          >
            <component v-if="item.icon" :is="item.icon" class="h-4 w-4 shrink-0 opacity-80" />
            {{ item.label }}
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { EllipsisVerticalIcon } from '@heroicons/vue/24/outline'

interface ActionMenuItem {
  label: string
  onClick: () => void | Promise<void>
  danger?: boolean
  disabled?: boolean
  icon?: any
}

const props = withDefaults(defineProps<{ items: ActionMenuItem[]; width?: number }>(), {
  width: 192,
})

const open = ref(false)
const triggerRef = ref<HTMLElement | null>(null)
const menuStyle = ref<Record<string, string>>({})

const position = () => {
  const rect = triggerRef.value?.getBoundingClientRect()
  if (!rect) return
  const menuHeight = Math.max(44, props.items.length * 36 + 10)
  const spaceBelow = window.innerHeight - rect.bottom
  const top = spaceBelow < menuHeight && rect.top > menuHeight
    ? Math.max(8, rect.top - menuHeight - 6)
    : rect.bottom + 6
  menuStyle.value = {
    top: `${top}px`,
    right: `${Math.max(8, window.innerWidth - rect.right)}px`,
    width: `${props.width}px`,
  }
}

const toggle = async () => {
  open.value = !open.value
  if (open.value) {
    position()
    await nextTick()
    position()
  }
}

const close = () => { open.value = false }

const run = async (item: ActionMenuItem) => {
  if (item.disabled) return
  close()
  await item.onClick()
}

const onDocumentClick = () => close()
const onKeydown = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
const onViewportChange = () => { if (open.value) position() }

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onViewportChange)
  window.addEventListener('scroll', onViewportChange, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onViewportChange)
  window.removeEventListener('scroll', onViewportChange, true)
})
</script>
