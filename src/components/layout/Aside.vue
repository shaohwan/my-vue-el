<template>
  <aside class="custom-aside" :class="{ collapsed: settingStore.asideCollapsed }">
    <div class="aside-logo">
      <span class="logo-mark">M</span>
      <span class="logo-text">管理系统</span>
    </div>
    <el-menu
      ref="menuRef"
      :default-active="activeIndex"
      class="custom-menu"
      :collapse="settingStore.asideCollapsed"
      @select="handleSelect"
      router
    >
      <menu-item v-for="menu in filteredMenuList" :key="menu.id" :menu="menu" />
    </el-menu>
    <!-- 菜单拉不到时给个提示,不要留一片空白 -->
    <p v-if="menuLoaded && !filteredMenuList.length" class="menu-empty">暂无可访问的菜单</p>
    <!-- 折叠态子菜单走悬浮层,展开收起没意义,所以只在展开态出现 -->
    <div v-if="subMenuIndexes.length && !settingStore.asideCollapsed" class="aside-actions">
      <button class="aside-action" title="展开全部子菜单" @click="toggleAll(true)">
        <el-icon>
          <ArrowDownBold />
        </el-icon>
        <span>全部展开</span>
      </button>
      <button class="aside-action" title="收起全部子菜单" @click="toggleAll(false)">
        <el-icon>
          <ArrowUpBold />
        </el-icon>
        <span>全部收起</span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.custom-aside {
  width: 220px;
  flex-shrink: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--aside-bg);
  transition: width 0.2s;
}

.aside-logo {
  height: 56px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 18px;
  color: var(--aside-text-active);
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
  color: var(--aside-text-active);
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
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
  --el-menu-text-color: var(--aside-text);
  --el-menu-active-color: var(--aside-text-active);
  --el-menu-hover-bg-color: var(--aside-hover-bg);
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
  color: var(--aside-text-active);
  font-weight: 600;
}

:deep(.el-sub-menu.is-active > .el-sub-menu__title) {
  color: var(--aside-text-active);
}

:deep(.el-menu-item .el-icon),
:deep(.el-sub-menu__title .el-icon) {
  color: inherit;
  margin-right: 8px;
}

/* 子菜单缩进交给 Element 自己算,这里只调深色背景 */
:deep(.el-sub-menu .el-menu) {
  background: var(--aside-sub-bg);
}

:deep(.el-sub-menu .el-menu-item) {
  font-size: 13px;
}

.custom-aside ::-webkit-scrollbar-thumb {
  background: var(--aside-scroll-thumb);
}

/* 折叠态:宽度与 el-menu 折叠宽度一致,只留图标 */
.custom-aside.collapsed {
  width: 64px;
}

.custom-aside.collapsed .aside-logo {
  justify-content: center;
  padding: 0;
}

.custom-aside.collapsed .logo-text {
  display: none;
}

.custom-aside.collapsed .custom-menu {
  padding: 8px 4px;
}

.menu-empty {
  padding: 16px 12px;
  font-size: 13px;
  text-align: center;
  color: var(--aside-text);
  opacity: 0.7;
}

/* 侧栏底部工具条,贴着滚动区下沿,不跟着菜单一起滚 */
.aside-actions {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.aside-action {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 6px 4px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--aside-text);
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
  transition:
    background-color 0.2s,
    color 0.2s;
}

.aside-action:hover {
  background: var(--aside-hover-bg);
  color: var(--aside-text-active);
}

.custom-aside.collapsed .menu-empty {
  display: none;
}

.custom-aside.collapsed .aside-actions {
  display: none;
}
</style>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ArrowDownBold, ArrowUpBold } from '@element-plus/icons-vue'
import MenuItem from './MenuItem.vue'
import { basePath as routerBasePath } from '@/router'
import { collectSubMenuIndexes } from '@/utils/menu'
import { useSettingStore } from '@/stores/setting'

const router = useRouter()
const route = useRoute()
const settingStore = useSettingStore()
const menuList = ref([])
const menuLoaded = ref(false)
const activeIndex = ref(route.path || routerBasePath)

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
  const list = filterMenus(menuList.value)
  // 内置首页固定置顶,不受排序影响
  const idx = list.findIndex((menu) => menu.url === 'overview/index')
  if (idx > 0) list.unshift(list.splice(idx, 1)[0])
  return list
})

const handleSelect = (index) => {
  activeIndex.value = index
  router.push(index)
}

// 一键展开/收起分组:el-menu 的 open 会顺带打开祖先,close 只关自己那一个,所以要把每个分组都点名
const menuRef = ref(null)
const subMenuIndexes = computed(() => collectSubMenuIndexes(filteredMenuList.value))
const toggleAll = (opened) => {
  nextTick(() => {
    const menu = menuRef.value
    if (!menu) return
    subMenuIndexes.value.forEach((index) => (opened ? menu.open(index) : menu.close(index)))
  })
}

// 下拉菜单、标签栏、浏览器前进后退都会改路由,高亮要跟着走,否则停在旧菜单上
watch(
  () => route.path,
  (path) => {
    activeIndex.value = path
  },
)

onMounted(async () => {
  try {
    const { menu } = (await import('@/router').then((m) => m.loadMenuAndRoutes())) || {
      menu: [],
    }
    menuList.value = Array.isArray(menu) ? menu : []
  } catch {
    menuList.value = []
  } finally {
    menuLoaded.value = true
  }
})
</script>
