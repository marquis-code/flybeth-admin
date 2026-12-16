<template>
  <div class="space-y-5 pb-10">
    <!-- Header -->
    <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 class="text-xl font-bold text-gray-900 sm:text-2xl">{{ activeType === 'all' ? 'Deals' : `${typeLabel(activeType)} deals` }}</h1>
        <p class="mt-1 text-sm text-gray-600">Create and publish flights, packages, hotels, cars, transfers, tours and cruises.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <UiBaseButton variant="outline" :loading="seedingSamples" @click="restoreSamples">
          Restore samples
        </UiBaseButton>
        <button
          type="button"
          class="rounded-xl px-3 py-2.5 text-xs font-bold text-gray-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
          :disabled="seedingSamples"
          @click="removeSamples"
        >Remove samples</button>
        <UiBaseButton variant="primary" @click="openCreate()">
          <PlusIcon class="mr-2 h-4 w-4" /> New deal
        </UiBaseButton>
      </div>
    </div>

    <!-- Create by type -->
    <div class="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
      <button
        v-for="type in dealTypes"
        :key="`create-${type.value}`"
        class="group rounded-xl border bg-white p-3 text-left transition hover:border-brand-blue/50 hover:shadow-sm"
        :class="activeType === type.value ? 'border-brand-blue ring-1 ring-brand-blue/20' : 'border-gray-200'"
        @click="startType(type.value)"
      >
        <div class="flex items-center justify-between">
          <span class="text-lg">{{ type.icon }}</span>
          <span class="text-[10px] font-bold text-gray-400">{{ typeCounts[type.value] ?? '·' }}</span>
        </div>
        <p class="mt-1.5 text-xs font-bold text-gray-800">{{ type.label }} deals</p>
        <p class="mt-0.5 text-[10px] font-bold text-brand-blue opacity-0 transition group-hover:opacity-100">+ Create</p>
      </button>
    </div>

    <!-- Type tabs -->
    <div class="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
      <button
        v-for="tab in typeTabs"
        :key="tab.value"
        class="shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition"
        :class="activeType === tab.value ? 'border-brand-blue bg-brand-blue text-white' : 'border-gray-200 bg-white text-gray-600 hover:border-brand-blue/40'"
        @click="setType(tab.value)"
      >{{ tab.label }}</button>
    </div>

    <!-- Summary -->
    <div class="grid grid-cols-3 gap-2 sm:gap-3">
      <div v-for="stat in stats" :key="stat.label" class="rounded-xl border border-gray-200 bg-white p-3">
        <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">{{ stat.label }}</p>
        <p class="mt-1 text-lg font-black text-gray-900">{{ stat.value }}</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="flex flex-col gap-2 sm:flex-row">
      <input v-model="filters.search" type="search" placeholder="Search deals…" class="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm sm:max-w-xs" @input="debouncedFetch" />
      <UiSelectMenu
        class="sm:w-40"
        :model-value="filters.status"
        :options="statusFilterOptions"
        @update:model-value="(v) => { filters.status = v; fetchDeals() }"
      />
      <UiSelectMenu
        class="sm:w-44"
        :model-value="filters.source"
        :options="sourceFilterOptions"
        @update:model-value="(v) => { filters.source = v; fetchDeals() }"
      />
    </div>

    <!-- List -->
    <div class="rounded-2xl border border-gray-200 bg-white">
      <div v-if="loading" class="py-16 text-center text-sm font-bold text-gray-400">Loading deals…</div>

      <template v-else>
        <!-- Mobile cards -->
        <div class="space-y-3 p-3 md:hidden">
          <article v-for="deal in deals" :key="`m-${deal._id}`" class="rounded-xl border border-gray-200 p-3.5">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="text-[10px] font-bold uppercase tracking-wider text-brand-blue">{{ typeLabel(deal.dealType) }}</p>
                <h3 class="mt-0.5 text-sm font-bold leading-snug text-gray-900">{{ deal.name }}</h3>
                <p class="mt-0.5 text-xs text-gray-500">{{ deal.destination || '—' }}<span v-if="deal.duration"> · {{ deal.duration }} nights</span></p>
              </div>
              <span class="shrink-0 rounded-full px-2 py-1 text-[10px] font-bold" :class="statusClass(deal)">{{ statusLabel(deal) }}</span>
            </div>
            <div class="mt-3 flex items-center justify-between">
              <span class="text-sm font-black text-gray-900">{{ money(deal.fromPrice || deal.totalPrice, deal.currency) }}</span>
              <div class="flex gap-1.5">
                <button class="rounded-lg bg-brand-green/10 px-2.5 py-1.5 text-[11px] font-bold text-brand-green" @click="openShare(deal)">Share</button>
                <button class="rounded-lg bg-brand-blue/10 px-2.5 py-1.5 text-[11px] font-bold text-brand-blue" @click="openEdit(deal)">Edit</button>
                <button class="rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-600" @click="removeDeal(deal)">Delete</button>
              </div>
            </div>
          </article>
          <p v-if="!deals.length" class="py-5 text-center text-sm text-gray-500">No deals yet. Create your first one.</p>
        </div>

        <!-- Desktop table -->
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full text-left text-sm">
            <thead class="bg-gray-50 text-[11px] uppercase tracking-wider text-gray-500">
              <tr>
                <th class="px-4 py-3">Deal</th>
                <th class="px-4 py-3">Type</th>
                <th class="px-4 py-3">Destination</th>
                <th class="px-4 py-3">From</th>
                <th class="px-4 py-3">Status</th>
                <th class="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="deal in deals" :key="deal._id" class="border-t border-gray-100 hover:bg-gray-50/60">
                <td class="px-4 py-3">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span v-if="deal.isFeatured" class="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">Featured</span>
                    <span class="rounded-full px-2 py-0.5 text-[10px] font-bold" :class="sourceClass(deal.source)">{{ sourceLabel(deal.source) }}</span>
                    <span v-if="deal.isSample" class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">Sample</span>
                  </div>
                  <span class="mt-1 block font-semibold text-gray-900">{{ deal.name }}</span>
                  <p class="text-xs text-gray-400">{{ deal.duration ? `${deal.duration} nights` : '' }}</p>
                </td>
                <td class="px-4 py-3"><span class="rounded-md bg-gray-100 px-2 py-1 text-[11px] font-bold text-gray-600">{{ typeLabel(deal.dealType) }}</span></td>
                <td class="px-4 py-3 text-gray-600">{{ deal.destination || '—' }}</td>
                <td class="px-4 py-3 font-bold text-gray-900">{{ money(deal.fromPrice || deal.totalPrice, deal.currency) }}</td>
                <td class="px-4 py-3"><span class="rounded-full px-2 py-1 text-[10px] font-bold" :class="statusClass(deal)">{{ statusLabel(deal) }}</span></td>
                <td class="px-4 py-3">
                  <div class="flex items-center justify-end gap-2 whitespace-nowrap">
                    <button class="font-bold text-brand-green hover:underline" @click="openShare(deal)">Share</button>
                    <button class="font-medium text-brand-blue hover:underline" @click="openEdit(deal)">Edit</button>
                    <button class="font-medium text-gray-500 hover:underline" @click="duplicateDeal(deal)">Duplicate</button>
                    <button class="font-medium text-red-600 hover:underline" @click="removeDeal(deal)">Delete</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!deals.length"><td colspan="6" class="px-4 py-12 text-center text-gray-500">No deals yet.</td></tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div v-if="meta.pages > 1" class="flex items-center justify-between border-t border-gray-100 px-4 py-3">
          <button class="text-xs font-bold text-gray-500 disabled:opacity-40" :disabled="meta.page <= 1" @click="changePage(meta.page - 1)">Previous</button>
          <span class="text-xs font-bold text-gray-400">Page {{ meta.page }} of {{ meta.pages }}</span>
          <button class="text-xs font-bold text-gray-500 disabled:opacity-40" :disabled="meta.page >= meta.pages" @click="changePage(meta.page + 1)">Next</button>
        </div>
      </template>
    </div>

    <!-- Builder -->
    <UiBaseModal :show="showBuilder" :title="editing ? 'Edit deal' : 'Create deal'" maxWidth="max-w-5xl" contentClass="px-4 py-4 sm:px-6" @close="closeBuilder">
      <div class="space-y-4">
        <!-- Stepper -->
        <div class="flex items-center gap-1.5">
          <button v-for="(step, index) in steps" :key="step" type="button" class="flex flex-1 items-center gap-1.5" @click="goStep(index + 1)">
            <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black" :class="currentStep >= index + 1 ? 'bg-brand-blue text-white' : 'bg-gray-100 text-gray-400'">{{ index + 1 }}</span>
            <span class="hidden text-[11px] font-bold sm:block" :class="currentStep >= index + 1 ? 'text-brand-blue' : 'text-gray-400'">{{ step }}</span>
            <span v-if="index < steps.length - 1" class="hidden h-px flex-1 bg-gray-200 sm:block" />
          </button>
        </div>

        <p v-if="formError" class="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{{ formError }}</p>

        <div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_290px]">
          <!-- ── Form column ─────────────────────────────────────────── -->
          <div class="min-w-0 space-y-4">
            <!-- Step 1: Basics -->
            <div v-if="currentStep === 1" class="space-y-3.5">
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-[190px_minmax(0,1fr)]">
                <UiSelectMenu v-model="form.dealType" :options="dealTypeOptions" label="Deal type" />
                <div>
                  <label class="mb-1 block text-xs font-bold text-gray-700">Title *</label>
                  <input v-model="form.name" maxlength="90" placeholder="e.g. Escape to Cape Town, South Africa" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
                </div>
              </div>

              <div>
                <label class="mb-1 block text-xs font-bold text-gray-700">Short summary</label>
                <input v-model="form.summary" maxlength="140" placeholder="One line shown on cards and link previews" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
              </div>

              <div>
                <label class="mb-1 block text-xs font-bold text-gray-700">Full description *</label>
                <textarea v-model="form.description" rows="3" placeholder="What makes this deal special…" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
              </div>

              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <UiCombobox label="Destination" :model-value="form.destination" :options="destinationOptions" placeholder="Pick or type a city" @update:model-value="onDestination" />
                <UiCombobox label="Country" :model-value="form.country" :options="countryOptions" placeholder="Country" @update:model-value="(v) => form.country = v" />
                <UiCombobox label="Departure city" :model-value="form.departureCity" :options="departureOptions" placeholder="Lagos" @update:model-value="(v) => form.departureCity = v" />
                <UiCombobox label="Supplier / partner" :model-value="form.supplier" :options="supplierOptions" placeholder="Pick or type" @update:model-value="(v) => form.supplier = v" />
              </div>

              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <UiSelectMenu v-model="form.source" :options="sourceOptions" label="Sold by" />
                  <p class="mt-1 text-[11px] text-gray-500">“Flybeth” = your own deal; Duffel/Amadeus/Partner mark third-party fulfilled deals.</p>
                </div>
              </div>
            </div>

            <!-- Step 2: Inclusions -->
            <div v-if="currentStep === 2" class="space-y-3.5">
              <div v-if="form.dealType === 'package'" class="rounded-xl border border-gray-200 p-3">
                <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-500">Package includes</label>
                <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <label v-for="component in components" :key="component.key" class="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm">
                    <input v-model="form.composition[component.key]" type="checkbox" class="h-4 w-4 rounded border-gray-300 text-brand-blue" />
                    {{ component.label }}
                  </label>
                </div>
                <div class="mt-2 flex flex-wrap gap-1.5">
                  <button v-for="preset in presets" :key="preset.label" type="button" class="rounded-full border border-gray-200 px-2.5 py-1 text-[11px] font-bold text-gray-600 hover:border-brand-blue/40 hover:text-brand-blue" @click="applyPreset(preset)">
                    {{ preset.label }}
                  </button>
                </div>
              </div>

              <div>
                <label class="mb-1 block text-xs font-bold text-gray-700">What's included</label>
                <div class="space-y-2">
                  <div v-for="(item, index) in form.inclusions" :key="`inc-${index}`" class="flex gap-2">
                    <input v-model="form.inclusions[index]" placeholder="e.g. 8 nights waterfront hotel" class="w-full rounded-lg border border-gray-200 bg-gray-50/50 p-2.5 text-sm" />
                    <button type="button" class="rounded-lg px-2 text-gray-400 hover:bg-gray-100 hover:text-red-600" @click="form.inclusions.splice(index, 1)">✕</button>
                  </div>
                </div>
                <div class="mt-2 flex flex-col gap-2 sm:flex-row">
                  <UiSelectMenu class="sm:w-72" :model-value="inclusionPick" :options="inclusionPickOptions" placeholder="Add a common inclusion…" @update:model-value="addPresetItem('inclusions', $event)" />
                  <button type="button" class="text-xs font-bold text-brand-blue" @click="form.inclusions.push('')">+ Custom</button>
                </div>
              </div>

              <div>
                <label class="mb-1 block text-xs font-bold text-gray-700">Not included</label>
                <div class="space-y-2">
                  <div v-for="(item, index) in form.exclusions" :key="`exc-${index}`" class="flex gap-2">
                    <input v-model="form.exclusions[index]" placeholder="e.g. Travel insurance" class="w-full rounded-lg border border-gray-200 bg-gray-50/50 p-2.5 text-sm" />
                    <button type="button" class="rounded-lg px-2 text-gray-400 hover:bg-gray-100 hover:text-red-600" @click="form.exclusions.splice(index, 1)">✕</button>
                  </div>
                </div>
                <div class="mt-2 flex flex-col gap-2 sm:flex-row">
                  <UiSelectMenu class="sm:w-72" :model-value="exclusionPick" :options="exclusionPickOptions" placeholder="Add a common exclusion…" @update:model-value="addPresetItem('exclusions', $event)" />
                  <button type="button" class="text-xs font-bold text-brand-blue" @click="form.exclusions.push('')">+ Custom</button>
                </div>
              </div>

              <div>
                <label class="mb-1 block text-xs font-bold text-gray-700">Terms & conditions</label>
                <textarea v-model="form.terms" rows="3" placeholder="Payment deadlines, cancellation policy…" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
              </div>
            </div>

            <!-- Step 3: Dates & pricing -->
            <div v-if="currentStep === 3" class="space-y-3.5">
              <div class="grid grid-cols-2 gap-3">
                <UiSelectMenu :model-value="form.duration" :options="nightOptions" label="Nights" @update:model-value="onNights" />
                <div>
                  <label class="mb-1 block text-xs font-bold text-gray-700">Days</label>
                  <input :value="form.days" type="number" disabled class="w-full rounded-xl border border-gray-200 bg-gray-100 p-3 text-sm text-gray-500" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="mb-1 block text-xs font-bold text-gray-700">Travel from</label>
                  <input v-model="form.validFrom" type="date" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
                </div>
                <div>
                  <label class="mb-1 block text-xs font-bold text-gray-700">Travel until</label>
                  <input v-model="form.validUntil" type="date" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="mb-1 block text-xs font-bold text-gray-700">Booking deadline</label>
                  <input v-model="form.bookingDeadline" type="date" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
                </div>
                <UiSelectMenu v-model="form.currency" :options="currencyOptions" label="Currency" />
              </div>

              <div>
                <div class="mb-1.5 flex items-center justify-between">
                  <label class="text-xs font-bold uppercase tracking-wider text-gray-500">Prices</label>
                  <span class="text-[11px] font-bold text-brand-blue">From {{ money(computedFrom, form.currency) }}</span>
                </div>
                <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div v-for="tier in tiers" :key="tier.key" class="flex items-center justify-between gap-2 rounded-lg border border-gray-200 px-3 py-2">
                    <span class="text-xs font-semibold text-gray-600">{{ tier.label }}</span>
                    <div class="flex items-center gap-1">
                      <span class="text-xs text-gray-400">{{ symbol(form.currency) }}</span>
                      <input v-model.number="form.priceTiers[tier.key]" type="number" min="0" class="w-24 rounded-md border border-gray-200 p-1.5 text-right text-sm" />
                    </div>
                  </div>
                </div>
                <p class="mt-1.5 text-[11px] text-gray-500">Leave a tier at 0 if you don't sell it. “From” uses the lowest positive price.</p>
              </div>

              <div>
                <div class="mb-1.5 flex items-center justify-between">
                  <label class="text-xs font-bold uppercase tracking-wider text-gray-500">Children's pricing</label>
                  <button type="button" class="text-xs font-bold text-brand-blue" @click="addChildBand">+ Add age band</button>
                </div>
                <div class="space-y-2">
                  <div v-for="(band, idx) in form.childPricing" :key="`band-${idx}`" class="grid grid-cols-12 items-center gap-2">
                    <input v-model="band.label" placeholder="Label (e.g. Child 2-11)" class="col-span-12 rounded-lg border border-gray-200 bg-gray-50/50 p-2 text-xs sm:col-span-4" />
                    <input v-model.number="band.minAge" type="number" min="0" max="17" placeholder="From age" class="col-span-4 rounded-lg border border-gray-200 bg-gray-50/50 p-2 text-xs sm:col-span-2" />
                    <input v-model.number="band.maxAge" type="number" min="0" max="17" placeholder="To age" class="col-span-4 rounded-lg border border-gray-200 bg-gray-50/50 p-2 text-xs sm:col-span-2" />
                    <div class="col-span-3 flex items-center gap-1 sm:col-span-3">
                      <input v-model.number="band.percent" type="number" min="0" max="100" class="w-full rounded-lg border border-gray-200 bg-gray-50/50 p-2 text-xs" />
                      <span class="text-xs text-gray-500">%</span>
                    </div>
                    <button type="button" class="col-span-1 text-gray-400 hover:text-red-600" @click="form.childPricing.splice(idx, 1)">✕</button>
                  </div>
                </div>
                <p class="mt-1.5 text-[11px] text-gray-500">Percent of the adult per-person fare (e.g. 75 = 25% off). Family prices are per package and ignore bands.</p>
              </div>

              <div class="rounded-xl border border-gray-200 p-3.5">
                <p class="mb-2.5 text-xs font-bold uppercase tracking-wider text-gray-500">Booking setup</p>
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="mb-1 block text-xs font-bold text-gray-700">Cabin baggage included</label>
                    <input v-model="form.baggage.cabin" placeholder="1 personal item + 1 carry-on bag" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-2.5 text-sm" />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs font-bold text-gray-700">Checked baggage included</label>
                    <input v-model="form.baggage.checked" placeholder="2 checked bags up to 23kg" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-2.5 text-sm" />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs font-bold text-gray-700">Extra bag price (per bag / traveller)</label>
                    <input v-model.number="form.baggage.extraBagPrice" type="number" min="0" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-2.5 text-sm" />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs font-bold text-gray-700">Max extra bags per traveller</label>
                    <UiSelectMenu v-model="form.baggage.maxExtraBags" :options="maxBagOptions" />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs font-bold text-gray-700">Seat selection</label>
                    <UiSelectMenu v-model="form.seatSelection.enabled" :options="enabledOptions" />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs font-bold text-gray-700">Seat price (per seat)</label>
                    <input v-model.number="form.seatSelection.price" type="number" min="0" :disabled="!form.seatSelection.enabled" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-2.5 text-sm disabled:bg-gray-100" />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs font-bold text-gray-700">Require date of birth</label>
                    <UiSelectMenu v-model="form.travellerRequirements.dob" :options="enabledOptions" />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs font-bold text-gray-700">Require gender</label>
                    <UiSelectMenu v-model="form.travellerRequirements.gender" :options="enabledOptions" />
                  </div>
                </div>
                <div class="mt-3">
                  <label class="mb-1 block text-xs font-bold text-gray-700">Cancellation policy</label>
                  <input v-model="form.cancellationPolicy" placeholder="Free cancellation up to 72 hours before travel" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-2.5 text-sm" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <UiSelectMenu v-model="form.discountPercentage" :options="discountOptions" label="Discount %" @update:model-value="(v) => form.discountPercentage = Number(v)" />
                <UiSelectMenu v-model="form.stars" :options="starOptions" label="Star rating" />
              </div>
            </div>

            <!-- Step 4: Media, contact, publish -->
            <div v-if="currentStep === 4" class="space-y-3.5">
              <div>
                <label class="mb-1 block text-xs font-bold text-gray-700">Images</label>
                <div class="flex flex-wrap gap-2">
                  <div v-for="(image, index) in form.images" :key="`img-${index}`" class="relative h-20 w-28 overflow-hidden rounded-lg border border-gray-200">
                    <img :src="image" alt="" class="h-full w-full object-cover" />
                    <button type="button" class="absolute right-1 top-1 rounded bg-black/60 px-1.5 text-[10px] font-bold text-white" @click="removeImage(index)">✕</button>
                  </div>
                  <label class="flex h-20 w-28 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 text-[11px] font-bold text-gray-500 hover:border-brand-blue">
                    <span v-if="!uploading">{{ form.images.length ? 'Add' : 'Upload' }}</span>
                    <span v-else>Uploading…</span>
                    <input type="file" accept="image/*" class="hidden" :disabled="uploading" @change="uploadImage" />
                  </label>
                </div>
                <input v-model="imageUrlInput" type="url" placeholder="…or paste an image URL and press Enter" class="mt-2 w-full rounded-xl border border-gray-200 bg-gray-50/50 p-2.5 text-sm" @keyup.enter="addImageUrl" />
              </div>

              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label class="mb-1 block text-xs font-bold text-gray-700">Contact phone</label>
                  <input v-model="form.contactPhone" placeholder="+234…" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
                </div>
                <div>
                  <label class="mb-1 block text-xs font-bold text-gray-700">Contact email</label>
                  <input v-model="form.contactEmail" type="email" placeholder="sales@flybeth.com" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
                </div>
              </div>

              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label class="mb-1 block text-xs font-bold text-gray-700">SEO title</label>
                  <input v-model="form.seoTitle" maxlength="70" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
                </div>
                <div>
                  <label class="mb-1 block text-xs font-bold text-gray-700">SEO description</label>
                  <input v-model="form.seoDescription" maxlength="160" class="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-sm" />
                </div>
              </div>

              <div class="space-y-2 rounded-xl border border-gray-200 p-3">
                <label class="flex items-center justify-between text-sm font-semibold text-gray-700">
                  Featured on the homepage
                  <input v-model="form.isFeatured" type="checkbox" class="h-4 w-4 rounded border-gray-300 text-brand-blue" />
                </label>
                <label class="flex items-center justify-between text-sm font-semibold text-gray-700">
                  Publish now
                  <input v-model="form.isPublished" type="checkbox" class="h-4 w-4 rounded border-gray-300 text-brand-blue" />
                </label>
              </div>
            </div>
          </div>

          <!-- ── Live preview column ─────────────────────────────────── -->
          <aside class="hidden lg:block">
            <div class="sticky top-4 space-y-3">
              <div class="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                <div class="relative h-36 bg-gray-100">
                  <img v-if="form.images[0]" :src="form.images[0]" alt="" class="h-full w-full object-cover" />
                  <span class="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-brand-blue">{{ typeLabel(form.dealType) }}</span>
                  <span v-if="form.discountPercentage > 0" class="absolute right-2 top-2 rounded-full bg-[#EB4405] px-2 py-0.5 text-[10px] font-bold text-white">{{ form.discountPercentage }}% off</span>
                </div>
                <div class="p-3.5">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">{{ form.destination || 'Destination' }}<span v-if="form.duration"> · {{ form.duration }} nights</span></p>
                  <p class="mt-0.5 truncate text-sm font-black text-gray-900">{{ form.name || 'Untitled deal' }}</p>
                  <p class="mt-1 line-clamp-2 text-[11px] leading-relaxed text-gray-500">{{ form.summary || form.description || 'Your deal description preview…' }}</p>
                  <div class="mt-3 flex items-end justify-between">
                    <div>
                      <p class="text-[9px] uppercase tracking-wider text-gray-400">From</p>
                      <p class="text-sm font-black text-gray-900">{{ money(computedFrom, form.currency) }}</p>
                    </div>
                    <span class="text-[11px] font-bold text-brand-blue">View →</span>
                  </div>
                </div>
              </div>

              <div class="rounded-2xl border border-gray-200 bg-white p-3.5 text-[11px]">
                <p class="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">At a glance</p>
                <ul class="space-y-1.5 text-gray-600">
                  <li class="flex justify-between"><span>Type</span><span class="font-bold text-gray-800">{{ typeLabel(form.dealType) }}</span></li>
                  <li class="flex justify-between"><span>Sold by</span><span class="font-bold text-gray-800">{{ sourceLabel(form.source) }}</span></li>
                  <li class="flex justify-between"><span>Pricing tiers</span><span class="font-bold text-gray-800">{{ soldTierCount }}</span></li>
                  <li class="flex justify-between"><span>Images</span><span class="font-bold text-gray-800">{{ form.images.length }}</span></li>
                  <li class="flex justify-between"><span>Status</span><span class="font-bold" :class="form.isPublished ? 'text-emerald-600' : 'text-amber-600'">{{ form.isPublished ? 'Published' : 'Draft' }}</span></li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <template #footer>
        <div class="flex w-full items-center justify-between gap-2">
          <UiBaseButton variant="outline" :disabled="currentStep === 1" @click="currentStep--">Back</UiBaseButton>
          <div class="flex gap-2">
            <UiBaseButton v-if="currentStep < 4" variant="primary" @click="nextStep">Next</UiBaseButton>
            <template v-else>
              <UiBaseButton variant="outline" :loading="saving" @click="save(false)">Save draft</UiBaseButton>
              <UiBaseButton variant="primary" :loading="saving" @click="save(true)">Publish</UiBaseButton>
            </template>
          </div>
        </div>
      </template>
    </UiBaseModal>

    <!-- Share -->
    <UiBaseModal :show="showShare" title="Share this deal" maxWidth="max-w-xl" contentClass="px-4 py-4" @close="showShare = false">
      <div v-if="shareLoading" class="py-6 text-center text-sm font-bold text-gray-400">Preparing share content…</div>
      <div v-else-if="share" class="space-y-4">
        <div class="relative">
          <img v-if="share.image" :src="share.image" alt="" class="h-36 w-full rounded-xl object-cover" />
          <label class="absolute bottom-2 right-2 cursor-pointer rounded-lg bg-white/95 px-3 py-1.5 text-[11px] font-bold text-gray-800 shadow-sm">
            {{ replacingImage ? 'Uploading…' : 'Upload new image' }}
            <input type="file" accept="image/*" class="hidden" :disabled="replacingImage" @change="replaceShareImage" />
          </label>
        </div>
        <div>
          <p class="mb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Public link</p>
          <div class="flex gap-2">
            <input :value="share.url" readonly class="min-w-0 flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs" />
            <button class="rounded-lg bg-brand-blue px-3 py-2 text-xs font-bold text-white" @click="copyText(share.url, 'Link copied')">Copy</button>
          </div>
        </div>
        <div>
          <p class="mb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Caption</p>
          <PackageCaptionEditor v-model="share.caption" :original="shareCaptionOriginal" :hashtags="share.hashtags" :share-url="share.url" :image="share.image" />
        </div>
        <div>
          <p class="mb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Post to</p>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button v-for="platform in sharePlatforms" :key="platform.key" class="rounded-lg border border-gray-200 px-2 py-2 text-xs font-bold text-gray-700 hover:border-brand-blue hover:text-brand-blue" @click="openPlatform(platform)">{{ platform.label }}</button>
            <a href="https://www.instagram.com" target="_blank" rel="noopener" class="rounded-lg border border-gray-200 px-2 py-2 text-center text-xs font-bold text-gray-700 hover:border-pink-500 hover:text-pink-600">Instagram</a>
          </div>
          <p class="mt-1.5 text-[11px] leading-relaxed text-gray-500">Instagram has no web share link — copy the caption and download the image, then post it.</p>
        </div>
      </div>
    </UiBaseModal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { PlusIcon } from '@heroicons/vue/24/outline'
