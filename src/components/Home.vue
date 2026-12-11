<template>
  <div class="app-layout">
    <AppAside />
    <div class="app-main">
      <AppHeader @refresh="refreshKey++" />
      <AppMain :refresh-key="refreshKey" />
      <AppFooter v-if="settingStore.showFooter" />
    </div>
  </div>
</template>

<style scoped>
.app-layout {
  height: 100%;
  display: flex;
  background: var(--bg-page);
}

.app-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
</style>

<script setup>
import { ref, onMounted } from 'vue'
import AppHeader from './layout/Header.vue'
import AppAside from './layout/Aside.vue'
import AppMain from './layout/Main.vue'
import AppFooter from './layout/Footer.vue'
import { useSettingStore } from '@/stores/setting'

const settingStore = useSettingStore()
const refreshKey = ref(0)

// 进入系统后以后端存的偏好为准
onMounted(() => settingStore.syncFromServer())
</script>
