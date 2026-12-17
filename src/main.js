import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { router } from './router'
import App from './App.vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import { initSettings, useSettingStore } from './stores/setting'
import { applyTheme, watchSystemTheme } from './utils/theme'

const app = createApp(App)
const pinia = createPinia()

// 注册 v-auth 指令
app.directive('auth', {
  mounted(el, binding) {
    const requiredPermission = binding.value
    const routePermissions = router.currentRoute.value.meta.permissions || []
    if (!routePermissions.includes(requiredPermission)) {
      el.style.display = 'none'
    }
  },
  updated(el, binding) {
    const requiredPermission = binding.value
    const routePermissions = router.currentRoute.value.meta.permissions || []
    el.style.display = routePermissions.includes(requiredPermission) ? '' : 'none'
  },
})

app.use(pinia)
app.use(router)
app.use(ElementPlus)
// 菜单图标存在数据库里,按名字动态渲染,这里全量注册 Element Plus 图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

// mount 前同步应用主题,避免暗色首屏白闪
initSettings()
const settingStore = useSettingStore()
// 停在登录页时不跟随个人偏好,登录页始终是一套默认样式
watchSystemTheme(() => {
  if (router.currentRoute.value.name !== 'Login') applyTheme(settingStore.$state)
})

app.mount('#app')
