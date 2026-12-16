<template>
  <div class="space-y-5 pb-10">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 class="text-xl font-bold text-gray-900 sm:text-2xl">Deal bookings</h1>
        <p class="mt-1 text-sm text-gray-600">Every booking made on Flybeth deals, with payment status and revenue.</p>
      </div>
      <button class="rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-bold text-gray-600 hover:border-brand-blue/40" @click="fetchAll">Refresh</button>
    </div>

    <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <div v-for="stat in statCards" :key="stat.label" class="rounded-xl border border-gray-200 bg-white p-3">
        <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">{{ stat.label }}</p>
        <p class="mt-1 text-lg font-black text-gray-900">{{ stat.value }}</p>
      </div>
    </div>

    <div class="flex flex-col gap-2 sm:flex-row">
      <input v-model="filters.search" placeholder="Search reference, deal or email…" class="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm sm:max-w-xs" @input="debounced" />
      <UiSelectMenu
        class="sm:w-44"
        :model-value="filters.status"
        :options="statusFilterOptions"
        @update:model-value="(v) => { filters.status = v; fetchAll() }"
      />
    </div>

    <div class="rounded-2xl border border-gray-200 bg-white">
      <div v-if="loading" class="py-14 text-center text-sm font-bold text-gray-400">Loading bookings…</div>
      <div v-else-if="!items.length" class="py-14 text-center text-sm text-gray-500">No deal bookings yet.</div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-gray-50 text-[11px] uppercase tracking-wider text-gray-500">
            <tr><th class="px-4 py-3">Reference</th><th class="px-4 py-3">Deal</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Amount</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Actions</th></tr>
          </thead>
          <tbody>
            <tr v-for="b in items" :key="b._id" class="border-t border-gray-100">
              <td class="px-4 py-3 font-mono text-xs">{{ b.reference }}</td>
              <td class="px-4 py-3">
                <p class="font-semibold text-gray-900">{{ b.dealName }}</p>
                <p class="text-xs text-gray-400">{{ b.tier }} · {{ b.adults || b.travellers }} adult(s)<span v-if="b.children?.length"> · {{ b.children.length }} child(ren)</span></p>
                <p v-if="b.breakdown?.length" class="mt-0.5 text-[10px] text-gray-400" :title="b.breakdown.map(l => l.label + ': ' + l.amount).join(' | ')">
                  {{ b.breakdown.map(l => l.label).join(' + ') }}
                </p>
              </td>
              <td class="px-4 py-3"><p class="text-gray-800">{{ b.customer?.name }}</p><p class="text-xs text-gray-400">{{ b.customer?.email }}</p></td>
              <td class="px-4 py-3 font-bold text-gray-900">{{ money(b.amount, b.currency) }}</td>
              <td class="px-4 py-3"><span class="rounded-full px-2 py-1 text-[10px] font-bold" :class="statusClass(b.status)">{{ b.status }}</span></td>
              <td class="px-4 py-3 text-right">
                <div class="flex justify-end gap-1.5">
                  <button v-if="b.status === 'pending'" class="rounded-lg bg-green-50 px-2.5 py-1.5 text-[11px] font-bold text-green-700" @click="setStatus(b, 'paid')">Mark paid</button>
                  <button v-if="b.status !== 'confirmed'" class="rounded-lg bg-brand-blue/10 px-2.5 py-1.5 text-[11px] font-bold text-brand-blue" @click="setStatus(b, 'confirmed')">Confirm</button>
                  <button v-if="b.status !== 'cancelled'" class="rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-600" @click="setStatus(b, 'cancelled')">Cancel</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="meta.pages > 1" class="flex items-center justify-between border-t border-gray-100 px-4 py-3">
        <button class="text-xs font-bold text-gray-500 disabled:opacity-40" :disabled="meta.page <= 1" @click="go(meta.page - 1)">Previous</button>
        <span class="text-xs font-bold text-gray-400">Page {{ meta.page }} of {{ meta.pages }}</span>
        <button class="text-xs font-bold text-gray-500 disabled:opacity-40" :disabled="meta.page >= meta.pages" @click="go(meta.page + 1)">Next</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useConfirmation } from '@/composables/core/useConfirmation'
import { dealBookingsApi } from '@/api_factory/modules/dealBookings'
import { useCustomToast } from '@/composables/core/useCustomToast'

definePageMeta({ layout: 'admin' })

const { showToast } = useCustomToast()
const { confirm } = useConfirmation()

