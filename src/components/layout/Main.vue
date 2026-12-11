<template>
  <main class="custom-main">
    <AppTabs v-show="settingStore.showTabs" />
    <div class="page-body">
      <router-view :key="refreshKey" />
    </div>
  </main>
</template>

<style scoped>
.custom-main {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.page-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: auto;
  padding: 12px;
}
</style>

<script setup>
import AppTabs from './Tabs.vue'
import { useSettingStore } from '@/stores/setting'

const settingStore = useSettingStore()

defineProps({
  refreshKey: { type: Number, default: 0 },
})
</script>
