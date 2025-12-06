import { type RouteRecordRaw, createRouter, createWebHistory } from 'vue-router'
import { setupRouterGuards } from './guards'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'Login',
    component: () => import('@/views/Login/LoginPage.vue'),
    meta: { title: '登录', hidden: true },
  },
  {
    path: '/logout',
    name: 'Logout',
    redirect: '/',
    meta: { title: '退出登录', hidden: true },
  },
  {
    path: '/admin',
    name: 'Admin',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { title: '管理员首页' },
    children: [
      // 子路由：首页（路径 "/home"）
      {
        path: 'home', // 子路由路径（完整 URL 为 "/home"）
        name: 'Home', // 路由名称（可选，用于编程式导航）
        component: () => import('@/views/Home/HomePage.vue'), // 懒加载页面组件
        meta: {
          title: '首页', // 页面标题（可通过路由守卫设置浏览器标题）
        },
      },
      {
        path: 'tasks',
        name: 'Tasks',
        component: () => import('@/views/Tasks/TasksPage.vue'),
        meta: { title: '任务管理' },
      },
      {
        path: 'notify',
        name: 'Notify',
        component: () => import('@/views/Notify/NotifyPage.vue'),
        meta: { title: '通知列表' },
      },
    ],
  },

  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/Error/403Page.vue'),
    meta: { title: '无权限', hidden: true },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/Error/404Page.vue'),
    meta: { title: '页面不存在', hidden: true },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

// 注册路由守卫
setupRouterGuards(router)

export default router
