<template>
  <router-view />
</template>

<style scoped>
html,
body,
#app {
  height: 100%;
  margin: 0;
  padding: 0;
}
</style>

<script setup>
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import { useSettingStore, DEFAULT_SETTINGS } from '@/stores/setting'
import { applyTheme } from '@/utils/theme'

const route = useRoute()
const settingStore = useSettingStore()

// 登录页对所有人都用同一套默认样式,离开登录页再套用当前用户的偏好
const themeSettings = () =>
  route.name === 'Login'
    ? DEFAULT_SETTINGS
    : {
        themeMode: settingStore.themeMode,
        primaryColor: settingStore.primaryColor,
        radius: settingStore.radius,
        fontSize: settingStore.fontSize,
        compact: settingStore.compact,
      }

// 全站配色只在这里应用:immediate 会在 mount 同步任务内覆盖掉 main.js 预应用的本机偏好
watch(themeSettings, (settings) => applyTheme(settings), { immediate: true })
</script>
