<template>
  <div class="h-screen w-full bg-white flex font-sans text-gray-800 overflow-hidden">
    <!-- Mobile Sidebar Overlay -->
    <div 
      v-if="isMobileMenuOpen" 
      class="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60] lg:hidden transition-opacity duration-300"
      @click="isMobileMenuOpen = false"
    />

    <!-- Sidebar -->
    <aside 
      class="fixed inset-y-0 left-0 w-[272px] h-screen bg-white flex-shrink-0 flex flex-col z-[70] transition-transform duration-300 border-r border-gray-200"
      :class="isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'"
    >
      <!-- Logo -->
      <div class="px-8 py-8 flex items-center justify-between">
        <img src="/logo.png" class="h-9 w-auto" alt="Flybeth" />
        <!-- Close button for mobile -->
        <button @click="isMobileMenuOpen = false" class="lg:hidden p-2 text-gray-400 hover:text-gray-900 rounded-xl hover:bg-gray-100 transition-colors">
          <XMarkIcon class="h-6 w-6" />
        </button>
      </div>
      
      <!-- Navigation -->
      <nav class="mt-2 flex-grow px-4 py-3 space-y-0.5 overflow-y-auto custom-scrollbar">
        <p class="px-4 pt-2 pb-3 text-xs font-bold text-gray-400 uppercase tracking-wider">Main Menu</p>
        <NuxtLink 
          v-for="item in filteredNavigation" 
          :key="item.name" 
          :to="item.href"
          class="flex items-center px-4 py-3.5 text-sm font-semibold rounded-xl transition-all duration-200 group mb-1"
          :class="[isActive(item.href) ? 'bg-gray-900 text-white' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50']"
          @click="isMobileMenuOpen = false"
        >
          <component :is="item.icon" class="h-[20px] w-[20px] mr-3.5 flex-shrink-0 transition-colors" :class="isActive(item.href) ? 'text-white' : 'text-gray-400 group-hover:text-gray-700'" />
          {{ item.name }}
          <div v-if="isActive(item.href)" class="ml-auto w-1.5 h-1.5 rounded-full bg-white opacity-80" />
        </NuxtLink>
        <div v-if="hasPermission('manage_packages')" class="mt-4 px-4">
          <p class="pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Create a deal</p>
          <NuxtLink
            v-for="d in dealNav"
            :key="d.value"
            :to="`/dashboard/packages?type=${d.value}`"
            class="flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-gray-500 transition hover:bg-gray-50 hover:text-gray-900"
            @click="isMobileMenuOpen = false"
          >
            <span>{{ d.icon }}</span>{{ d.label }} deals
          </NuxtLink>
        </div>

        <div v-if="hasPermission('manage_support')" class="mt-6 px-1">
           <NuxtLink to="/dashboard/support" class="flex items-center justify-between w-full p-4 bg-white border border-gray-200 rounded-2xl text-gray-700 hover:border-gray-300 hover:bg-gray-50 transition-all group">
              <div class="flex items-center gap-3">
                 <div class="h-8 w-8 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-500 group-hover:text-gray-900 transition-colors">
                   <ChatBubbleLeftRightIcon class="h-[18px] w-[18px]" />
                 </div>
                 <span class="text-sm font-bold">Support Chat</span>
              </div>
              <div v-if="totalUnreadMessages > 0" class="bg-red-500 text-white text-[11px] font-bold px-2 py-0.5 rounded-full">
                 {{ totalUnreadMessages }}
              </div>
              <ArrowRightIcon v-else class="h-4 w-4 text-gray-400 group-hover:text-gray-900 transition-colors" />
           </NuxtLink>
        </div>
      </nav>

      <!-- User Section -->
      <div class="p-6 border-t border-gray-200 bg-gray-50/30">
        <template v-if="user">
          <div class="flex items-center space-x-3">
            <div class="h-10 w-10 rounded-[0.8rem] bg-gray-900 text-white flex items-center justify-center text-sm font-bold shadow-none">
              {{ user.firstName?.[0] }}{{ user.lastName?.[0] }}
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-[15px] font-bold text-gray-900 truncate">{{ user.firstName }} {{ user.lastName }}</p>
              <p class="text-[11px] font-bold text-gray-400 truncate uppercase tracking-widest mt-0.5">{{ userDisplayRole }}</p>
            </div>
          </div>
          
          <button 
            @click="showLogoutModal = true" 
            class="mt-5 flex items-center justify-center space-x-2 w-full py-3 text-[13px] font-bold text-gray-600 hover:text-red-600 transition-all rounded-xl hover:bg-red-50 border border-gray-200 hover:border-red-200 bg-white"
          >
            <ArrowLeftOnRectangleIcon class="h-[18px] w-[18px]" />
            <span>Sign out</span>
          </button>
        </template>
      </div>
    </aside>

    <!-- Main Content -->
    <div class="flex-1 flex flex-col min-w-0 h-screen overflow-hidden lg:ml-[272px] w-full max-w-full">
      <!-- Top header -->
      <header class="bg-white border-b border-gray-200 h-16 flex-shrink-0 flex items-center justify-between px-4 sm:px-6 md:px-8 sticky top-0 z-30">
        <div class="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1 mr-2">
           <button @click="isMobileMenuOpen = true" class="lg:hidden p-2 -ml-2 text-gray-500 hover:bg-gray-50 rounded-lg flex-shrink-0">
             <Bars3CenterLeftIcon class="h-5 w-5" />
           </button>
           <h2 class="text-base sm:text-lg font-semibold text-gray-900 truncate min-w-0">{{ currentPageTitle }}</h2>
        </div>
        
        <div class="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
          <div class="hidden lg:flex items-center bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 transition-all group focus-within:border-blue-200 focus-within:bg-white min-w-[280px]">
            <MagnifyingGlassIcon class="h-4 w-4 text-gray-400 mr-2 group-focus-within:text-blue-500" />
            <input type="text" placeholder="Quick search..." class="bg-transparent border-none text-sm focus:outline-none w-full placeholder:text-gray-400 text-gray-700">
          </div>
          
          <UiNotificationDropdown />

          <button class="h-9 w-9 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-50 hover:text-gray-600 transition-colors border border-gray-200">
            <Cog6ToothIcon class="h-[18px] w-[18px]" />
          </button>
        </div>
      </header>

      <!-- Page content -->
      <main class="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6 md:p-8 scroll-smooth bg-gray-50/30 w-full min-w-0">
        <div class="w-full max-w-full min-w-0">
          <slot />
        </div>
      </main>
    </div>

    <!-- Logout Confirmation Modal -->
    <Teleport to="body" v-if="mounted">
      <Transition
        enter-active-class="transition ease-out duration-200"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition ease-in duration-150"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div v-if="showLogoutModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-black/30 backdrop-blur-sm" @click="showLogoutModal = false" />
          <Transition
            enter-active-class="transition ease-out duration-200"
            enter-from-class="opacity-0 scale-95"
            enter-to-class="opacity-100 scale-100"
            leave-active-class="transition ease-in duration-150"
            leave-from-class="opacity-100 scale-100"
            leave-to-class="opacity-0 scale-95"
          >
            <div v-if="showLogoutModal" class="relative bg-white rounded-2xl w-full max-w-sm p-8 shadow-none text-center space-y-5">
              <div class="w-14 h-14 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
                <ArrowLeftOnRectangleIcon class="h-7 w-7" />
              </div>
              <div>
                <h3 class="text-lg font-semibold text-gray-900 mb-1.5">Sign out of your account?</h3>
                <p class="text-sm text-gray-500">You will need to sign in again to access the admin console.</p>
              </div>
              <div class="flex space-x-3 pt-1">
                <button @click="showLogoutModal = false" class="flex-1 py-2.5 px-4 rounded-lg text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors">Cancel</button>
                <button @click="handleLogoutConfirm" class="flex-1 py-2.5 px-4 rounded-lg text-sm font-medium text-white bg-red-500 hover:bg-red-600 transition-all">Sign out</button>
              </div>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>

    <!-- Global Confirmation Modal -->
    <UiConfirmationModal />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuth } from '@/composables/modules/auth/useAuth'
