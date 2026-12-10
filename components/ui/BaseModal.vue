<template>
  <Teleport to="body" :disabled="!isMounted">
    <Transition
      enter-active-class="transition ease-out duration-300"
      enter-from-class="opacity-0 translate-y-full sm:translate-y-0 sm:scale-95"
      enter-to-class="opacity-100 translate-y-0 sm:scale-100"
      leave-active-class="transition ease-in duration-200"
      leave-from-class="opacity-100 translate-y-0 sm:scale-100"
      leave-to-class="opacity-0 translate-y-full sm:translate-y-0 sm:scale-95"
    >
      <div
        v-if="show && isMounted"
        class="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:overflow-y-auto sm:p-4"
        @click.self="close"
      >
        <!-- Mobile: full-screen sheet from the bottom. Desktop: centred dialog. -->
        <div
          class="modal-panel relative flex h-[100dvh] w-full flex-col bg-white shadow-none sm:h-auto sm:max-h-[92vh] sm:rounded-[2rem] sm:border sm:border-white/20 sm:shadow-2xl sm:shadow-slate-900/20"
          :class="maxWidth"
          @click.stop
        >
          <!-- Header -->
          <div class="modal-head flex shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-4 py-3.5 sm:px-6 sm:py-4">
            <h3 class="min-w-0 truncate text-[17px] font-bold text-gray-900 sm:text-lg">{{ title }}</h3>
            <button
              @click="close"
              class="-mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-gray-500 transition-premium hover:bg-gray-100 hover:text-gray-900"
              aria-label="Close"
            >
              <XMarkIcon class="h-6 w-6" />
            </button>
          </div>

          <!-- Content -->
          <div class="modal-body flex-1 overflow-y-auto overscroll-contain" :class="contentClass || 'px-4 py-4 sm:px-6'">
            <slot />
          </div>

          <!-- Footer -->
          <div
            v-if="$slots.footer"
            class="modal-foot flex shrink-0 justify-end gap-3 border-t border-gray-100 bg-gray-50/60 px-4 py-3.5 sm:rounded-b-[2rem] sm:px-6 sm:py-4"
          >
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { XMarkIcon } from '@heroicons/vue/24/outline'

interface Props {
  show: boolean
  title: string
  maxWidth?: string
  contentClass?: string
}

withDefaults(defineProps<Props>(), {
  maxWidth: 'max-w-lg'
})

const isMounted = ref(false)
onMounted(() => {
  isMounted.value = true
})

const emit = defineEmits(['close'])
const close = () => emit('close')
</script>

<style scoped>
/* Mobile sheets are always full-bleed regardless of the desktop max-width class. */
@media (max-width: 639px) {
  .modal-panel { max-width: 100% !important; }
  .modal-head { padding-top: max(1rem, env(safe-area-inset-top)); }
  .modal-foot { padding-bottom: max(1rem, env(safe-area-inset-bottom)); }
}
/* Long forms inside a sheet scroll, not the page behind it. */
.modal-body { -webkit-overflow-scrolling: touch; }
</style>