import { packagesApi } from '@/api_factory/modules/packages'
import { adminApiFactory } from '@/api_factory/modules/admin'
import { useCustomToast } from '@/composables/core/useCustomToast'

definePageMeta({ layout: 'admin' })

const { showToast } = useCustomToast()
const route = useRoute()
const router = useRouter()

const dealTypes = [
  { value: 'package', label: 'Package', icon: '🧳' },
  { value: 'flight', label: 'Flight', icon: '✈️' },
  { value: 'hotel', label: 'Hotel', icon: '🏨' },
  { value: 'car', label: 'Car rental', icon: '🚗' },
  { value: 'transfer', label: 'Transfer', icon: '🚐' },
  { value: 'activity', label: 'Tour', icon: '🎟️' },
  { value: 'cruise', label: 'Cruise', icon: '🛳️' },
]

const typeTabs = [{ value: 'all', label: 'All' }, ...dealTypes.map((t) => ({ value: t.value, label: t.label }))]

const components = [
  { key: 'flight', label: 'Flight' },
  { key: 'hotel', label: 'Hotel' },
  { key: 'visa', label: 'Visa' },
  { key: 'transfers', label: 'Transfers' },
  { key: 'tours', label: 'Tours' },
  { key: 'car', label: 'Car' },
]

const presets = [
  { label: 'Flight + Hotel', set: { flight: true, hotel: true } },
  { label: 'Flight + Hotel + Visa', set: { flight: true, hotel: true, visa: true } },
  { label: 'Flight + Hotel + Transfers', set: { flight: true, hotel: true, transfers: true } },
  { label: 'Flight + Hotel + Tours + Transfers', set: { flight: true, hotel: true, tours: true, transfers: true } },
  { label: 'Flight + Hotel + Tours + Visa + Transfers', set: { flight: true, hotel: true, tours: true, visa: true, transfers: true } },
  { label: 'Flight + Hotel + Car', set: { flight: true, hotel: true, car: true } },
]

