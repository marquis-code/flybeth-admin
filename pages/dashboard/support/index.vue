<template>
  <div class="flex h-full min-h-0 flex-col overflow-hidden bg-[#f0f2f5]">

    <div class="flex shrink-0 flex-col justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3 md:flex-row md:items-center">
      <div>
        <h1 class="text-xl font-black text-gray-900">Support &amp; Outreach</h1>
        <p class="mt-0.5 text-xs font-medium text-gray-500">Manage user inquiries and newsletter subscriptions.</p>
      </div>
      
      <div class="flex items-center gap-2 p-1 bg-gray-100 rounded-xl w-fit">
        <button 
          v-for="t in tabs" 
          :key="t.id"
          @click="activeTab = t.id"
          class="px-6 py-2.5 rounded-lg text-xs  uppercase  transition-all"
          :class="activeTab === t.id ? 'bg-white text-gray-900 shadow-none' : 'text-gray-400 hover:text-gray-600'"
        >
          {{ t.label }}
        </button>
      </div>
    </div>

    <!-- ── Live Chats Tab ── -->
    <div v-if="activeTab === 'live_chats'" class="relative min-h-0 flex-1 overflow-hidden bg-[#f0f2f5]">
      <SupportChatInterface />
    </div>

    <!-- ── Newsletter Tab ── -->
    <div v-if="activeTab === 'newsletter'" class="min-h-0 flex-1 overflow-y-auto p-4">
      <div class="bg-white border border-gray-200 overflow-hidden">
      <div class="p-4 border-b border-gray-200 flex items-center justify-between">
        <h3 class="font-bold text-gray-800">Newsletter Subscriptions</h3>
        <button @click="fetchSubscriptions" class="p-2 hover:bg-gray-50 rounded-lg text-gray-400">
          <RefreshCcw class="h-4 w-4" :class="{ 'animate-spin': loading }" />
        </button>
      </div>
      
      <div class="overflow-x-auto custom-scrollbar w-full">
        <table class="w-full min-w-[650px] text-left">
          <thead>
            <tr class="bg-gray-50/50">
              <th class="px-4 py-3 text-sm  uppercase  text-gray-400">Email Address</th>
              <th class="px-4 py-3 text-sm  uppercase  text-gray-400">Status</th>
              <th class="px-4 py-3 text-sm  uppercase  text-gray-400">Source</th>
              <th class="px-4 py-3 text-sm  uppercase  text-gray-400">Date Joined</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50">
            <tr v-for="sub in subscriptions" :key="sub._id" class="hover:bg-gray-50/50 transition-colors">
              <td class="px-4 py-3">
                <span class="text-sm font-bold text-gray-900">{{ sub.email }}</span>
              </td>
              <td class="px-4 py-3">
                <span 
                  class="px-3 py-1 rounded-full text-sm  uppercase "
                  :class="sub.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'"
                >
                  {{ sub.status }}
                </span>
              </td>
              <td class="px-4 py-3 font-medium text-gray-400 text-xs">
                {{ sub.source || 'N/A' }}
              </td>
              <td class="px-4 py-3 font-medium text-gray-400 text-xs">
                {{ new Date(sub.createdAt).toLocaleDateString() }}
              </td>
            </tr>
            <tr v-if="!subscriptions.length && !loading">
              <td colspan="4" class="px-6 py-12 text-center text-gray-400 font-medium">No subscriptions found.</td>
            </tr>
          </tbody>
        </table>
      </div>
      </div>
    </div>

    <!-- ── Inquiries Tab ── -->
    <div v-if="activeTab === 'inquiries'" class="min-h-0 flex-1 overflow-y-auto p-4">
      <div class="bg-white border border-gray-200 overflow-hidden">
      <div class="p-4 border-b border-gray-200 flex items-center justify-between">
        <h3 class="font-bold text-gray-800">Contact Inquiries</h3>
        <button @click="fetchInquiries" class="p-2 hover:bg-gray-50 rounded-lg text-gray-400">
          <RefreshCcw class="h-4 w-4" :class="{ 'animate-spin': loading }" />
        </button>
      </div>

      <div class="overflow-x-auto custom-scrollbar w-full">
        <table class="w-full min-w-[650px] text-left">
          <thead>
            <tr class="bg-gray-50/50">
              <th class="px-4 py-3 text-sm  uppercase  text-gray-400">User</th>
              <th class="px-4 py-3 text-sm  uppercase  text-gray-400">Inquiry</th>
              <th class="px-4 py-3 text-sm  uppercase  text-gray-400">Status</th>
              <th class="px-4 py-3 text-sm  uppercase  text-gray-400">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50">
            <tr v-for="inq in inquiries" :key="inq._id" class="hover:bg-gray-50/50 transition-colors">
              <td class="px-4 py-3">
                <div class="flex flex-col">
                  <span class="text-sm font-bold text-gray-900">{{ inq.name }}</span>
                  <span class="text-xs text-gray-400">{{ inq.email }}</span>
                </div>
              </td>
              <td class="px-4 py-3 max-w-xs">
                <div class="flex flex-col">
                  <span class="text-sm font-bold text-gray-700 truncate">{{ inq.subject }}</span>
                  <span class="text-xs text-gray-400 line-clamp-1 mt-1">{{ inq.message }}</span>
                </div>
              </td>
              <td class="px-4 py-3">
                <span 
                  class="px-3 py-1 rounded-full text-sm  uppercase "
                  :class="getStatusClass(inq.status)"
                >
                  {{ inq.status }}
                </span>
              </td>
              <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                  <button @click="selectedInquiry = inq" class="p-2 hover:bg-primary/5 rounded-lg text-primary transition-colors">
                    <Eye class="h-4 w-4" />
                  </button>
                  <button v-if="inq.status === 'new'" @click="updateStatus(inq._id, 'read')" class="p-2 hover:bg-gray-100 rounded-lg text-gray-400">
                    <CheckCircle2 class="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!inquiries.length && !loading">
              <td colspan="4" class="px-6 py-12 text-center text-gray-400 font-medium">No inquiries found.</td>
            </tr>
          </tbody>
        </table>
      </div>
      </div>
    </div>

    <!-- ── Inquiry Detail Modal ── -->
    <Teleport to="body">
      <div v-if="selectedInquiry" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md sheet-overlay">
        <div class="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-none animate-in fade-in zoom-in duration-300 sheet-panel" @click.stop>
        <div class="p-5 lg:p-4 border-b border-gray-200 flex items-center justify-between">
          <div class="flex items-center gap-4">
             <div class="h-12 w-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary">
               <MessageSquare class="h-6 w-6" />
             </div>
             <div>
               <h3 class="text-xl  text-gray-900 ">Inquiry Details</h3>
               <p class="text-xs font-medium text-gray-400 mt-1 uppercase ">Received on {{ new Date(selectedInquiry.createdAt).toLocaleString() }}</p>
             </div>
          </div>
          <button @click="selectedInquiry = null" class="h-10 w-10 flex items-center justify-center rounded-xl bg-gray-50 text-gray-400 hover:bg-gray-100 transition-all">
            <X class="h-5 w-5" />
          </button>
        </div>
        
        <div class="p-5 lg:p-4 space-y-5 overflow-y-auto max-h-[60vh] no-scrollbar">
          <div class="grid grid-cols-2 gap-5">
            <div class="space-y-1">
              <p class="text-[9px]  uppercase  text-gray-300 ml-1">From</p>
              <p class="text-sm  text-gray-900">{{ selectedInquiry.name }}</p>
            </div>
            <div class="space-y-1">
              <p class="text-[9px]  uppercase  text-gray-300 ml-1">Email</p>
              <p class="text-sm font-bold text-primary">{{ selectedInquiry.email }}</p>
            </div>
          </div>

          <div class="space-y-1">
            <p class="text-[9px]  uppercase  text-gray-300 ml-1">Subject</p>
            <p class="text-base  text-gray-900">{{ selectedInquiry.subject }}</p>
          </div>

          <div class="space-y-1">
            <p class="text-[9px]  uppercase  text-gray-300 ml-1">Message</p>
            <div class="p-4 rounded-3xl bg-gray-50 text-sm text-gray-600 leading-relaxed font-medium">
              {{ selectedInquiry.message }}
            </div>
          </div>
        </div>

        <div class="p-5 lg:p-4 bg-gray-50/50 flex flex-col sm:flex-row items-center justify-between gap-4">
           <div class="flex items-center gap-3">
             <span class="text-sm uppercase text-gray-400 font-semibold">Update Status</span>
             <div class="relative">
               <button 
                 type="button" 
                 @click="showStatusMenu = !showStatusMenu"
                 class="bg-white border border-gray-200 rounded-xl px-4 py-2 text-xs font-bold text-gray-700 flex items-center gap-2 hover:bg-gray-50 focus:border-primary transition-all shadow-none capitalize"
               >
                 <span>{{ selectedInquiry.status }}</span>
                 <ChevronDown class="h-3.5 w-3.5 text-gray-400 transition-transform duration-200" :class="{ 'rotate-180': showStatusMenu }" />
               </button>
               <div 
                 v-if="showStatusMenu" 
                 class="absolute left-0 bottom-full mb-1.5 w-32 bg-white border border-gray-200 rounded-xl shadow-lg z-50 overflow-hidden py-1"
               >
                 <button 
                   v-for="st in ['new', 'read', 'replied', 'archived']" 
                   :key="st" 
                   type="button"
                   @click="updateStatus(selectedInquiry._id, st); selectedInquiry.status = st; showStatusMenu = false"
                   class="w-full px-3 py-1.5 text-left text-xs font-bold transition-colors flex items-center justify-between capitalize"
                   :class="selectedInquiry.status === st ? 'bg-primary/10 text-primary' : 'text-gray-700 hover:bg-gray-50'"
                 >
                   <span>{{ st }}</span>
                   <Check v-if="selectedInquiry.status === st" class="h-3 w-3 text-primary" />
                 </button>
               </div>
             </div>
           </div>
           
           <div class="flex items-center gap-4 w-full sm:w-auto">
             <a :href="`mailto:${selectedInquiry.email}?subject=Re: ${selectedInquiry.subject}`" class="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-gray-900 text-white px-6 py-3 rounded-xl  text-sm uppercase  hover:bg-black transition-all">
                <Mail class="h-4 w-4" /> Reply via Email
             </a>
           </div>
        </div>
      </div>
    </div>
  </Teleport>

  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { RefreshCcw, Eye, CheckCircle2, MessageSquare, X, Mail, ChevronDown, Check } from 'lucide-vue-next'
import { useManageSupport } from '@/composables/modules/support/useManageSupport'

const showStatusMenu = ref(false)

const activeTab = ref('live_chats')
const selectedInquiry = ref<any>(null)
const tabs = [
  { id: 'live_chats', label: 'Live Chats' },
  { id: 'inquiries', label: 'Inquiries' },
  { id: 'newsletter', label: 'Subscriptions' }
]

import SupportChatInterface from '@/components/SupportChatInterface.vue'

const { loading, subscriptions, inquiries, fetchSubscriptions, fetchInquiries, updateStatus } = useManageSupport()

const getStatusClass = (status: string) => {
  switch (status) {
    case 'new': return 'bg-blue-50 text-blue-600'
    case 'read': return 'bg-gray-50 text-gray-600'
    case 'replied': return 'bg-emerald-50 text-emerald-600'
    case 'archived': return 'bg-neutral-100 text-neutral-400'
    default: return 'bg-gray-50 text-gray-400'
  }
}

onMounted(() => {
  fetchInquiries()
  fetchSubscriptions()
})

definePageMeta({
  layout: 'support',
})
</script>

<style scoped>
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>