import { UserCircleIcon, PencilSquareIcon,
  Squares2X2Icon as HomeIcon, 
  UsersIcon, 
  BuildingOfficeIcon as TenantIcon,
  TicketIcon, 
  BanknotesIcon as RevenueIcon,
  ShieldCheckIcon as RolesIcon,
  Cog6ToothIcon,
  ArrowLeftOnRectangleIcon,
  BellIcon,
  MagnifyingGlassIcon,
  EnvelopeIcon,
  Bars3CenterLeftIcon,
  XMarkIcon,
  FolderIcon,
  ShieldExclamationIcon,
  ChatBubbleLeftRightIcon,
  ArrowRightIcon,
  CurrencyDollarIcon,
  GiftIcon
} from '@heroicons/vue/24/outline'
import { useRealtime } from '@/composables/core/useRealtime'

const { connect, newMessages } = useRealtime()

const totalUnreadMessages = computed(() => newMessages.value.length)

const route = useRoute()
const router = useRouter()
const isMobileMenuOpen = ref(false)
const showLogoutModal = ref(false)
const mounted = ref(false)

onMounted(() => {
  mounted.value = true
  connect()
})

const dealNav = [
  { value: 'flight', label: 'Flight', icon: '✈️' },
  { value: 'hotel', label: 'Hotel', icon: '🏨' },
  { value: 'transfer', label: 'Transfer', icon: '🚐' },
  { value: 'activity', label: 'Tour', icon: '🎟️' },
  { value: 'car', label: 'Car rental', icon: '🚗' },
  { value: 'package', label: 'Package', icon: '🧳' },
  { value: 'cruise', label: 'Cruise', icon: '🛳️' },
]