const tiers = [
  { key: 'single', label: 'Per person (single)' },
  { key: 'sharing', label: 'Per person sharing (double)' },
  { key: 'family3', label: 'Family of 3' },
  { key: 'family4', label: 'Family of 4' },
  { key: 'family5', label: 'Family of 5' },
  { key: 'family6', label: 'Family of 6' },
  { key: 'family8', label: 'Family of 8' },
]

const dealTypeOptions = dealTypes.map((t) => ({
  value: t.value,
  label: `${t.icon} ${t.label.charAt(0).toUpperCase() + t.label.slice(1)} deal`,
}))

const destinationOptions = [
  'Cape Town', 'Johannesburg', 'Durban', 'London', 'Dubai', 'Abu Dhabi', 'Doha', 'Paris', 'Rome',
  'Barcelona', 'Amsterdam', 'Istanbul', 'Cairo', 'Nairobi', 'Mombasa', 'Accra', 'Lagos', 'Abuja',
  'Port Harcourt', 'Kigali', 'Zanzibar', 'Marrakech', 'Maldives', 'Bali', 'Bangkok', 'Singapore',
  'Tokyo', 'New York', 'Los Angeles', 'Miami', 'Orlando', 'Toronto', 'Mexico City', 'Rio de Janeiro',
  'Seychelles', 'Mauritius',
]

