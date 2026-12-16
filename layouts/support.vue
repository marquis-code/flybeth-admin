<template>
  <div class="flex h-screen w-screen flex-col overflow-hidden bg-white">
    <!-- Minimal full-screen workspace header (no admin sidebar) -->
    <header class="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-gray-200 bg-white px-4">
      <div class="flex items-center gap-3">
        <NuxtLink
          to="/dashboard"
          class="flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-bold text-gray-600 transition hover:border-brand-blue/40 hover:text-brand-blue"
        >
          <ArrowLeftIcon class="h-3.5 w-3.5" />
          <span>Dashboard</span>
        </NuxtLink>
        <img src="/logo.png" class="h-6 w-auto" alt="Flybeth" />
        <span class="hidden text-[11px] font-bold uppercase tracking-[0.14em] text-gray-400 sm:inline">Support Desk</span>
      </div>
      <span class="text-[11px] font-semibold text-gray-400">Full-screen workspace</span>
    </header>

    <main class="min-h-0 flex-1 overflow-hidden">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeftIcon } from '@heroicons/vue/24/outline'
</script>