const bookingActions = (booking: any) => {
  const actions: Array<{ label: string; onClick: () => void; danger?: boolean }> = []
  if (booking.status === 'pending') {
    actions.push({ label: 'Mark as paid', onClick: () => changeStatus(booking, 'paid') })
  }
  if (booking.status !== 'confirmed') {
    actions.push({ label: 'Confirm booking', onClick: () => changeStatus(booking, 'confirmed') })
  }
  if (booking.status !== 'cancelled') {
    actions.push({ label: 'Cancel booking', danger: true, onClick: () => changeStatus(booking, 'cancelled') })
  }
  return actions
}

const changeStatus = async (booking: any, status: string) => {
  const copy: Record<string, { title: string; message: string; confirmText: string }> = {
    paid: {
      title: 'Mark this booking as paid?',
      message: `Record payment for ${booking.reference} (${booking.currency} ${booking.amount})? Only do this when the payment has actually been received.`,
      confirmText: 'Mark as paid',
    },
    confirmed: {
      title: 'Confirm this booking?',
      message: `Confirm ${booking.reference} for ${booking.customer?.name || booking.customer?.email || 'this customer'}?`,
      confirmText: 'Confirm booking',
    },
    cancelled: {
      title: 'Cancel this booking?',
      message: `Cancel ${booking.reference}? The customer will need to be told separately if they have not been already.`,
      confirmText: 'Cancel booking',
    },
  }
  const text = copy[status]
  if (text) {
    const approved = await confirm({
      title: text.title,
      message: text.message,
      confirmText: text.confirmText,
      variant: status === 'cancelled' ? 'danger' : 'primary',
    })
    if (!approved) return
  }
  await setStatus(booking, status)
}
const items = ref<any[]>([])
const loading = ref(true)
const filters = reactive({ search: '', status: 'all' })
const meta = reactive({ total: 0, page: 1, pages: 1 })
const stats = ref<any>({ total: 0, paid: 0, pending: 0, cancelled: 0, revenue: {} })
const statusFilterOptions = [
  { label: 'All statuses', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Paid', value: 'paid' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Cancelled', value: 'cancelled' },
]

const money = (value: any, currency = 'USD') => {
  const sym = currency === 'NGN' ? '₦' : currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : '$'
  return `${sym}${Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

const statCards = computed(() => {
  const revenue = stats.value?.revenue || {}
  const totalRevenue = Object.entries(revenue).map(([c, v]) => `${money(v, c)}`).join(' · ') || '—'
  return [
    { label: 'Total bookings', value: stats.value?.total ?? 0 },
    { label: 'Paid / confirmed', value: stats.value?.paid ?? 0 },
    { label: 'Pending', value: stats.value?.pending ?? 0 },
    { label: 'Revenue', value: totalRevenue },
  ]
})

const statusClass = (s: string) => ({
  pending: 'bg-amber-100 text-amber-800',
  paid: 'bg-green-100 text-green-800',
  confirmed: 'bg-brand-blue/10 text-brand-blue',
  cancelled: 'bg-red-100 text-red-700',
  failed: 'bg-red-100 text-red-700',
}[s] || 'bg-gray-100 text-gray-600')

const fetchAll = async () => {
  loading.value = true
  try {
    const [list, st] = await Promise.all([
      dealBookingsApi.list({ ...filters, page: meta.page, limit: 20 }),
      dealBookingsApi.stats(),
    ])
    const payload = list?.data?.data ?? list?.data ?? {}
    items.value = payload.items || []
    meta.total = payload.total || 0
    meta.pages = payload.pages || 1
    stats.value = st?.data?.data ?? st?.data ?? stats.value
  } catch (error: any) {
    showToast({ title: 'Could not load bookings', message: error?.message || '', toastType: 'error' })
  } finally {
    loading.value = false
  }
}

let timer: any
const debounced = () => { clearTimeout(timer); timer = setTimeout(() => { meta.page = 1; fetchAll() }, 350) }
const go = (page: number) => { meta.page = page; fetchAll() }

const setStatus = async (b: any, status: string) => {
  try {
    await dealBookingsApi.setStatus(b._id, status)
    await fetchAll()
    showToast({ title: `Marked ${status}`, message: b.reference, toastType: 'success' })
  } catch (error: any) {
    showToast({ title: 'Update failed', message: error?.message || '', toastType: 'error' })
  }
}

onMounted(() => Promise.all([fetchAll(), dealBookingsApi.stats().then((s: any) => { stats.value = s?.data?.data ?? s?.data ?? stats.value }).catch(() => null)]))
</script>
