<template>
  <el-breadcrumb class="header-breadcrumb" separator="/">
    <el-breadcrumb-item
      v-for="(item, index) in breadcrumbItems"
      :key="item.path || item.title"
      :to="index === breadcrumbItems.length - 1 || !item.path ? null : item.path"
    >
      {{ item.title }}
    </el-breadcrumb-item>
  </el-breadcrumb>
</template>

<style scoped>
.header-breadcrumb {
  font-size: 13px;
  white-space: nowrap;
}

:deep(.el-breadcrumb__inner) {
  color: var(--text-3);
  font-weight: 400;
}

:deep(.el-breadcrumb__inner.is-link) {
  color: var(--text-2);
}

:deep(.el-breadcrumb__inner.is-link:hover) {
  color: var(--brand);
}

:deep(.el-breadcrumb__item:last-child .el-breadcrumb__inner) {
  color: var(--text-1);
  font-weight: 600;
}
</style>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const breadcrumbItems = computed(() => router.currentRoute.value.meta?.breadcrumb || [])
</script>