const destinationCountries: Record<string, string> = {
  'Cape Town': 'South Africa', Johannesburg: 'South Africa', Durban: 'South Africa',
  London: 'United Kingdom', Dubai: 'United Arab Emirates', 'Abu Dhabi': 'United Arab Emirates',
  Doha: 'Qatar', Paris: 'France', Rome: 'Italy', Barcelona: 'Spain', Amsterdam: 'Netherlands',
  Istanbul: 'Türkiye', Cairo: 'Egypt', Nairobi: 'Kenya', Mombasa: 'Kenya', Accra: 'Ghana',
  Lagos: 'Nigeria', Abuja: 'Nigeria', 'Port Harcourt': 'Nigeria', Kigali: 'Rwanda',
  Zanzibar: 'Tanzania', Marrakech: 'Morocco', Maldives: 'Maldives', Bali: 'Indonesia',
  Bangkok: 'Thailand', Singapore: 'Singapore', Tokyo: 'Japan', 'New York': 'United States',
  'Los Angeles': 'United States', Miami: 'United States', Orlando: 'United States',
  Toronto: 'Canada', 'Mexico City': 'Mexico', 'Rio de Janeiro': 'Brazil',
  Seychelles: 'Seychelles', Mauritius: 'Mauritius',
}

const countryOptions = [
  'South Africa', 'United Kingdom', 'United Arab Emirates', 'Qatar', 'France', 'Italy', 'Spain',
  'Netherlands', 'Türkiye', 'Egypt', 'Kenya', 'Ghana', 'Nigeria', 'Rwanda', 'Tanzania', 'Morocco',
  'Maldives', 'Indonesia', 'Thailand', 'Singapore', 'Japan', 'United States', 'Canada', 'Mexico',
  'Brazil', 'Seychelles', 'Mauritius',
]

