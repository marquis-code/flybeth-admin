<template>
  <div class="space-y-5 pb-12">
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div class="space-y-1">
        <h1 class="text-2xl font-bold text-gray-900">Booking emails</h1>
        <p class="text-gray-600 font-medium text-sm">
          Every email Flybeth sent about a booking — confirmations, ticket notices, payment alerts and cancellations.
        </p>
      </div>
      <UiBaseButton variant="outline" @click="load" :loading="loading">Refresh</UiBaseButton>
    </div>

    <UiBaseCard padding>
      <div class="flex flex-col md:flex-row gap-3 md:items-end">
        <div class="flex-1">
          <label class="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Search</label>
          <input
            v-model="search"
            class="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
            placeholder="PNR, recipient email or subject"
            @keyup.enter="applySearch"
          />
        </div>
        <div>
          <label class="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Delivery status</label>
          <select v-model="status" class="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium bg-white" @change="applySearch">
            <option value="">All</option>
            <option value="sent">Sent</option>
            <option value="queued">Queued</option>
            <option value="failed">Failed</option>
          </select>
        </div>
        <UiBaseButton variant="primary" @click="applySearch">Search</UiBaseButton>
      </div>
    </UiBaseCard>

    <UiBaseCard padding overflow-visible class="!p-0">
      <div v-if="loading" class="p-8 text-center text-sm text-gray-500 font-medium">Loading booking emails…</div>
      <div v-else-if="!logs.length" class="p-8 text-center">
        <p class="text-sm font-bold text-gray-800">No booking emails found</p>
        <p class="text-xs text-gray-500 mt-1">Emails will appear here as soon as a booking confirmation, alert or cancellation is sent.</p>
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left">
          <thead class="bg-gray-50 border-b border-gray-100">
            <tr class="text-[10px] uppercase tracking-wider text-gray-500">
              <th class="px-4 py-3 font-bold">Sent</th>
              <th class="px-4 py-3 font-bold">To</th>
              <th class="px-4 py-3 font-bold">Subject</th>
              <th class="px-4 py-3 font-bold">PNR</th>
              <th class="px-4 py-3 font-bold">Type</th>
              <th class="px-4 py-3 font-bold">Status</th>
              <th class="px-4 py-3 font-bold text-right">Preview</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="log in logs" :key="log._id" class="hover:bg-gray-50/60">
              <td class="px-4 py-3 text-xs font-medium text-gray-600 whitespace-nowrap">{{ formatDate(log.createdAt) }}</td>
              <td class="px-4 py-3 text-xs font-bold text-gray-800 break-all">{{ log.to }}</td>
              <td class="px-4 py-3 text-xs font-medium text-gray-700 max-w-[280px] truncate">{{ log.subject }}</td>
              <td class="px-4 py-3 text-xs font-mono font-bold text-[#0D1DAD]">{{ log.pnr || '—' }}</td>
              <td class="px-4 py-3 text-xs text-gray-500 capitalize whitespace-nowrap">{{ kindLabel(log.kind) }}</td>
              <td class="px-4 py-3">
                <span class="inline-flex px-2 py-1 rounded-lg text-[10px] font-bold border capitalize" :class="statusClass(log.status)">
                  {{ log.status || 'sent' }}
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <UiBaseButton variant="outline" size="sm" :loading="previewLoadingId === log._id" @click="openPreview(log._id)">View</UiBaseButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="meta && meta.total > meta.limit" class="flex items-center justify-between px-4 py-3 border-t border-gray-100">
        <p class="text-xs text-gray-500">Showing {{ logs.length }} of {{ meta.total }} emails</p>
        <div class="flex gap-2">
          <UiBaseButton variant="outline" size="sm" :disabled="page <= 1" @click="goPage(page - 1)">Previous</UiBaseButton>
          <UiBaseButton variant="outline" size="sm" :disabled="page >= (meta.pages || 1)" @click="goPage(page + 1)">Next</UiBaseButton>
        </div>
      </div>
    </UiBaseCard>

    <!-- Email preview -->
    <div v-if="preview" class="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" @click.self="preview = null">
      <div class="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div class="flex items-start justify-between gap-4 p-5 border-b border-gray-100">
          <div class="min-w-0">
            <p class="text-base font-black text-gray-900 truncate">{{ preview.subject }}</p>
            <p class="text-xs text-gray-500 mt-1">
              To <span class="font-bold text-gray-700">{{ preview.to }}</span>
              · {{ formatDate(preview.createdAt) }}
              <span v-if="preview.pnr"> · PNR <span class="font-mono font-bold text-[#0D1DAD]">{{ preview.pnr }}</span></span>
            </p>
            <p v-if="preview.error" class="text-xs text-red-600 mt-1">Delivery error: {{ preview.error }}</p>
          </div>
          <UiBaseButton variant="ghost" size="sm" @click="preview = null">Close</UiBaseButton>
        </div>
        <div class="flex-1 overflow-auto bg-gray-50 p-4">
          <iframe :srcdoc="previewHtml" class="w-full h-[65vh] bg-white rounded-xl border border-gray-200" sandbox=""></iframe>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { adminApiFactory } from '@/api_factory/modules/admin'
