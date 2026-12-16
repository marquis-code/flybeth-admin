<template>
  <div class="space-y-4 pb-10">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 class="text-xl font-bold text-gray-900 sm:text-2xl">Booking options</h1>
        <p class="mt-1 text-sm text-gray-600">Configure the extras and protection plan offered on every deal checkout.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <UiBaseButton variant="outline" :loading="seeding" @click="restoreSamples">Restore samples</UiBaseButton>
        <button class="rounded-xl px-3 py-2.5 text-xs font-bold text-gray-400 hover:bg-red-50 hover:text-red-600" :disabled="seeding" @click="removeSamples">Remove samples</button>
        <UiBaseButton variant="primary" @click="openCreate"><PlusIcon class="mr-2 h-4 w-4" /> New option</UiBaseButton>
      </div>
    </div>

    <div class="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
      <button v-for="tab in tabs" :key="tab.value" type="button"
        class="shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition"
        :class="group === tab.value ? 'border-brand-blue bg-brand-blue text-white' : 'border-gray-200 bg-white text-gray-600'"
        @click="group = tab.value; fetchAll()">{{ tab.label }}</button>
    </div>

    <div class="rounded-2xl border border-gray-200 bg-white">
      <div v-if="loading" class="py-12 text-center text-sm font-bold text-gray-400">Loading options…</div>
      <div v-else-if="!items.length" class="py-12 text-center text-sm text-gray-500">No options yet.</div>
      <div v-else class="divide-y divide-gray-100">
        <div v-for="item in items" :key="item._id" class="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <p class="text-sm font-bold text-gray-900">{{ item.label }}</p>
              <span v-if="item.isDefault" class="rounded-full bg-brand-blue/10 px-2 py-0.5 text-[10px] font-bold text-brand-blue">Default</span>
              <span class="rounded-full px-2 py-0.5 text-[10px] font-bold" :class="item.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'">{{ item.isActive ? 'Active' : 'Off' }}</span>
            </div>
            <p class="text-xs text-gray-500">{{ item.description }}</p>
            <p class="mt-0.5 text-[11px] font-bold text-gray-700">{{ item.price }} <span class="font-normal text-gray-400">/ {{ item.per === 'person' ? 'person' : 'booking' }}</span></p>
          </div>
          <div class="flex items-center">
            <UiActionMenu :items="optionActions(item)" />
          </div>
        </div>
      </div>
    </div>

    <UiBaseModal :show="showForm" :title="editing ? 'Edit option' : 'New option'" maxWidth="max-w-lg" contentClass="px-4 py-4 sm:px-6" @close="showForm = false">
      <div class="space-y-4">
        <p v-if="formError" class="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{{ formError }}</p>
        <div>
          <label class="mb-1 block text-xs font-bold text-gray-700">Step</label>
          <UiSelectMenu v-model="form.group" :options="tabs" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-bold text-gray-700">Label *</label>
          <input v-model="form.label" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-bold text-gray-700">Description</label>
          <input v-model="form.description" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="mb-1 block text-xs font-bold text-gray-700">Price</label>
            <input v-model.number="form.price" type="number" min="0" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-bold text-gray-700">Charged per</label>
            <UiSelectMenu v-model="form.per" :options="perOptions" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="mb-1 block text-xs font-bold text-gray-700">Display order</label>
            <input v-model.number="form.order" type="number" min="0" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-bold text-gray-700">Default selected</label>
            <UiSelectMenu v-model="form.isDefault" :options="yesNo" />
          </div>
        </div>
        <div>
          <label class="mb-1 block text-xs font-bold text-gray-700">Status</label>
          <UiSelectMenu v-model="form.isActive" :options="activeOptions" />
        </div>
      </div>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UiBaseButton variant="outline" @click="showForm = false">Cancel</UiBaseButton>
          <UiBaseButton variant="primary" :loading="saving" @click="save">Save option</UiBaseButton>
        </div>
      </template>
    </UiBaseModal>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useConfirmation } from '@/composables/core/useConfirmation'
