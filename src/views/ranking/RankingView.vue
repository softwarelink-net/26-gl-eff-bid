<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from 'vue'
import type { EChartsCoreOption } from 'echarts/core'
import { fetchRanking } from '@/composables/useApi'
import type { RankingRow } from '@/types'
import PageHeader from '@/components/layout/PageHeader.vue'

const BaseChart = defineAsyncComponent(() => import('@/components/charts/BaseChart.vue'))
const list = ref<RankingRow[]>([])
const honor = ref<RankingRow[]>([])
const black = ref<RankingRow[]>([])
const radar = ref<Array<{ name: string; value: number[] }>>([])
const period = ref<'month' | 'quarter'>('month')

const radarOption = computed<EChartsCoreOption>(() => ({
  backgroundColor: 'transparent',
  tooltip: {},
  legend: { bottom: 0, textStyle: { color: '#94a3b8', fontSize: 11 }, data: radar.value.map((d) => d.name) },
  radar: {
    indicator: [
      { name: '办结率', max: 100 },
      { name: '准时率', max: 100 },
      { name: '满意度', max: 100 },
      { name: '整改率', max: 100 },
      { name: '健康度', max: 100 },
    ],
    splitArea: { areaStyle: { color: ['rgba(30,58,138,0.15)', 'rgba(15,28,63,0.4)'] } },
    axisName: { color: '#93c5fd' },
  },
  series: [
    {
      type: 'radar',
      data: radar.value.map((d, i) => ({
        name: d.name,
        value: d.value,
        lineStyle: { color: ['#c9a227', '#38bdf8', '#fb7185', '#34d399', '#a78bfa'][i % 5] },
      })),
    },
  ],
}))

function exportCsv() {
  const header = ['排名', '网点', '综合分', '办结率', '准时率', '满意度', '整改率', '健康度']
  const lines = [header.join(','), ...list.value.map((r) => [r.rank, r.station_name, r.composite, r.complete_rate, r.ontime_rate, r.satisfaction, r.rectify_rate, r.health_score].join(','))]
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `古蔺县便民中心效能${period.value === 'month' ? '月度' : '季度'}红黑榜.csv`
  a.click()
}

onMounted(async () => {
  const res = await fetchRanking()
  list.value = res.data.list
  honor.value = res.data.honor
  black.value = res.data.black
  radar.value = res.data.radar
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <PageHeader title="乡镇网点效能多维考核与排行榜" subtitle="办结率 · 准时率 · 满意度 · 整改率 加权综合画像，支持月度 / 季度红黑榜导出" />
      <div class="flex gap-2">
        <button class="btn-ghost" :class="{ 'ring-1 ring-amber-400': period === 'month' }" @click="period = 'month'">月度</button>
        <button class="btn-ghost" :class="{ 'ring-1 ring-amber-400': period === 'quarter' }" @click="period = 'quarter'">季度</button>
        <button class="btn-gold" @click="exportCsv">导出红黑榜</button>
      </div>
    </div>

    <section class="grid gap-4 lg:grid-cols-2">
      <article class="panel p-4">
        <p class="panel-header !border-0 !px-0 !pt-0">红榜（综合分前三）</p>
        <ul class="space-y-2">
          <li v-for="r in honor" :key="r.id" class="flex items-center justify-between rounded border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm">
            <span class="text-amber-200">NO.{{ r.rank }} {{ r.station_name }}</span>
            <span class="font-mono text-amber-300">{{ r.composite }}</span>
          </li>
        </ul>
      </article>
      <article class="panel p-4">
        <p class="panel-header !border-0 !px-0 !pt-0">黑榜（综合分末两位）</p>
        <ul class="space-y-2">
          <li v-for="r in black" :key="r.id" class="flex items-center justify-between rounded border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm">
            <span class="text-rose-200">NO.{{ r.rank }} {{ r.station_name }}</span>
            <span class="font-mono text-rose-300">{{ r.composite }}</span>
          </li>
        </ul>
      </article>
    </section>

    <article class="panel p-4">
      <p class="panel-header !border-0 !px-0 !pt-0">网点健康评分雷达图</p>
      <div class="h-[360px]"><BaseChart :option="radarOption" /></div>
    </article>

    <section class="panel overflow-x-auto">
      <table class="min-w-full text-left text-sm">
        <thead class="text-xs text-slate-500">
          <tr>
            <th class="px-3 py-3">排名</th>
            <th class="px-3 py-3">网点</th>
            <th class="px-3 py-3">综合分</th>
            <th class="px-3 py-3">办结率</th>
            <th class="px-3 py-3">准时率</th>
            <th class="px-3 py-3">满意度</th>
            <th class="px-3 py-3">整改率</th>
            <th class="px-3 py-3">健康度</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in list" :key="r.id" class="border-t border-blue-900/40">
            <td class="px-3 py-2 font-mono text-amber-300">{{ r.rank }}</td>
            <td class="px-3 py-2 text-slate-200">{{ r.station_name }}</td>
            <td class="px-3 py-2 font-mono">{{ r.composite }}</td>
            <td class="px-3 py-2">{{ r.complete_rate }}%</td>
            <td class="px-3 py-2">{{ r.ontime_rate }}%</td>
            <td class="px-3 py-2">{{ r.satisfaction }}%</td>
            <td class="px-3 py-2">{{ r.rectify_rate }}%</td>
            <td class="px-3 py-2">{{ r.health_score }}</td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</template>
