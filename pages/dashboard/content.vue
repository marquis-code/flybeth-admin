<template>
  <div class="space-y-5 pb-12">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 class="text-xl font-bold text-gray-900 sm:text-2xl">Website content</h1>
        <p class="mt-1 text-sm text-gray-600">Edit the text, contact details and links shown on flybeth.com.</p>
      </div>
      <div class="flex gap-2">
        <UiBaseButton variant="outline" :loading="saving" @click="saveAll">Save changes</UiBaseButton>
      </div>
    </div>

    <p v-if="dirty" class="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
      You have unsaved changes.
    </p>
    <p v-if="message" class="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{{ message }}</p>

    <div v-if="loading" class="py-16 text-center text-sm font-bold text-gray-400">Loading content…</div>

    <div v-else class="space-y-4">
      <section v-for="group in groups" :key="group.group" class="rounded-2xl border border-gray-200 bg-white">
        <header class="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <h2 class="text-sm font-bold text-gray-900">{{ group.group }}</h2>
          <button class="text-[11px] font-bold text-gray-400 hover:text-red-600" @click="resetGroup(group)">Reset group</button>
        </header>
        <div class="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
          <div v-for="field in group.fields" :key="field.key" :class="field.type === 'textarea' ? 'sm:col-span-2' : ''">
            <label class="mb-1 block text-xs font-bold text-gray-700">{{ field.label }}</label>

            <textarea
              v-if="field.type === 'textarea'"
              v-model="values[field.key]"
              rows="3"
              class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm"
              @input="markDirty"
            />
            <div v-else-if="field.type === 'image'" class="space-y-2">
              <div class="flex gap-2">
                <input
                  v-model="values[field.key]"
                  type="url"
                  placeholder="https://…"
                  class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm"
                  @input="markDirty"
                />
                <label class="flex shrink-0 cursor-pointer items-center rounded-xl bg-brand-blue px-3 text-xs font-bold text-white">
                  {{ uploadingKey === field.key ? '…' : 'Upload' }}
                  <input type="file" accept="image/*" class="hidden" :disabled="uploadingKey === field.key" @change="uploadImage($event, field.key)" />
                </label>
              </div>
              <img v-if="values[field.key]" :src="values[field.key]" alt="" class="h-20 w-32 rounded-lg border border-gray-200 object-cover" />
            </div>
            <input
              v-else
              v-model="values[field.key]"
              :type="inputType(field.type)"
              class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm"
              @input="markDirty"
            />

            <p v-if="field.help" class="mt-1 text-[11px] text-gray-500">{{ field.help }}</p>
            <p class="mt-1 text-[10px] font-mono text-gray-400">{{ field.key }}</p>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useConfirmation } from '@/composables/core/useConfirmation'
import { siteContentApi } from '@/api_factory/modules/siteContent'
import { adminApiFactory } from '@/api_factory/modules/admin'
import { useCustomToast } from '@/composables/core/useCustomToast'

definePageMeta({ layout: 'admin' })

const { showToast } = useCustomToast()
const { confirm } = useConfirmation()

const groups = ref<any[]>([])
const values = ref<Record<string, any>>({})
const original = ref<Record<string, any>>({})
const loading = ref(true)
const saving = ref(false)
const message = ref('')

const dirty = computed(() => JSON.stringify(values.value) !== JSON.stringify(original.value))

const uploadingKey = ref('')

const uploadImage = async (event: any, key: string) => {
  const file = event.target.files?.[0]
  if (!file) return
  uploadingKey.value = key
  try {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('folder', 'site')
    const res: any = await adminApiFactory.uploadFile(formData)
    const url = res?.data?.data?.url || res?.data?.url || res?.data
    if (!url || typeof url !== 'string') throw new Error('Upload failed')
    values.value[key] = url
    markDirty()
  } catch (error: any) {
    showToast({ title: 'Upload failed', message: error?.message || '', toastType: 'error' })
  } finally {
    uploadingKey.value = ''
    event.target.value = ''
  }
}

const inputType = (type: string) => {
  if (type === 'url' || type === 'image') return 'url'
  if (type === 'email') return 'email'
  if (type === 'phone') return 'tel'
  return 'text'
}

const load = async () => {
  loading.value = true
  try {
    const res: any = await siteContentApi.getAdmin()
    const payload = res?.data?.data ?? res?.data ?? []
    groups.value = Array.isArray(payload) ? payload : []
    const flat: Record<string, any> = {}
    for (const group of groups.value) {
      for (const field of group.fields) flat[field.key] = field.value ?? ''
    }
    values.value = { ...flat }
    original.value = { ...flat }
  } catch (error: any) {
    showToast({ title: 'Could not load content', message: error?.message || '', toastType: 'error' })
  } finally {
    loading.value = false
  }
}

const markDirty = () => { message.value = '' }

const saveAll = async () => {
  saving.value = true
  message.value = ''
  try {
    const entries = Object.entries(values.value).map(([key, value]) => ({ key, value }))
    await siteContentApi.save(entries)
    original.value = { ...values.value }
    message.value = 'Saved. The website updates within a few minutes.'
    showToast({ title: 'Content saved', message: '', toastType: 'success' })
  } catch (error: any) {
    showToast({ title: 'Save failed', message: error?.response?.data?.message || error?.message || '', toastType: 'error' })
  } finally {
    saving.value = false
  }
}

const resetGroup = async (group: any) => {
  const approved = await confirm({
    title: 'Reset this content group?',
    message: `Reset "${group.group}" to the shipped defaults? Your current text in this group will be replaced.`,
    confirmText: 'Reset group',
    variant: 'danger',
  })
  if (!approved) return
  const keys = group.fields.map((f: any) => f.key)
  try {
    await siteContentApi.reset(keys)
    await load()
    showToast({ title: 'Group reset', message: '', toastType: 'success' })
  } catch (error: any) {
    showToast({ title: 'Reset failed', message: error?.message || '', toastType: 'error' })
  }
}

onMounted(load)
</script>
