import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import App from './App.vue'
import router from './router'
import { initDb } from '@/db/client'
import { useAuthStore } from '@/stores/auth'
import './assets/main.css'

const app = createApp(App)
const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)
app.use(pinia)
app.use(router)

const auth = useAuthStore()
initDb()
  .then(() => auth.restoreSession())
  .catch((err) => console.error('SQLite 初始化失败', err))
  .finally(() => app.mount('#app'))
