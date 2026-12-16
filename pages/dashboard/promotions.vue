<template>
  <div class="space-y-5 pb-10">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 class="text-xl font-bold text-gray-900 sm:text-2xl">Promotions</h1>
        <p class="mt-1 text-sm text-gray-600">Configure the promotional sections and banners shown on the homepage.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <UiBaseButton variant="outline" :loading="seeding" @click="restoreSamples">Restore samples</UiBaseButton>
        <button class="rounded-xl px-3 py-2.5 text-xs font-bold text-gray-400 transition hover:bg-red-50 hover:text-red-600" :disabled="seeding" @click="removeSamples">Remove samples</button>
        <UiBaseButton variant="primary" @click="openCreate"><PlusIcon class="mr-2 h-4 w-4" /> New promotion</UiBaseButton>
      </div>
    </div>

    <div class="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
      <button v-for="tab in placements" :key="tab.value" type="button"
        class="shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition"
        :class="placement === tab.value ? 'border-brand-blue bg-brand-blue text-white' : 'border-gray-200 bg-white text-gray-600'"
        @click="placement = tab.value; fetchAll()">{{ tab.label }}</button>
    </div>

    <div class="rounded-2xl border border-gray-200 bg-white">
      <div v-if="loading" class="py-14 text-center text-sm font-bold text-gray-400">Loading promotions…</div>
      <div v-else-if="!items.length" class="py-14 text-center text-sm text-gray-500">No promotions yet.</div>
      <div v-else class="divide-y divide-gray-100">
        <div v-for="item in items" :key="item._id" class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex items-center gap-3">
            <img v-if="item.image" :src="item.image" alt="" class="h-14 w-20 rounded-lg object-cover" />
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <p class="truncate text-sm font-bold text-gray-900">{{ item.title }}</p>
                <span class="rounded-full px-2 py-0.5 text-[10px] font-bold" :class="item.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'">{{ item.isActive ? 'Active' : 'Off' }}</span>
              </div>
              <p class="text-xs text-gray-500">{{ item.badge }} · {{ item.description || item.subtitle }}</p>
              <p v-if="item.code" class="mt-0.5 text-[11px] font-bold text-brand-blue">Code: {{ item.code }}</p>
            </div>
          </div>
          <div class="flex items-center">
            <UiActionMenu :items="promotionActions(item)" />
          </div>
        </div>
      </div>
    </div>

    <UiBaseModal :show="showForm" :title="editing ? 'Edit promotion' : 'New promotion'" maxWidth="max-w-xl" contentClass="px-4 py-4 sm:px-6" @close="showForm = false">
      <div class="space-y-4">
        <p v-if="formError" class="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{{ formError }}</p>
        <div>
          <label class="mb-1 block text-xs font-bold text-gray-700">Placement</label>
          <UiSelectMenu v-model="form.placement" :options="placements" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-bold text-gray-700">Title *</label>
          <input v-model="form.title" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-bold text-gray-700">Subtitle</label>
          <input v-model="form.subtitle" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="mb-1 block text-xs font-bold text-gray-700">Badge</label>
            <input v-model="form.badge" placeholder="UP TO / Save 20%" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-bold text-gray-700">Promo code</label>
            <input v-model="form.code" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
          </div>
        </div>
        <div>
          <label class="mb-1 block text-xs font-bold text-gray-700">Description</label>
          <input v-model="form.description" placeholder="off service fees" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="mb-1 block text-xs font-bold text-gray-700">CTA label</label>
            <input v-model="form.ctaLabel" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-bold text-gray-700">CTA link</label>
            <input v-model="form.ctaLink" placeholder="/packages" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
          </div>
        </div>
        <div>
          <label class="mb-1 block text-xs font-bold text-gray-700">Image</label>
          <div class="flex gap-2">
            <input v-model="form.image" placeholder="https://…" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
            <label class="flex shrink-0 cursor-pointer items-center rounded-xl bg-brand-blue px-3 text-xs font-bold text-white">
              {{ uploading ? '…' : 'Upload' }}
              <input type="file" accept="image/*" class="hidden" :disabled="uploading" @change="uploadImage" />
            </label>
          </div>
          <img v-if="form.image" :src="form.image" alt="" class="mt-2 h-20 w-32 rounded-lg border border-gray-200 object-cover" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="mb-1 block text-xs font-bold text-gray-700">Display order</label>
            <input v-model.number="form.order" type="number" min="0" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-bold text-gray-700">Status</label>
            <UiSelectMenu v-model="form.isActive" :options="statusOptions" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="mb-1 block text-xs font-bold text-gray-700">Starts at</label>
            <input v-model="form.startsAt" type="date" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-bold text-gray-700">Ends at</label>
            <input v-model="form.endsAt" type="date" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
          </div>
        </div>
      </div>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UiBaseButton variant="outline" @click="showForm = false">Cancel</UiBaseButton>
          <UiBaseButton variant="primary" :loading="saving" @click="save">Save promotion</UiBaseButton>
        </div>
      </template>
    </UiBaseModal>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useConfirmation } from '@/composables/core/useConfirmation'
