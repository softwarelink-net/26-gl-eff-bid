<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { fetchTender } from '@/composables/useApi'

const tender = ref<Record<string, unknown> | null>(null)
let timer: number | null = null
const countdown = computed(() => (tender.value?.countdown || {}) as Record<string, number | boolean>)
const tech = computed(() => (Array.isArray(tender.value?.tech_points) ? tender.value?.tech_points : []) as string[])
const innov = computed(() => (Array.isArray(tender.value?.innovation) ? tender.value?.innovation : []) as string[])
const ca = computed(() => (Array.isArray(tender.value?.ca_guide) ? tender.value?.ca_guide : []) as string[])

const fallback = {
  title: '古蔺县行政审批局乡镇（街道）便民服务中心（分中心）行政效能监控系统集成服务竞争性磋商公告',
  issuer: '古蔺县行政审批局',
  project_no: 'N5105252026000225',
  publish_time: '2026-08-14 16:29',
  keywords: '古蔺县行政审批局, 行政效能监控系统, 系统集成服务, 便民服务中心, N5105252026000225, 竞争性磋商, 四川政府采购',
  summary:
    '古蔺县行政审批局发布乡镇（街道）便民服务中心行政效能监控系统集成服务竞争性磋商公告，预算52.2万元，合同履行期限为签订后1095日（3年），通过四川省政府采购一体化平台项目电子化交易系统实行电子化采购，响应文件提交截止时间为2026年8月25日09:30。',
  budget: 522000,
  deadline: '2026-08-25 09:30:00',
  period: '合同签订后 1095 日（3 年）',
  tech_points: [
    '多级多网点异构设备统一集成：打通全县乡镇（街道）及村级分中心视频监控、排号机、好差评器及政务一体机数据。',
    '办件流转时序精准监测：建立窗口从叫号受理到办结评价的全流程 SLA 动态跟踪与红黄牌三色预警。',
    'AI 视觉分析与作风巡检集成：窗口脱岗、离岗超时、异常聚集等违规行为自动抓拍并生成督办整改单。',
    '信创国密合规与极简无服务器架构：市民隐私数据动态脱敏，基于 Cloudflare Serverless + D1 实现低成本三年稳定运行。',
  ],
  innovation: [
    '基层政务效能综合画像模型：基于多维服务指标（办件量、时效履约率、差评整改率、巡检合规率）建立乡镇效能雷达算法。',
    '红黄牌超时自动穿透式督办：工单超时即时触发短信/钉钉式全链路督办闭环，杜绝政务审批“体外循环”。',
  ],
  ca_guide: [
    '登录四川省政府采购一体化平台完成供应商注册与实名认证。',
    '申领符合国密 SM2 标准的 CA 数字证书（USB Key），安装驱动与签章控件。',
    '使用 CA 对响应文件加密签章后，于 2026 年 8 月 25 日 09:30 前完成网上递交。',
    '保留签章回执与文件哈希校验码，作为电子档案不可篡改存证。',
  ],
}

async function load() {
  try {
    const res = await fetchTender()
    tender.value = res.data
  } catch {
    tender.value = { ...fallback }
  }
}

function tick() {
  const deadline = String(tender.value?.deadline || fallback.deadline)
  const end = new Date(deadline.replace(' ', 'T') + '+08:00').getTime()
  const diff = Math.max(0, end - Date.now())
  if (tender.value) {
    tender.value.countdown = {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
      expired: diff <= 0,
    }
  }
}

onMounted(async () => {
  await load()
  tick()
  timer = window.setInterval(tick, 1000)
})
onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <div class="space-y-5">
    <div class="panel flex flex-wrap items-center justify-between gap-4 p-4">
      <div>
        <p class="label-muted">响应文件提交截止倒计时</p>
        <p class="font-mono text-2xl text-amber-300">
          {{ countdown.days ?? 0 }}天
          {{ String(countdown.hours ?? 0).padStart(2, '0') }}:{{ String(countdown.minutes ?? 0).padStart(2, '0') }}:{{
            String(countdown.seconds ?? 0).padStart(2, '0')
          }}
        </p>
      </div>
      <div class="text-right">
        <p class="text-xs text-slate-400">采购预算</p>
        <p class="stat-value">¥{{ Number(tender?.budget || 522000).toLocaleString() }}</p>
        <p class="text-xs text-slate-500">{{ tender?.period || fallback.period }}</p>
      </div>
    </div>

    <section class="grid gap-3 md:grid-cols-2">
      <article class="panel p-4 md:col-span-2">
        <p class="label-muted">1. 标题</p>
        <p class="mt-2 text-sm leading-relaxed text-slate-200">{{ tender?.title }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">2. 项目发包方</p>
        <p class="mt-2 text-sm text-slate-200">{{ tender?.issuer }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">3. 项目编号</p>
        <p class="mt-2 font-mono text-sm text-amber-300">{{ tender?.project_no }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">4. 项目发布时间</p>
        <p class="mt-2 text-sm text-slate-200">{{ tender?.publish_time }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">5. 关键词</p>
        <p class="mt-2 text-sm leading-relaxed text-slate-200">{{ tender?.keywords }}</p>
      </article>
      <article class="panel p-4 md:col-span-2">
        <p class="label-muted">6. 摘要</p>
        <p class="mt-2 text-sm leading-relaxed text-slate-200">{{ tender?.summary }}</p>
      </article>
      <article class="panel p-4">
        <p class="label-muted">7. 技术要点</p>
        <ul class="mt-2 list-disc space-y-1 pl-4 text-sm leading-relaxed text-slate-200">
          <li v-for="(t, i) in tech" :key="i">{{ t }}</li>
        </ul>
      </article>
      <article class="panel p-4">
        <p class="label-muted">8. 技术创新性</p>
        <ul class="mt-2 list-disc space-y-1 pl-4 text-sm leading-relaxed text-slate-200">
          <li v-for="(t, i) in innov" :key="i">{{ t }}</li>
        </ul>
      </article>
    </section>

    <section class="panel p-4">
      <p class="label-muted">电子化交易平台系统操作说明</p>
      <ol class="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-200">
        <li v-for="(t, i) in ca" :key="i">{{ t }}</li>
      </ol>
      <div class="mt-4 flex flex-wrap gap-2">
        <a class="btn-gold" href="https://www.ccgp-sichuan.gov.cn/" target="_blank" rel="noopener noreferrer">进入四川政府采购一体化平台</a>
        <a class="btn-ghost" href="/tender">下载磋商文件（演示）</a>
      </div>
    </section>
  </div>
</template>
