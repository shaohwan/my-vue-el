<template>
  <aside class="custom-aside">
    <div class="aside-logo">
      <span class="logo-mark">M</span>
      <span class="logo-text">管理系统</span>
    </div>
    <el-menu :default-active="activeIndex" class="custom-menu" @select="handleSelect" router>
      <menu-item v-for="menu in filteredMenuList" :key="menu.id" :menu="menu" />
    </el-menu>
  </aside>
</template>

<style scoped>
.custom-aside {
  width: 220px;
  flex-shrink: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #1f2531;
  transition: width 0.2s;
}

.aside-logo {
  height: 56px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 18px;
  color: #fff;
}

.logo-mark {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 800;
  color: #fff;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
}

.logo-text {
  font-size: 16px;
  font-weight: 700;
  white-space: nowrap;
}

.custom-menu {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 8px 10px;
  border-right: none;
  --el-menu-bg-color: transparent;
  --el-menu-text-color: #c5cad6;
  --el-menu-active-color: #fff;
  --el-menu-hover-bg-color: rgba(255, 255, 255, 0.08);
  --el-menu-item-height: 42px;
  --el-menu-sub-item-height: 40px;
}

:deep(.el-menu-item),
:deep(.el-sub-menu__title) {
  margin-bottom: 2px;
  border-radius: 8px;
  font-size: 14px;
}

:deep(.el-menu-item.is-active) {
  background: var(--brand);
  color: #fff;
  font-weight: 600;
}

:deep(.el-sub-menu.is-active > .el-sub-menu__title) {
  color: #fff;
}

:deep(.el-menu-item .el-icon),
:deep(.el-sub-menu__title .el-icon) {
  color: inherit;
  margin-right: 8px;
}

/* 子菜单缩进交给 Element 自己算,这里只调深色背景 */
:deep(.el-sub-menu .el-menu) {
  background: #1a1f29;
}

:deep(.el-sub-menu .el-menu-item) {
  font-size: 13px;
}

.custom-aside ::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.18);
}
</style>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import MenuItem from './MenuItem.vue'
import { basePath as routerBasePath } from '@/router'

const router = useRouter()
const menuList = ref([])
const activeIndex = ref(router.currentRoute.value.path || routerBasePath)

const filteredMenuList = computed(() => {
  const filterMenus = (menus) => {
    if (!Array.isArray(menus)) return []
    return menus
      .filter((menu) => menu.type === 0)
      .map((menu) => ({
        ...menu,
        icon: menu.icon || null,
        children: menu.children?.length ? filterMenus(menu.children) : [],
      }))
  }
  return filterMenus(menuList.value)
})

const handleSelect = (index) => {
  activeIndex.value = index
  router.push(index)
}

onMounted(async () => {
  try {
    const { menu } = (await import('@/router').then((m) => m.loadMenuAndRoutes())) || {
      menu: [],
    }
    menuList.value = Array.isArray(menu) ? menu : []
  } catch (error) {
    menuList.value = []
  }
})
</script>