import { PlusIcon } from '@heroicons/vue/24/outline'
import { promotionsApi } from '@/api_factory/modules/promotions'
import { adminApiFactory } from '@/api_factory/modules/admin'
import { useCustomToast } from '@/composables/core/useCustomToast'

definePageMeta({ layout: 'admin' })

const { showToast } = useCustomToast()
const { confirm } = useConfirmation()

const promotionActions = (item: any) => [
  { label: 'Edit promotion', onClick: () => openEdit(item) },
  { label: 'Delete promotion', danger: true, onClick: () => remove(item) },
]
const placements = [
  { value: 'home-strip', label: 'Homepage deal strip' },
  { value: 'app-banner', label: 'App banner' },
]
const placement = ref('home-strip')
const statusOptions = [
  { label: 'Active', value: true },
  { label: 'Inactive', value: false },
]
const items = ref<any[]>([])
const loading = ref(true)
const showForm = ref(false)
const editing = ref<any>(null)
const saving = ref(false)
const uploading = ref(false)
const seeding = ref(false)
const formError = ref('')

const blank = () => ({
  placement: placement.value, title: '', subtitle: '', badge: '', code: '', description: '',
  image: '', ctaLabel: '', ctaLink: '', order: 0, isActive: true, startsAt: '', endsAt: '',
})
const form = ref<any>(blank())

const fetchAll = async () => {
  loading.value = true
  try {
    const res: any = await promotionsApi.getAdmin(placement.value)
    items.value = res?.data?.data ?? res?.data ?? []
  } catch (error: any) {
    showToast({ title: 'Could not load promotions', message: error?.message || '', toastType: 'error' })
  } finally {
    loading.value = false
  }
}

const openCreate = () => { editing.value = null; form.value = blank(); formError.value = ''; showForm.value = true }
const openEdit = (item: any) => {
  editing.value = item
  form.value = {
    ...blank(), ...item,
    startsAt: item.startsAt ? String(item.startsAt).slice(0, 10) : '',
    endsAt: item.endsAt ? String(item.endsAt).slice(0, 10) : '',
  }
  formError.value = ''
  showForm.value = true
}

const save = async () => {
  if (!form.value.title.trim()) { formError.value = 'A title is required'; return }
  saving.value = true
  formError.value = ''
  try {
    const payload = { ...form.value, startsAt: form.value.startsAt || undefined, endsAt: form.value.endsAt || undefined }
    if (editing.value) await promotionsApi.update(editing.value._id, payload)
    else await promotionsApi.create(payload)
    showForm.value = false
    await fetchAll()
    showToast({ title: 'Promotion saved', message: '', toastType: 'success' })
  } catch (error: any) {
    formError.value = error?.response?.data?.message || error?.message || 'Could not save'
  } finally {
    saving.value = false
  }
}

const remove = async (item: any) => {
  const approved = await confirm({
    title: 'Delete this promotion?',
    message: `Delete "${item.title}"? This cannot be undone.`,
    confirmText: 'Delete promotion',
    variant: 'danger',
  })
  if (!approved) return
  try {
    await promotionsApi.remove(item._id)
    await fetchAll()
  } catch (error: any) {
    showToast({ title: 'Delete failed', message: error?.message || '', toastType: 'error' })
  }
}

const uploadImage = async (event: any) => {
  const file = event.target.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('folder', 'promotions')
    const res: any = await adminApiFactory.uploadFile(fd)
    const url = res?.data?.data?.url || res?.data?.url || res?.data
    if (!url || typeof url !== 'string') throw new Error('Upload failed')
    form.value.image = url
  } catch (error: any) {
    showToast({ title: 'Upload failed', message: error?.message || '', toastType: 'error' })
  } finally {
    uploading.value = false
    event.target.value = ''
  }
}

const restoreSamples = async () => {
  seeding.value = true
  try {
    const res: any = await promotionsApi.seedSamples()
    const payload = res?.data?.data ?? res?.data ?? {}
    showToast({ title: 'Sample promotions restored', message: `${payload.inserted ?? 0} added`, toastType: 'success' })
    await fetchAll()
  } catch (error: any) {
    showToast({ title: 'Restore failed', message: error?.message || '', toastType: 'error' })
  } finally { seeding.value = false }
}

const removeSamples = async () => {
  const approved = await confirm({
    title: 'Remove sample promotions?',
    message: 'Remove the shipped sample promotions? Promotions you created are not touched.',
    confirmText: 'Remove samples',
    variant: 'danger',
  })
  if (!approved) return
  seeding.value = true
  try {
    const res: any = await promotionsApi.removeSamples()
    const payload = res?.data?.data ?? res?.data ?? {}
    showToast({ title: 'Samples removed', message: `${payload.removed ?? 0} removed`, toastType: 'success' })
    await fetchAll()
  } catch (error: any) {
    showToast({ title: 'Remove failed', message: error?.message || '', toastType: 'error' })
  } finally { seeding.value = false }
}

onMounted(fetchAll)
</script>
