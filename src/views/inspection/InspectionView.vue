<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { fetchInspections, rectifyInspection } from '@/composables/useApi'
import { ALERT_TYPE_LABELS, RECTIFY_LABELS, SEVERITY_LABELS, type InspectionAlert } from '@/types'
import { useAuthStore } from '@/stores/auth'
import PageHeader from '@/components/layout/PageHeader.vue'

const auth = useAuthStore()
const loading = ref(false)
const rows = ref<InspectionAlert[]>([])
const aiOn = ref(true)
const active = ref<InspectionAlert | null>(null)
const remark = ref('')
const submitting = ref(false)
const filters = reactive({ type: '', status: '', severity: '' })

const canRectify = computed(() =>
  ['ROLE_SUPER_ADMIN', 'ROLE_EFFICIENCY_SUPERVISOR', 'ROLE_STATION_DIRECTOR'].includes(auth.role),
)

async function load() {
  loading.value = true
  try {
    const res = await fetchInspections({ ...filters })
    rows.value = res.data
    aiOn.value = res.ai_enabled
  } finally {
    loading.value = false
  }
}

function open(row: InspectionAlert) {
  active.value = row
  remark.value = row.rectification_remark || ''
}

async function submit(close = false) {
  if (!active.value) return
  submitting.value = true
  try {
    await rectifyInspection(active.value.id, remark.value, close ? 'VERIFIED_CLOSED' : 'RECTIFYING')
    active.value = null
    await load()
  } catch (e) {
    window.alert(e instanceof Error ? e.message : '提交失败')
  } finally {
    submitting.value = false
  }
}

function snapFallback(ev: Event) {
  const el = ev.target as HTMLImageElement
  el.src =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect fill="#0f1c3f" width="100%" height="100%"/><text x="50%" y="50%" fill="#93c5fd" font-size="18" text-anchor="middle">AI 抓拍回放</text></svg>`,
    )
}

onMounted(load)
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      title="AI 智能巡检与作风异常督办"
      subtitle="空岗脱岗、排队拥堵、玩手机行为抓拍；差评即时核实工单并限期整改"
    />

    <div class="flex flex-wrap items-center gap-3">
      <span class="badge-blue">视频 AI 巡检：{{ aiOn ? '已启用' : '已关闭' }}</span>
      <select v-model="filters.type" class="input-dark !mt-0 w-40" @change="load">
        <option value="">全部类型</option>
        <option v-for="(lab, k) in ALERT_TYPE_LABELS" :key="k" :value="k">{{ lab }}</option>
      </select>
      <select v-model="filters.status" class="input-dark !mt-0 w-36" @change="load">
        <option value="">全部流转</option>
        <option v-for="(lab, k) in RECTIFY_LABELS" :key="k" :value="k">{{ lab }}</option>
      </select>
      <select v-model="filters.severity" class="input-dark !mt-0 w-32" @change="load">
        <option value="">全部等级</option>
        <option v-for="(lab, k) in SEVERITY_LABELS" :key="k" :value="k">{{ lab }}</option>
      </select>
    </div>

    <section class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <article v-for="row in rows" :key="row.id" class="panel overflow-hidden">
        <div class="relative h-40 bg-gov-950">
          <img :src="row.snapshot_url || ''" alt="巡检抓拍" class="h-full w-full object-cover" @error="snapFallback" />
          <span
            class="absolute left-2 top-2"
            :class="row.severity === 'CRITICAL' || row.severity === 'HIGH' ? 'badge-red' : 'badge-yellow'"
          >
            {{ SEVERITY_LABELS[row.severity] || row.severity }}
          </span>
        </div>
        <div class="space-y-2 p-4">
          <p class="text-sm font-medium text-slate-100">
            {{ ALERT_TYPE_LABELS[row.alert_type] || row.alert_type }} · {{ row.station_name }}
          </p>
          <p class="text-xs text-slate-400">{{ row.window_no || '大厅全景' }} · {{ row.created_at }}</p>
          <p class="text-xs leading-relaxed text-slate-300">{{ row.description }}</p>
          <div class="flex items-center justify-between">
            <span class="badge-blue">{{ RECTIFY_LABELS[row.rectification_status] }}</span>
            <button class="btn-ghost !py-1 text-xs" @click="open(row)">整改闭环</button>
          </div>
        </div>
      </article>
    </section>
    <p v-if="!loading && !rows.length" class="text-center text-xs text-slate-500">暂无巡检预警</p>

    <div v-if="active" class="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4">
      <div class="panel w-full max-w-lg p-5">
        <p class="text-sm font-semibold text-slate-100">督办整改反馈</p>
        <p class="mt-1 text-xs text-slate-400">{{ active.station_name }} · {{ ALERT_TYPE_LABELS[active.alert_type] }}</p>
        <p class="mt-3 text-sm leading-relaxed text-slate-300">{{ active.description }}</p>
        <textarea v-model="remark" rows="4" class="input-dark" placeholder="填写核实情况、整改措施与回访结果" />
        <div class="mt-4 flex justify-end gap-2">
          <button class="btn-ghost" @click="active = null">取消</button>
          <button class="btn-primary" :disabled="submitting || !canRectify" @click="submit(false)">提交整改</button>
          <button
            v-if="auth.role !== 'ROLE_STATION_DIRECTOR'"
            class="btn-gold"
            :disabled="submitting || !canRectify"
            @click="submit(true)"
          >
            核销闭环
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
