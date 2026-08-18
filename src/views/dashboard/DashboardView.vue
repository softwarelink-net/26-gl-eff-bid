<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from 'vue'
import type { EChartsCoreOption } from 'echarts/core'
import { fetchDashboard } from '@/composables/useApi'
import { useAppStore } from '@/stores/app'
import { ALERT_TYPE_LABELS, SLA_LABELS } from '@/types'

const BaseChart = defineAsyncComponent(() => import('@/components/charts/BaseChart.vue'))
const app = useAppStore()
const dash = ref<Record<string, unknown> | null>(null)
const loading = ref(true)

const kpis = computed(() => (dash.value?.kpis || {}) as Record<string, number>)
const heatmap = computed(
  () =>
    (dash.value?.heatmap || []) as Array<{
      name: string
      left: string
      top: string
      count: number
      queue: number
      red: number
      yellow: number
      health_score: number
    }>,
)
const alerts = computed(() => (dash.value?.alerts || []) as Array<Record<string, string>>)
const latest = computed(() => (dash.value?.latest || []) as Array<Record<string, string>>)
const byCategory = computed(() => (dash.value?.byCategory || []) as Array<{ name: string; value: number }>)
const hourly = computed(() => (dash.value?.hourly || []) as Array<{ h: string; n: number }>)

const barOption = computed<EChartsCoreOption>(() => ({
  backgroundColor: 'transparent',
  tooltip: { trigger: 'axis' },
  grid: { left: 36, right: 12, top: 24, bottom: 28 },
  xAxis: {
    type: 'category',
    data: byCategory.value.map((d) => d.name),
    axisLabel: { color: '#94a3b8', fontSize: 11 },
  },
  yAxis: { type: 'value', axisLabel: { color: '#64748b' }, splitLine: { lineStyle: { color: '#1e3a8a' } } },
  series: [
    {
      type: 'bar',
      data: byCategory.value.map((d) => d.value),
      barWidth: 18,
      itemStyle: { color: '#c9a227', borderRadius: [4, 4, 0, 0] },
    },
  ],
}))

const slaOption = computed<EChartsCoreOption>(() => {
  const rate = kpis.value.slaRate || 0
  return {
    backgroundColor: 'transparent',
    series: [
      {
        type: 'gauge',
        startAngle: 210,
        endAngle: -30,
        min: 0,
        max: 100,
        pointer: { show: true, length: '62%', width: 4 },
        axisLine: {
          lineStyle: {
            width: 14,
            color: [
              [0.7, '#7f1d1d'],
              [0.9, '#c9a227'],
              [1, '#0f766e'],
            ],
          },
        },
        axisTick: { show: false },
        splitLine: { length: 10, lineStyle: { color: '#334155' } },
        axisLabel: { color: '#64748b', fontSize: 10 },
        detail: { valueAnimation: true, formatter: '{value}%', color: '#fcd34d', fontSize: 20, offsetCenter: [0, '70%'] },
        title: { offsetCenter: [0, '92%'], color: '#94a3b8', fontSize: 12 },
        data: [{ value: rate, name: 'SLA 履约达标率' }],
      },
    ],
  }
})

const hourlyOption = computed<EChartsCoreOption>(() => ({
  backgroundColor: 'transparent',
  tooltip: { trigger: 'axis' },
  grid: { left: 36, right: 16, top: 24, bottom: 24 },
  xAxis: { type: 'category', data: hourly.value.map((d) => d.h), axisLabel: { color: '#64748b', interval: 3 } },
  yAxis: { type: 'value', axisLabel: { color: '#64748b' }, splitLine: { lineStyle: { color: '#1e3a8a' } } },
  series: [
    {
      name: '排队拥堵指数',
      type: 'line',
      data: hourly.value.map((d) => d.n),
      smooth: true,
      areaStyle: { color: 'rgba(185, 28, 28, 0.16)' },
      itemStyle: { color: '#fb7185' },
    },
  ],
}))

function heatSize(count: number) {
  return `${Math.max(12, Math.min(34, 10 + count * 3))}px`
}

async function load() {
  loading.value = true
  try {
    const res = await fetchDashboard()
    dash.value = res.data
    const k = (res.data.kpis || {}) as Record<string, number>
    app.queueCount = k.queue || 0
    app.alertCount = k.openAlerts || 0
    app.absenceCount = k.absence || 0
  } finally {
    loading.value = false
  }
}

async function toggle(key: string) {
  try {
    await app.setFlag(key, !app.flag(key))
    await load()
  } catch (e) {
    window.alert(e instanceof Error ? e.message : '无权调整 Feature Flag')
  }
}