const departureOptions = [
  'Lagos', 'Abuja', 'Port Harcourt', 'Kano', 'Ibadan', 'Enugu', 'Benin City', 'London', 'Dubai',
  'Doha', 'Accra', 'Nairobi', 'Johannesburg', 'Cairo', 'Addis Ababa', 'Istanbul', 'Amsterdam',
  'Paris', 'Frankfurt', 'New York', 'Toronto',
]

const supplierOptions = [
  'Flybeth', 'Duffel', 'Amadeus', 'Hotelbeds', 'Agoda', 'Expedia Partner Solutions',
  'Booking.com', 'Qatar Airways', 'Emirates', 'British Airways', 'Kenya Airways',
  'Royal Air Maroc', 'Air Peace', 'Other',
]

const nightOptions = Array.from({ length: 30 }, (_, i) => ({
  value: i + 1,
  label: `${i + 1} night${i ? 's' : ''}`,
}))

const maxBagOptions = [0, 1, 2, 3, 4, 5].map((n) => ({ value: n, label: `${n} bag${n === 1 ? '' : 's'}` }))
const enabledOptions = [
  { value: true, label: 'Enabled' },
  { value: false, label: 'Disabled' },
]
const discountOptions = [0, 5, 10, 15, 20, 25, 30, 40, 50].map((v) => ({
  value: v,
  label: v === 0 ? 'No discount' : `${v}% off`,
}))

