<template>
  <main class="custom-main">
    <AppTabs />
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

defineProps({
  refreshKey: { type: Number, default: 0 },
})
</script>
