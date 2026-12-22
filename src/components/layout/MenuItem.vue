<template>
  <el-menu-item v-if="menu.type === 0 && !menu.children?.length" :index="getMenuPath(menu.url)">
    <el-icon v-if="menu.icon">
      <component :is="menu.icon" />
    </el-icon>
    <span>{{ menu.name }}</span>
  </el-menu-item>
  <el-sub-menu v-else-if="menu.type === 0 && menu.children?.length" :index="getMenuIndex(menu)">
    <template #title>
      <el-icon v-if="menu.icon">
        <component :is="menu.icon" />
      </el-icon>
      <span>{{ menu.name }}</span>
    </template>
    <menu-item v-for="child in menu.children" :key="child.id" :menu="child" />
  </el-sub-menu>
</template>

<script setup>
import { getMenuIndex, getMenuPath } from '@/utils/menu'

defineProps({
  menu: { type: Object, required: true },
})
</script>