const inclusionPick = ref('')
const exclusionPick = ref('')

const inclusionPresets = [
  'Return flights', 'Airport transfers', 'Hotel accommodation', 'Daily breakfast',
  'Visa assistance', 'Travel insurance', 'Tour guide', 'Welcome dinner', 'Airport taxes', 'All meals',
]
const exclusionPresets = [
  'Travel insurance', 'Visa fees', 'Personal expenses', 'Optional tours',
  'Meals not mentioned', 'Tips & gratuities', 'Airport taxes', 'Peak season supplement',
]

const inclusionPickOptions = computed(() =>
  inclusionPresets
    .filter((item) => !form.value.inclusions.includes(item))
    .map((item) => ({ value: item, label: item })),
)
const exclusionPickOptions = computed(() =>
  exclusionPresets
    .filter((item) => !form.value.exclusions.includes(item))
    .map((item) => ({ value: item, label: item })),
)

const addPresetItem = (field: 'inclusions' | 'exclusions', value: string) => {
  if (value && !form.value[field].includes(value)) form.value[field].push(value)
  if (field === 'inclusions') inclusionPick.value = ''
  else exclusionPick.value = ''
}

const onDestination = (value: string) => {
  form.value.destination = value
  const country = destinationCountries[String(value || '').trim()]
  if (country) form.value.country = country
}

const onNights = (value: any) => {
  const nights = Number(value) || 1
  form.value.duration = nights
  form.value.days = nights + 1
}

const soldTierCount = computed(
  () => Object.values(form.value.priceTiers || {}).filter((value: any) => Number(value) > 0).length,
)

const currencies = ['USD', 'NGN', 'GBP', 'EUR']
const currencyOptions = currencies.map((c) => ({ label: c, value: c }))
const starOptions = [1, 2, 3, 4, 5].map((n) => ({ label: `${n} star${n > 1 ? 's' : ''}`, value: n }))
const sourceFilterOptions = [
  { label: 'All sources', value: 'all' },
  { label: 'Flybeth (own deals)', value: 'business' },
  { label: 'Duffel', value: 'duffel' },
  { label: 'Amadeus', value: 'amadeus' },
  { label: 'Partner', value: 'partner' },
]
const sourceOptions = sourceFilterOptions.filter((o) => o.value !== 'all')
const sourceLabel = (value?: string) =>
  ({ business: 'Flybeth', duffel: 'Duffel', amadeus: 'Amadeus', partner: 'Partner' } as Record<string, string>)[String(value || 'business')] || 'Flybeth'
const sourceClass = (value?: string) =>
  String(value || 'business') === 'business'
    ? 'bg-emerald-50 text-emerald-700'
    : 'bg-violet-50 text-violet-700'

const statusFilterOptions = [
  { label: 'All statuses', value: 'all' },
  { label: 'Published', value: 'published' },
  { label: 'Drafts', value: 'draft' },
]
const sharePlatforms = [
  { key: 'facebook', label: 'Facebook' }, { key: 'x', label: 'X' },
  { key: 'whatsapp', label: 'WhatsApp' }, { key: 'linkedin', label: 'LinkedIn' },
  { key: 'telegram', label: 'Telegram' }, { key: 'pinterest', label: 'Pinterest' },
  { key: 'email', label: 'Email' },
]

const activeType = ref('all')
const typeCounts = ref<Record<string, number>>({})
const filters = reactive({ search: '', status: 'all', source: 'all' })
const deals = ref<any[]>([])
const meta = reactive({ total: 0, page: 1, pages: 1 })
const loading = ref(false)

const showBuilder = ref(false)
const editing = ref<any>(null)
const currentStep = ref(1)
const saving = ref(false)
const uploading = ref(false)
const formError = ref('')
const steps = ['Basics', 'Includes', 'Dates & prices', 'Media & publish']

const imageUrlInput = ref('')

const blankForm = () => ({
  dealType: 'package',
  name: '', summary: '', description: '',
  destination: '', country: '', departureCity: '', supplier: '',
  composition: { flight: true, hotel: true, visa: false, transfers: false, tours: false, car: false },
  inclusions: [''], exclusions: [], highlights: [], terms: '',
  duration: 1, days: 2, stars: 4,
  validFrom: '', validUntil: '', bookingDeadline: '',
  currency: 'USD',
  priceTiers: { single: 0, sharing: 0, family3: 0, family4: 0, family5: 0, family6: 0, family8: 0 },
  discountPercentage: 0,
  childPricing: [
    { minAge: 0, maxAge: 1, label: 'Infant (0-1)', percent: 10 },
    { minAge: 2, maxAge: 11, label: 'Child (2-11)', percent: 75 },
  ],
  images: [],
  contactPhone: '', contactEmail: '',
  seoTitle: '', seoDescription: '',
  isFeatured: false, isPublished: false,
  source: 'business',
  baggage: { cabin: '1 personal item + 1 carry-on bag', checked: '2 checked bags up to 23kg', extraBagPrice: 35, maxExtraBags: 3 },
  cancellationPolicy: 'Free cancellation up to 72 hours before travel',
  seatSelection: { enabled: false, price: 0 },
  travellerRequirements: { dob: true, gender: false },
})

