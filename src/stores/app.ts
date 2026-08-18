import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchConfigs, updateConfig } from '@/composables/useApi'
import type { Station, SystemConfig } from '@/types'

export const useAppStore = defineStore(
  'app',
  () => {
    const sidebarCollapsed = ref(false)
    const configs = ref<SystemConfig[]>([])
    const queueCount = ref(83)
    const alertCount = ref(6)
    const absenceCount = ref(2)
    const currentStation = ref<Station | null>(null)
    const stations = ref<Station[]>([])
    const ticker = ref('全县便民服务中心实时巡检中 · 红黄牌工单穿透督办已启用')

    function toggleSidebar() {
      sidebarCollapsed.value = !sidebarCollapsed.value
    }

    function flag(key: string, fallback = true) {
      const hit = configs.value.find((c) => c.config_key === key)
      if (!hit) return fallback
      return hit.config_value === 'true'
    }

    async function loadConfigs() {
      try {
        const res = await fetchConfigs()
        configs.value = res.data || []
      } catch {
        configs.value = [
          { config_key: 'FEATURE_AI_VIDEO_INSPECTION', config_value: 'true', category: 'FEATURE_FLAG' },
          { config_key: 'FEATURE_SM4_MASKING', config_value: 'true', category: 'SECURITY' },
        ]
      }
    }

    async function setFlag(key: string, value: boolean) {
      await updateConfig(key, value ? 'true' : 'false')
      await loadConfigs()
    }

    return {
      sidebarCollapsed,
      configs,
      queueCount,
      alertCount,
      absenceCount,
      currentStation,
      stations,
      ticker,
      toggleSidebar,
      flag,
      loadConfigs,
      setFlag,
    }
  },
  { persist: { pick: ['sidebarCollapsed'] } },
)
