import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ALL_ROLES } from '@/types'

const SITE_TITLE = '2026古蔺县行政审批局行政效能监控集成服务磋商公告'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    {
      path: '/login',
      component: () => import('@/layouts/AuthLayout.vue'),
      meta: { requiresAuth: false },
      children: [
        {
          path: '',
          name: 'login',
          component: () => import('@/views/auth/LoginView.vue'),
          meta: { requiresAuth: false, title: '身份认证' },
        },
      ],
    },
    {
      path: '/tender',
      component: () => import('@/layouts/AuthLayout.vue'),
      meta: { requiresAuth: false },
      children: [
        {
          path: '',
          name: 'tender',
          component: () => import('@/views/tender/TenderView.vue'),
          meta: { requiresAuth: false, title: '招标公告' },
        },
      ],
    },
    {
      path: '/',
      component: () => import('@/layouts/MainLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'dashboard',
          component: () => import('@/views/dashboard/DashboardView.vue'),
          meta: { title: '效能全景驾驶舱', roles: ALL_ROLES },
        },
        {
          path: 'monitor',
          name: 'monitor',
          component: () => import('@/views/monitor/MonitorView.vue'),
          meta: { title: '办件时效监控台账', roles: ALL_ROLES },
        },
        {
          path: 'inspection',
          name: 'inspection',
          component: () => import('@/views/inspection/InspectionView.vue'),
          meta: {
            title: 'AI 智能巡检督办',
            roles: ['ROLE_SUPER_ADMIN', 'ROLE_EFFICIENCY_SUPERVISOR', 'ROLE_STATION_DIRECTOR'],
          },
        },
        {
          path: 'ranking',
          name: 'ranking',
          component: () => import('@/views/ranking/RankingView.vue'),
          meta: {
            title: '网点效能排行榜',
            roles: ['ROLE_SUPER_ADMIN', 'ROLE_EFFICIENCY_SUPERVISOR', 'ROLE_DECISION_MAKER'],
          },
        },
        {
          path: 'system',
          name: 'system',
          component: () => import('@/views/system/SystemGovernance.vue'),
          meta: { title: '系统总控与信创审计', roles: ['ROLE_SUPER_ADMIN'] },
        },
        {
          path: '403',
          name: 'forbidden',
          component: () => import('@/views/system/ForbiddenView.vue'),
          meta: { title: '无权访问', requiresAuth: true },
        },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()
  const requiresAuth = to.matched.some((r) => r.meta.requiresAuth !== false) && to.meta.requiresAuth !== false
  const publicPage = to.meta.requiresAuth === false || to.matched.some((r) => r.meta.requiresAuth === false)

  if (to.name === 'tender' || to.path === '/tender') {
    return next()
  }

  if (!auth.isAuthenticated && requiresAuth && !publicPage) {
    return next({ name: 'login', query: { redirect: to.fullPath } })
  }

  if (auth.isAuthenticated && to.name === 'login') {
    return next({ name: 'dashboard' })
  }

  const roles = to.meta.roles as string[] | undefined
  if (roles && auth.isAuthenticated && !auth.hasRole(roles)) {
    return next({ name: 'forbidden' })
  }

  return next()
})

router.afterEach((to) => {
  const page = (to.meta.title as string) || ''
  document.title = page ? `${page} · ${SITE_TITLE}` : SITE_TITLE
})

export default router