const navigation = [
  { name: 'Overview', href: '/dashboard', icon: HomeIcon, permission: 'view_dashboard' },
  { name: 'Agents', href: '/dashboard/agents', icon: UsersIcon, permission: 'manage_agents' },
  { name: 'Agencies', href: '/dashboard/tenants', icon: TenantIcon, permission: 'manage_tenants' },
  { name: 'Team', href: '/dashboard/users', icon: UsersIcon, permission: 'manage_team' },
  { name: 'Bookings', href: '/dashboard/bookings', icon: TicketIcon, permission: 'view_bookings' },
  { name: 'Revenue', href: '/dashboard/revenue', icon: RevenueIcon, permission: 'audit_revenue' },
  { name: 'Files', href: '/dashboard/storage', icon: FolderIcon, permission: 'manage_storage' },
  { name: 'Templates', href: '/dashboard/emails', icon: EnvelopeIcon, permission: 'manage_emails' },
  { name: 'Campaigns', href: '/dashboard/campaigns', icon: EnvelopeIcon, permission: 'manage_campaigns' },
  { name: 'Support Desk', href: '/dashboard/support', icon: ChatBubbleLeftRightIcon, permission: 'manage_support' },
  { name: 'Security', href: '/dashboard/fraud', icon: ShieldExclamationIcon, permission: 'manage_fraud' },
  { name: 'Deals', href: '/dashboard/packages', icon: GiftIcon, permission: 'manage_packages' },
  { name: 'Deal bookings', href: '/dashboard/deal-bookings', icon: TicketIcon, permission: 'manage_packages' },
  { name: 'Promotions', href: '/dashboard/promotions', icon: GiftIcon, permission: 'manage_packages' },
  { name: 'Roles & Permissions', href: '/dashboard/roles', icon: RolesIcon, permission: 'manage_roles' },
  { name: 'Website content', href: '/dashboard/content', icon: PencilSquareIcon, permission: 'manage_settings' },
  { name: 'Settings', href: '/dashboard/settings', icon: Cog6ToothIcon, permission: 'manage_settings' },
  { name: 'Account', href: '/dashboard/account', icon: UserCircleIcon, permission: '' },
]

