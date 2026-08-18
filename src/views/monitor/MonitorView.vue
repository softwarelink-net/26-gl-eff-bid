<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { fetchWorkOrders } from '@/composables/useApi'
import { CATEGORIES, SLA_LABELS, STATUS_LABELS, type WorkOrder } from '@/types'
import PageHeader from '@/components/layout/PageHeader.vue'

const loading = ref(false)
const rows = ref<WorkOrder[]>([])
const total = ref(0)
const filters = reactive({
  q: '',
  sla: '',
  status: '',
  category: '',
  page: 1,
  pageSize: 12,
})

async function load() {
  loading.value = true
  try {
    const res = await fetchWorkOrders({ ...filters })
    rows.value = res.data
    total.value = res.total
  } finally {
    loading.value = false
  }
}

function slaClass(s: string) {
  if (s === 'RED') return 'badge-red'
  if (s === 'YELLOW') return 'badge-yellow'
  return 'badge-green'
}

function barClass(s: string) {
  if (s === 'RED') return 'bg-rose-500'
  if (s === 'YELLOW') return 'bg-amber-400'
  return 'bg-emerald-400'
}

onMounted(load)
</script>

<template>
  <div class="space-y-5">
    <PageHeader title="办件全生命周期与 SLA 红黄牌预警" subtitle="窗口受理—审核—办结时序分析，绿灯 / 黄灯 / 红灯三色动态管理" />

    <section class="panel flex flex-wrap items-end gap-3 p-4">
      <label class="text-xs text-slate-400">
        关键词
        <input v-model="filters.q" class="input-dark w-48" placeholder="办件号 / 事项 / 网点" @keyup.enter="filters.page = 1; load()" />
      </label>
      <label class="text-xs text-slate-400">
        SLA 状态
        <select v-model="filters.sla" class="input-dark w-36">
          <option value="">全部</option>
          <option value="GREEN">绿灯</option>
          <option value="YELLOW">黄灯</option>
          <option value="RED">红灯</option>
        </select>
      </label>
      <label class="text-xs text-slate-400">
        办件状态
        <select v-model="filters.status" class="input-dark w-36">
          <option value="">全部</option>
          <option v-for="(lab, k) in STATUS_LABELS" :key="k" :value="k">{{ lab }}</option>
        </select>
      </label>
      <label class="text-xs text-slate-400">
        事项分类
        <select v-model="filters.category" class="input-dark w-36">
          <option value="">全部</option>
          <option v-for="c in CATEGORIES" :key="c" :value="c">{{ c }}</option>
        </select>
      </label>
      <button class="btn-primary" @click="filters.page = 1; load()">检索</button>
      <p class="ml-auto text-xs text-slate-500">共 {{ total }} 件</p>
    </section>

    <section class="panel overflow-x-auto">
      <table class="min-w-full text-left text-sm">
        <thead class="text-xs text-slate-500">
          <tr>
            <th class="px-3 py-3">办件号</th>
            <th class="px-3 py-3">受理网点 / 窗口</th>
            <th class="px-3 py-3">事项</th>
            <th class="px-3 py-3">申请人</th>
            <th class="px-3 py-3">SLA 进度</th>
            <th class="px-3 py-3">预警</th>
            <th class="px-3 py-3">状态</th>
            <th class="px-3 py-3">评价</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.id" class="border-t border-blue-900/40">
            <td class="px-3 py-3 font-mono text-xs text-amber-200">{{ r.order_no }}</td>
            <td class="px-3 py-3">
              <p class="text-slate-200">{{ r.station_name }}</p>
              <p class="text-xs text-slate-500">{{ r.window_no }}</p>
            </td>
            <td class="px-3 py-3">
              <p class="text-slate-200">{{ r.service_item }}</p>
              <p class="text-xs text-slate-500">{{ r.service_category }}</p>
            </td>
            <td class="px-3 py-3">
              <p>{{ r.applicant_name }}</p>
              <p class="font-mono text-[11px] text-slate-500">{{ r.applicant_phone }} · {{ r.applicant_id_card }}</p>
            </td>
            <td class="px-3 py-3 w-48">
              <div class="mb-1 flex justify-between text-[11px] text-slate-400">
                <span>{{ r.current_duration_minutes }} / {{ r.sla_standard_minutes }} 分钟</span>
                <span>{{ r.sla_progress || 0 }}%</span>
              </div>
              <div class="h-1.5 overflow-hidden rounded bg-blue-950">
                <div class="h-full" :class="barClass(r.sla_status)" :style="{ width: `${Math.min(100, r.sla_progress || 0)}%` }" />
              </div>
            </td>
            <td class="px-3 py-3"><span :class="slaClass(r.sla_status)">{{ SLA_LABELS[r.sla_status] || r.sla_status }}</span></td>
            <td class="px-3 py-3 text-xs text-slate-300">{{ STATUS_LABELS[r.status] || r.status }}</td>
            <td class="px-3 py-3 text-amber-300">{{ r.satisfaction_level ? `${r.satisfaction_level}★` : '—' }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="!loading && !rows.length" class="px-4 py-8 text-center text-xs text-slate-500">暂无匹配办件</p>
    </section>
  </div>
</template>