import { useCustomToast } from '@/composables/core/useCustomToast'

definePageMeta({ layout: 'admin' })

const route = useRoute()
const { showToast } = useCustomToast()

const logs = ref<any[]>([])
const meta = ref<any>(null)
const loading = ref(false)
const search = ref(String(route.query.search || ''))
const status = ref('')
const page = ref(1)
const preview = ref<any>(null)
const previewLoadingId = ref('')

const previewHtml = computed(
  () => preview.value?.html || '<p style="font-family:sans-serif;padding:20px">No HTML content stored for this email.</p>',
)

const formatDate = (value?: string) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

const kindLabel = (kind?: string) => {
  const map: Record<string, string> = {
    'booking-confirmation': 'Confirmation',
    'booking-created-alert': 'New booking alert',
    'booking-ticketed-alert': 'Ticket issued',
    'booking-fulfillment-failure-alert': 'Ticketing failure',
    'booking-payment-received': 'Payment received',
    'booking-cancellation': 'Cancellation',
    'booking-cancelled-alert': 'Cancelled alert',
  }
  return map[kind || ''] || 'Booking'
}

const statusClass = (value?: string) => {
  if (value === 'failed') return 'bg-red-50 text-red-700 border-red-200'
  if (value === 'queued') return 'bg-amber-50 text-amber-700 border-amber-200'
  return 'bg-emerald-50 text-emerald-700 border-emerald-200'
}

const load = async () => {
  loading.value = true
  try {
    const res = await adminApiFactory.getEmailLogs({
      page: page.value,
      limit: 25,
      category: 'booking',
      search: search.value || undefined,
      status: status.value || undefined,
    })
    const body = res.data
    logs.value = body?.data || []
    meta.value = body?.meta || null
  } catch (error: any) {
    showToast({
      title: 'Could not load booking emails',
      message: error?.response?.data?.message || error.message,
      toastType: 'error',
    })
  } finally {
    loading.value = false
  }
}

const applySearch = () => {
  page.value = 1
  load()
}

const goPage = (next: number) => {
  page.value = next
  load()
}

const openPreview = async (id: string) => {
  previewLoadingId.value = id
  try {
    const res = await adminApiFactory.getEmailLog(id)
    preview.value = res.data?.data || null
    if (!preview.value) {
      showToast({ title: 'Email not found', message: 'Could not load this email.', toastType: 'error' })
    }
  } catch (error: any) {
    showToast({
      title: 'Could not open email',
      message: error?.response?.data?.message || error.message,
      toastType: 'error',
    })
  } finally {
    previewLoadingId.value = ''
  }
}

watch(() => route.query.search, (value) => {
  const next = String(value || '')
  if (next !== search.value) {
    search.value = next
    page.value = 1
    load()
  }
})

onMounted(load)
</script>