onMounted(async () => {
  await app.loadConfigs()
  await load()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-xl font-semibold text-slate-100">全县便民服务全景监控驾驶舱</h1>
        <p class="mt-1 text-sm text-slate-400">电子地图热力 · 实时排队 · 今日办件 · 好评率 · 视频轮巡网格</p>
      </div>
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <button class="btn-ghost" @click="toggle('FEATURE_AI_VIDEO_INSPECTION')">
          AI 巡检：{{ app.flag('FEATURE_AI_VIDEO_INSPECTION') ? '开' : '关' }}
        </button>
        <button class="btn-ghost" @click="toggle('FEATURE_SM4_MASKING')">
          国密脱敏：{{ app.flag('FEATURE_SM4_MASKING') ? '开' : '关' }}
        </button>
      </div>
    </div>

    <section class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <article class="panel p-4">
        <p class="label-muted">今日办件总量</p>
        <p class="stat-value mt-1">{{ kpis.total || 0 }}</p>
        <p class="mt-1 text-xs text-slate-500">办理中 {{ kpis.processing || 0 }} · 已办结 {{ kpis.completed || 0 }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">好评率 / SLA</p>
        <p class="stat-value mt-1">{{ kpis.satisfaction || 0 }}%</p>
        <p class="mt-1 text-xs text-slate-500">履约达标 {{ kpis.slaRate || 0 }}% · 办结率 {{ kpis.completeRate || 0 }}%</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">红黄牌预警</p>
        <p class="mt-1 font-mono text-2xl font-semibold text-rose-300">{{ kpis.red || 0 }}</p>
        <p class="mt-1 text-xs text-slate-500">黄牌 {{ kpis.yellow || 0 }} · 差评争议 {{ kpis.disputed || 0 }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">实时排队 / 离岗</p>
        <p class="stat-value mt-1">{{ kpis.queue || 0 }}</p>
        <p class="mt-1 text-xs text-slate-500">离岗预警 {{ kpis.absence || 0 }} · 未闭环 {{ kpis.openAlerts || 0 }}</p>
      </article>
    </section>

    <section class="grid gap-4 xl:grid-cols-5">
      <article class="panel relative overflow-hidden p-4 xl:col-span-3">
        <p class="panel-header !border-0 !px-0 !pt-0">古蔺县乡镇（街道）便民网点热力分布</p>
        <div class="relative mt-2 h-[360px] rounded-md bg-gradient-to-br from-gov-950 via-blue-950 to-slate-950">
          <div class="absolute inset-8 rounded-[42%] border border-blue-900/40" />
          <div class="absolute inset-16 rounded-[42%] border border-blue-900/20" />
          <p class="absolute left-1/2 top-3 -translate-x-1/2 text-[10px] tracking-[0.4em] text-blue-300/60">GULIN · 510525</p>
          <div
            v-for="n in heatmap"
            :key="n.name"
            class="absolute -translate-x-1/2 -translate-y-1/2 cursor-default"
            :style="{ left: n.left, top: n.top }"
          >
            <span
              class="block rounded-full"
              :class="n.red ? 'bg-rose-500 shadow-[0_0_16px_#f43f5e]' : n.yellow ? 'bg-amber-400 shadow-[0_0_12px_#c9a227]' : 'bg-emerald-400 shadow-[0_0_12px_#34d399]'"
              :style="{ width: heatSize(n.queue || n.count), height: heatSize(n.queue || n.count) }"
            />
            <p class="mt-1 whitespace-nowrap text-[10px] text-slate-200">{{ n.name }} · 排队{{ n.queue }}</p>
          </div>
        </div>
      </article>

      <article class="panel p-4 xl:col-span-2">
        <p class="panel-header !border-0 !px-0 !pt-0">事项高频办理 Top</p>
        <div class="h-[340px]"><BaseChart :option="barOption" /></div>
      </article>
    </section>

    <section class="grid gap-4 lg:grid-cols-2">
      <article class="panel p-4">
        <p class="panel-header !border-0 !px-0 !pt-0">24 小时排队拥堵趋势</p>
        <div class="h-[240px]"><BaseChart :option="hourlyOption" /></div>
      </article>
      <article class="panel p-4">
        <p class="panel-header !border-0 !px-0 !pt-0">SLA 履约达标率仪表盘</p>
        <div class="h-[240px]"><BaseChart :option="slaOption" /></div>
      </article>
    </section>

    <section class="grid gap-4 lg:grid-cols-2">
      <article class="panel overflow-hidden">
        <p class="panel-header">红色超时与差评督办滚动</p>
        <div class="max-h-56 space-y-2 overflow-auto p-3">
          <div
            v-for="a in alerts"
            :key="a.id"
            class="rounded-md border px-3 py-2 text-xs"
            :class="a.severity === 'CRITICAL' || a.severity === 'HIGH' ? 'border-rose-500/40 bg-rose-500/10 text-rose-200' : 'border-amber-500/40 bg-amber-500/10 text-amber-200'"
          >
            <p class="font-medium">{{ ALERT_TYPE_LABELS[a.alert_type] || a.alert_type }} · {{ a.station_name }}</p>
            <p class="mt-1 text-slate-300">{{ a.description }}</p>
          </div>
        </div>
      </article>
      <article class="panel overflow-hidden">
        <p class="panel-header">最新办件</p>
        <ul class="divide-y divide-blue-900/50 text-sm">
          <li v-for="p in latest" :key="p.id" class="px-4 py-2">
            <p class="truncate text-slate-200">{{ p.service_item }}</p>
            <p class="mt-0.5 text-xs text-slate-500">
              {{ p.station_name }} · {{ SLA_LABELS[p.sla_status] || p.sla_status }} · {{ p.status }}
            </p>
          </li>
        </ul>
      </article>
    </section>
    <p v-if="loading" class="text-center text-xs text-slate-500">态势数据刷新中…</p>
  </div>
</template>