import { PlusIcon } from '@heroicons/vue/24/outline'
import { dealOptionsApi } from '@/api_factory/modules/dealOptions'
import { useCustomToast } from '@/composables/core/useCustomToast'

definePageMeta({ layout: 'admin' })

const { showToast } = useCustomToast()
const { confirm } = useConfirmation()

const optionActions = (item: any) => [
  { label: 'Edit option', onClick: () => openEdit(item) },
  { label: 'Delete option', danger: true, onClick: () => remove(item) },
]
const tabs = [
  { value: 'customise', label: 'Customise (extras)' },
  { value: 'protect', label: 'Protect (insurance)' },
]
const perOptions = [
  { value: 'person', label: 'Per person' },
  { value: 'booking', label: 'Per booking' },
]
const yesNo = [
  { value: false, label: 'No' },
  { value: true, label: 'Yes' },
]
const activeOptions = [
  { value: true, label: 'Active' },
  { value: false, label: 'Inactive' },
]

const group = ref('customise')
const items = ref<any[]>([])
const loading = ref(true)
const showForm = ref(false)
const editing = ref<any>(null)
const saving = ref(false)
const seeding = ref(false)
const formError = ref('')

const blank = () => ({
  group: group.value, label: '', description: '', price: 0, per: 'person', order: 0, isDefault: false, isActive: true,
})
const form = ref<any>(blank())

const fetchAll = async () => {
  loading.value = true
  try {
    const res: any = await dealOptionsApi.getAdmin(group.value)
    items.value = res?.data?.data ?? res?.data ?? []
  } catch (error: any) {
    showToast({ title: 'Could not load options', message: error?.message || '', toastType: 'error' })
  } finally {
    loading.value = false
  }
}

const openCreate = () => { editing.value = null; form.value = blank(); formError.value = ''; showForm.value = true }
const openEdit = (item: any) => {
  editing.value = item
  form.value = { ...blank(), ...item }
  formError.value = ''
  showForm.value = true
}

const save = async () => {
  if (!form.value.label.trim()) { formError.value = 'A label is required'; return }
  saving.value = true
  formError.value = ''
  try {
    if (editing.value) await dealOptionsApi.update(editing.value._id, form.value)
    else await dealOptionsApi.create(form.value)
    showForm.value = false
    await fetchAll()
  } catch (error: any) {
    formError.value = error?.response?.data?.message || error?.message || 'Could not save'
  } finally {
    saving.value = false
  }
}

const remove = async (item: any) => {
  const approved = await confirm({
    title: 'Delete this option?',
    message: `Delete "${item.label}"? Customers will no longer be able to select it at checkout.`,
    confirmText: 'Delete option',
    variant: 'danger',
  })
  if (!approved) return
  try {
    await dealOptionsApi.remove(item._id)
    await fetchAll()
  } catch (error: any) {
    showToast({ title: 'Delete failed', message: error?.message || '', toastType: 'error' })
  }
}

const restoreSamples = async () => {
  seeding.value = true
  try {
    const res: any = await dealOptionsApi.seedSamples()
    showToast({ title: 'Sample options restored', message: `${(res?.data?.data ?? res?.data ?? {}).inserted ?? 0} added`, toastType: 'success' })
    await fetchAll()
  } catch (error: any) {
    showToast({ title: 'Restore failed', message: error?.message || '', toastType: 'error' })
  } finally { seeding.value = false }
}

const removeSamples = async () => {
  const approved = await confirm({
    title: 'Remove sample options?',
    message: 'Remove the shipped sample options? Your own options are not touched.',
    confirmText: 'Remove samples',
    variant: 'danger',
  })
  if (!approved) return
  seeding.value = true
  try {
    const res: any = await dealOptionsApi.removeSamples()
    showToast({ title: 'Samples removed', message: `${(res?.data?.data ?? res?.data ?? {}).removed ?? 0} removed`, toastType: 'success' })
    await fetchAll()
  } catch (error: any) {
    showToast({ title: 'Remove failed', message: error?.message || '', toastType: 'error' })
  } finally { seeding.value = false }
}

onMounted(fetchAll)
</script>