const { logout, user } = useAuth()

const filteredNavigation = computed(() => {
  if (!user.value) return []
  
  // Extract role string correctly whether populated or not
  const userRoleName = typeof user.value.role === 'object' ? user.value.role?.name : user.value.role;
  
  // Aggressive Fix: Super Admins always see everything
  if (userRoleName === 'super_admin' || user.value.email === 'abahmarquis@gmail.com') {
    return navigation
  }

  // Staff and other roles filter by permissions
  if (user.value.permissions?.length > 0) {
    return navigation.filter(item => {
      if (!item.permission) return true
      return user.value.permissions.includes(item.permission)
    })
  }

  // Safety Fallback: If still blank, show all to prevent inaccessible UI
  return navigation
})

const userDisplayRole = computed(() => {
  if (!user.value?.role) return 'Staff'
  if (typeof user.value.role === 'object') return user.value.role.name.replace('_', ' ').toUpperCase()
  if (user.value.role === 'super_admin') return 'SUPER ADMIN'
  return user.value.role.toString().length > 20 ? 'ADMIN' : user.value.role.replace('_', ' ').toUpperCase()
})

// Route → permission. Anything not listed requires only admin-panel access.
const routePermissions: Record<string, string> = {
  '/dashboard': 'view_dashboard',
  '/dashboard/packages': 'manage_packages',
  '/dashboard/agents': 'manage_agents',
  '/dashboard/tenants': 'manage_tenants',
  '/dashboard/users': 'manage_team',
  '/dashboard/bookings': 'view_bookings',
  '/dashboard/revenue': 'audit_revenue',
  '/dashboard/storage': 'manage_storage',
  '/dashboard/emails': 'manage_emails',
  '/dashboard/campaigns': 'manage_campaigns',
  '/dashboard/support': 'manage_support',
  '/dashboard/fraud': 'manage_fraud',
  '/dashboard/roles': 'manage_roles',
  '/dashboard/settings': 'manage_settings',
}

const isSuperAdmin = computed(() => {
  if (!user.value) return false
  const roleName = typeof user.value.role === 'object' ? user.value.role?.name : user.value.role
  return roleName === 'super_admin'
})

const hasPermission = (permission: string) => {
  if (isSuperAdmin.value) return true
  const perms = user.value?.permissions || []
  return perms.includes('all') || perms.includes(permission)
}

/**
 * A role may only open the screens it has permission for. Someone with just
 * `manage_packages` (Social Media Manager) is bounced to Packages if they land
 * on the dashboard or type another URL.
 */
watchEffect(() => {
  if (!user.value) return
  const match = Object.keys(routePermissions)
    .filter((path) => route.path === path || route.path.startsWith(`${path}/`))
    .sort((a, b) => b.length - a.length)[0]
  if (!match) return
  if (hasPermission(routePermissions[match])) return
  const fallback = filteredNavigation.value[0]?.href || '/dashboard'
  if (route.path !== fallback) router.replace(fallback)
})

const isActive = (href: string) => {
  if (href === '/dashboard') return route.path === '/dashboard'
  return route.path.startsWith(href)
}

const currentPageTitle = computed(() => {
  const item = navigation.find(n => isActive(n.href))
  return item ? item.name : 'Dashboard'
})
const handleLogoutConfirm = async () => {
  showLogoutModal.value = false
  await logout()
}
</script>

<style>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #e5e7eb;
  border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #d1d5db;
}
</style>