const form = ref<any>(blankForm())

const symbol = (currency: string) =>
  currency === 'NGN' ? '₦' : currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : '$'

const money = (value: any, currency = 'USD') =>
  `${symbol(currency)}${Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`

const computedFrom = computed(() => {
  const values = Object.values(form.value.priceTiers || {}).map((v: any) => Number(v) || 0).filter((v) => v > 0)
  const cheapest = values.length ? Math.min(...values) : 0
  const discount = Number(form.value.discountPercentage) || 0
  return Math.round(cheapest * (1 - discount / 100))
})

const stats = computed(() => [
  { label: 'Total', value: meta.total },
  { label: 'Published', value: deals.value.filter((d) => d.isPublished).length },
  { label: 'Drafts', value: deals.value.filter((d) => !d.isPublished).length },
])

const typeLabel = (value: string) => dealTypes.find((t) => t.value === value)?.label || 'Deal'
const statusLabel = (deal: any) => (deal.isPublished ? 'Published' : 'Draft')
const statusClass = (deal: any) => (deal.isPublished ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600')

const fetchDeals = async () => {
  loading.value = true
  try {
    const res: any = await packagesApi.getAdminList({
      type: activeType.value,
      status: filters.status,
      source: filters.source,
      search: filters.search,
      page: meta.page,
      limit: 20,
    })
    const payload = res?.data?.data ?? res?.data ?? {}
    deals.value = payload.items || []
    meta.total = payload.total || 0
    meta.pages = payload.pages || 1
  } catch (error: any) {
    showToast({ title: 'Could not load deals', message: error?.message || 'Try again', toastType: 'error' })
  } finally {
    loading.value = false
  }
}

let searchTimer: any
const debouncedFetch = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { meta.page = 1; fetchDeals() }, 350)
}

const setType = (type: string) => {
  activeType.value = type
  meta.page = 1
  router.replace({ query: type === 'all' ? {} : { type } }).catch(() => {})
  fetchDeals()
}

watch(
  () => route.query.type,
  (value) => {
    const next = String(value || '')
    if (next && !dealTypes.some((t) => t.value === next)) return
    const target = next || 'all'
    if (activeType.value === target) return
    activeType.value = target
    meta.page = 1
    fetchDeals()
  },
)
const changePage = (page: number) => { meta.page = page; fetchDeals() }

const seedingSamples = ref(false)
const activeScope = () => (activeType.value === 'all' ? undefined : activeType.value)
const scopeLabel = () => (activeType.value === 'all' ? 'all categories' : typeLabel(activeType.value))

const restoreSamples = async () => {
  seedingSamples.value = true
  try {
    const res: any = await packagesApi.seedSamples(activeScope())
    const payload = res?.data?.data ?? res?.data ?? {}
    showToast({
      title: 'Sample deals restored',
      message: `${payload.inserted ?? 0} added for ${scopeLabel()}`,
      toastType: 'success',
    })
    await fetchDeals()
    await fetchTypeCounts()
  } catch (error: any) {
    showToast({ title: 'Restore failed', message: error?.response?.data?.message || error?.message || '', toastType: 'error' })
  } finally {
    seedingSamples.value = false
  }
}

const removeSamples = async () => {
  if (!confirm(`Remove the shipped sample deals for ${scopeLabel()}? Deals you created yourself are not touched.`)) return
  seedingSamples.value = true
  try {
    const res: any = await packagesApi.removeSamples(activeScope())
    const payload = res?.data?.data ?? res?.data ?? {}
    showToast({ title: 'Samples removed', message: `${payload.removed ?? 0} removed`, toastType: 'success' })
    await fetchDeals()
    await fetchTypeCounts()
  } catch (error: any) {
    showToast({ title: 'Remove failed', message: error?.response?.data?.message || error?.message || '', toastType: 'error' })
  } finally {
    seedingSamples.value = false
  }
}

const fetchTypeCounts = async () => {
  try {
    const results = await Promise.all(
      dealTypes.map(async (t) => {
        const res: any = await packagesApi.getAdminList({ type: t.value, limit: 1 })
        const payload = res?.data?.data ?? res?.data ?? {}
        return [t.value, Number(payload.total) || 0] as const
      }),
    )
    typeCounts.value = Object.fromEntries(results)
  } catch { /* counts are advisory */ }
}

/** Jump straight into creating a specific type (from the type cards or sidebar). */
const startType = (type: string) => {
  setType(type)
  openCreate(type)
}

const openCreate = (type?: string) => {
  editing.value = null
  form.value = blankForm()
  if (type) form.value.dealType = type
  currentStep.value = 1
  formError.value = ''
  showBuilder.value = true
}

const openEdit = (deal: any) => {
  editing.value = deal
  form.value = {
    ...blankForm(),
    ...deal,
    composition: { ...blankForm().composition, ...(deal.composition || {}) },
    childPricing: Array.isArray(deal.childPricing) && deal.childPricing.length ? deal.childPricing.map((b: any) => ({ ...b })) : blankForm().childPricing,
    baggage: { ...blankForm().baggage, ...(deal.baggage || {}) },
    seatSelection: { ...blankForm().seatSelection, ...(deal.seatSelection || {}) },
    travellerRequirements: { ...blankForm().travellerRequirements, ...(deal.travellerRequirements || {}) },
    priceTiers: { ...blankForm().priceTiers, ...(deal.priceTiers || {}) },
    inclusions: (deal.inclusions || []).length ? [...deal.inclusions] : [''],
    exclusions: [...(deal.exclusions || [])],
    images: [...(deal.images || [])],
    validFrom: deal.validFrom ? String(deal.validFrom).slice(0, 10) : '',
    validUntil: deal.validUntil ? String(deal.validUntil).slice(0, 10) : '',
    bookingDeadline: deal.bookingDeadline ? String(deal.bookingDeadline).slice(0, 10) : '',
  }
  currentStep.value = 1
  formError.value = ''
  showBuilder.value = true
}

const closeBuilder = () => { showBuilder.value = false }

