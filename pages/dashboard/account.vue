<template>
  <div class="mx-auto max-w-lg space-y-6">
    <div>
      <h1 class="text-2xl font-bold text-gray-900">Account</h1>
      <p class="mt-1 text-sm text-gray-600">Update the password for {{ user?.email }}.</p>
    </div>

    <UiBaseCard padding>
      <form class="space-y-4" @submit.prevent="submit">
        <div>
          <label class="mb-1 block text-sm font-bold text-gray-700">Current password</label>
          <input v-model="form.currentPassword" type="password" autocomplete="current-password" required
            class="w-full rounded-xl border border-gray-300 bg-gray-50/50 p-3 text-sm focus:border-brand-blue focus:ring-brand-blue" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-bold text-gray-700">New password</label>
          <input v-model="form.newPassword" type="password" autocomplete="new-password" minlength="8" required
            class="w-full rounded-xl border border-gray-300 bg-gray-50/50 p-3 text-sm focus:border-brand-blue focus:ring-brand-blue" />
          <p class="mt-1 text-xs text-gray-500">At least 8 characters.</p>
        </div>
        <div>
          <label class="mb-1 block text-sm font-bold text-gray-700">Confirm new password</label>
          <input v-model="form.confirm" type="password" autocomplete="new-password" required
            class="w-full rounded-xl border border-gray-300 bg-gray-50/50 p-3 text-sm focus:border-brand-blue focus:ring-brand-blue" />
        </div>
        <UiBaseButton type="submit" variant="primary" :loading="saving" block>Update password</UiBaseButton>
      </form>
    </UiBaseCard>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { authApiFactory } from '@/api_factory/modules/auth'
import { useAuth } from '@/composables/modules/auth/useAuth'
import { useCustomToast } from '@/composables/core/useCustomToast'

definePageMeta({ layout: 'admin' })

const { user } = useAuth()
const { showToast } = useCustomToast()

const saving = ref(false)
const form = reactive({ currentPassword: '', newPassword: '', confirm: '' })

const submit = async () => {
  if (form.newPassword.length < 8) {
    return showToast({ title: 'Password too short', message: 'Use at least 8 characters', toastType: 'error' })
  }
  if (form.newPassword !== form.confirm) {
    return showToast({ title: 'Passwords differ', message: 'The two new passwords do not match', toastType: 'error' })
  }
  saving.value = true
  try {
    await authApiFactory.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword })
    showToast({ title: 'Password updated', message: 'Use the new password next time you sign in', toastType: 'success' })
    form.currentPassword = ''
    form.newPassword = ''
    form.confirm = ''
  } catch (error: any) {
    showToast({ title: 'Could not update', message: error?.response?.data?.message || 'Check your current password', toastType: 'error' })
  } finally {
    saving.value = false
  }
}
</script>