const applyPreset = (preset: any) => {
  form.value.composition = { flight: false, hotel: false, visa: false, transfers: false, tours: false, car: false, ...preset.set }
}

const goStep = (step: number) => {
  if (step <= currentStep.value) currentStep.value = step
}

const validateStep = () => {
  const f = form.value
  if (currentStep.value === 1) {
    if (!f.name.trim()) return 'Give the deal a title'
    if (!f.description.trim()) return 'Add a description'
    if (!f.destination || !String(f.destination).trim()) return 'Choose a destination'
  }
  if (currentStep.value === 3) {
    const hasPrice = Object.values(f.priceTiers || {}).some((v: any) => Number(v) > 0)
    if (!hasPrice) return 'Set at least one price'
    if (f.validFrom && f.validUntil && new Date(f.validUntil) < new Date(f.validFrom)) return 'Travel end date is before the start date'
  }
  return ''
}

const nextStep = () => {
  const error = validateStep()
  if (error) { formError.value = error; return }
  formError.value = ''
  currentStep.value = Math.min(4, currentStep.value + 1)
}

const uploadImage = async (event: any) => {
  const file = event.target.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('folder', 'deals')
    const res: any = await adminApiFactory.uploadFile(formData)
    const url = res?.data?.data?.url || res?.data?.url || res?.data
    if (url && typeof url === 'string') form.value.images.push(url)
    else throw new Error('Upload failed')
  } catch (error: any) {
    showToast({ title: 'Upload failed', message: error?.message || 'Try a smaller image', toastType: 'error' })
  } finally {
    uploading.value = false
    event.target.value = ''
  }
}

const addChildBand = () => {
  form.value.childPricing.push({ minAge: 0, maxAge: 17, label: '', percent: 75 })
}

const addImageUrl = () => {
  const url = imageUrlInput.value.trim()
  if (!url) return
  form.value.images.push(url)
  imageUrlInput.value = ''
}

const removeImage = (index: number) => form.value.images.splice(index, 1)

const save = async (publish: boolean) => {
  const error = validateStep()
  if (error) { formError.value = error; return }
  if (publish && !form.value.images.filter(Boolean).length) {
    formError.value = 'Add at least one image before publishing'
    currentStep.value = 4
    return
  }

  saving.value = true
  formError.value = ''
  const payload = {
    ...form.value,
    isPublished: publish ? true : form.value.isPublished,
    inclusions: form.value.inclusions.filter((i: string) => i.trim()),
    exclusions: form.value.exclusions.filter((i: string) => i.trim()),
    images: form.value.images.filter(Boolean),
  }

  try {
    if (editing.value) await packagesApi.update(editing.value._id, payload)
    else await packagesApi.create(payload)
    showToast({ title: publish ? 'Deal published' : 'Draft saved', message: '', toastType: 'success' })
    showBuilder.value = false
    await fetchDeals()
    await fetchTypeCounts()
  } catch (error: any) {
    const message = error?.response?.data?.message
    formError.value = Array.isArray(message) ? message.join(' · ') : (message || 'Could not save the deal')
  } finally {
    saving.value = false
  }
}

const duplicateDeal = async (deal: any) => {
  try {
    await packagesApi.duplicate(deal._id)
    showToast({ title: 'Duplicated', message: 'Saved as a draft', toastType: 'success' })
    await fetchDeals()
  } catch (error: any) {
    showToast({ title: 'Could not duplicate', message: error?.message || '', toastType: 'error' })
  }
}

const removeDeal = async (deal: any) => {
  if (!confirm(`Delete "${deal.name}"? This cannot be undone.`)) return
  try {
    await packagesApi.remove(deal._id)
    showToast({ title: 'Deal deleted', message: '', toastType: 'success' })
    await fetchDeals()
  } catch (error: any) {
    showToast({ title: 'Delete failed', message: error?.message || '', toastType: 'error' })
  }
}

/* ── Sharing ─────────────────────────────────────────────── */
const showShare = ref(false)
const shareLoading = ref(false)
const share = ref<any>(null)
const shareCaptionOriginal = ref('')
const replacingImage = ref(false)
const sharePackageId = ref('')

const platformLinks = computed(() => {
  if (!share.value) return {} as Record<string, string>
  const url = share.value.url || ''
  const caption = share.value.caption || ''
  const title = share.value.title || ''
  const encodedUrl = encodeURIComponent(url)
  const encodedCaption = encodeURIComponent(caption)
  return {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}&url=${encodedUrl}`,
    whatsapp: `https://wa.me/?text=${encodedCaption}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(title)}`,
    pinterest: `https://pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodeURIComponent(title)}`,
    email: `mailto:?subject=${encodeURIComponent(title)}&body=${encodedCaption}`,
  }
})

const openShare = async (deal: any) => {
  showShare.value = true
  sharePackageId.value = deal._id
  shareLoading.value = true
  share.value = null
  try {
    const res: any = await packagesApi.getShare(deal._id)
    share.value = res?.data?.data ?? res?.data ?? null
    shareCaptionOriginal.value = share.value?.caption || ''
  } catch (error: any) {
    showToast({ title: 'Share failed', message: error?.message || '', toastType: 'error' })
  } finally {
    shareLoading.value = false
  }
}

const openPlatform = (platform: any) => {
  const url = platformLinks.value[platform.key]
  if (url) window.open(url, '_blank', 'noopener,noreferrer')
}

const copyText = async (text: string, message: string) => {
  try { await navigator.clipboard.writeText(text); showToast({ title: message, message: '', toastType: 'success' }) }
  catch { showToast({ title: 'Copy failed', message: '', toastType: 'error' }) }
}

const replaceShareImage = async (event: any) => {
  const file = event.target.files?.[0]
  if (!file || !share.value) return
  replacingImage.value = true
  try {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('folder', 'deals')
    const uploaded: any = await adminApiFactory.uploadFile(formData)
    const url = uploaded?.data?.data?.url || uploaded?.data?.url || uploaded?.data
    if (!url || typeof url !== 'string') throw new Error('Upload failed')
    await packagesApi.update(sharePackageId.value, { images: [url, ...(share.value.images || []).slice(1)] })
    share.value.image = url
    await fetchDeals()
    showToast({ title: 'Image updated', message: '', toastType: 'success' })
  } catch (error: any) {
    showToast({ title: 'Upload failed', message: error?.message || '', toastType: 'error' })
  } finally {
    replacingImage.value = false
    event.target.value = ''
  }
}

onMounted(() => {
  const queryType = String(route.query.type || '')
  if (dealTypes.some((t) => t.value === queryType)) activeType.value = queryType
  fetchDeals()
  fetchTypeCounts()
})
</script>
