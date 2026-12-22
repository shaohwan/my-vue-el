<template>
  <div class="tabs-bar">
    <el-icon v-show="scrollable.left" class="tabs-arrow" @click="scrollTabs(-1)">
      <ArrowLeft />
    </el-icon>
    <div class="tabs-list" ref="tabsList" @scroll="updateScrollState">
      <el-dropdown
        v-for="(tab, index) in tabs"
        :key="tab.path"
        trigger="contextmenu"
        @command="(command) => handleTabCommand(command, tab.path)"
      >
        <div :class="['tab-item', { active: tab.path === currentPath }]" @click="go(tab.path)">
          <span class="tab-dot"></span>
          <span class="tab-title">{{ tab.title }}</span>
          <el-icon v-if="index > 0" class="tab-close" @click.stop="close(tab.path)">
            <Close />
          </el-icon>
        </div>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="current" :disabled="index === 0">关闭当前</el-dropdown-item>
            <el-dropdown-item command="left" :disabled="index <= 1">关闭左侧</el-dropdown-item>
            <el-dropdown-item command="right" :disabled="index === tabs.length - 1"
              >关闭右侧</el-dropdown-item
            >
            <el-dropdown-item command="others" :disabled="tabs.length <= 2"
              >关闭其它</el-dropdown-item
            >
            <el-dropdown-item command="all" divided :disabled="tabs.length <= 1"
              >全部关闭</el-dropdown-item
            >
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
    <el-icon v-show="scrollable.right" class="tabs-arrow" @click="scrollTabs(1)">
      <ArrowRight />
    </el-icon>
    <el-dropdown v-if="tabs.length > 1" trigger="click" @command="handleCommand">
      <el-icon class="tabs-more">
        <ArrowDown />
      </el-icon>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item command="current">关闭当前</el-dropdown-item>
          <el-dropdown-item command="others">关闭其它</el-dropdown-item>
          <el-dropdown-item command="all">全部关闭</el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>
</template>

<style scoped>
.tabs-bar {
  height: 40px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  background: var(--bg-card);
  border-bottom: 1px solid var(--border);
}

.tabs-list {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  overflow-x: auto;
  scrollbar-width: none;
}

.tabs-list :deep(.el-dropdown) {
  flex-shrink: 0;
  display: flex;
}

.tabs-list::-webkit-scrollbar {
  height: 0;
}

.tab-item {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  flex-shrink: 0;
  padding: 0 12px;
  border-bottom: 2px solid transparent;
  font-size: 13px;
  color: var(--text-2);
  cursor: pointer;
  transition:
    color 0.2s,
    background-color 0.2s,
    border-color 0.2s;
}

.tab-item:hover {
  background: var(--bg-soft);
  color: var(--brand);
}

.tab-item.active {
  background: var(--brand-soft);
  border-bottom-color: var(--brand);
  color: var(--brand);
  font-weight: 600;
}

.tab-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--border-strong);
}

.tab-item.active .tab-dot {
  background: var(--brand);
}

.tab-close {
  font-size: 12px;
  padding: 2px;
  border-radius: 4px;
  color: var(--text-3);
}

.tab-close:hover {
  background: color-mix(in srgb, var(--brand) 16%, transparent);
  color: var(--brand);
}

.tabs-more,
.tabs-arrow {
  flex-shrink: 0;
  font-size: 14px;
  padding: 4px;
  border-radius: 6px;
  color: var(--text-3);
  cursor: pointer;
}

.tabs-more:hover,
.tabs-arrow:hover {
  background: var(--bg-soft);
  color: var(--text-2);
}
</style>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Close, ArrowDown, ArrowLeft, ArrowRight } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()

// 第一个标签是首页,固定不可关闭
const tabs = ref([])

// 标了 tabKey 的路由(如公告整页表单)不再开新标签,归到指定标签下
const currentPath = computed(() => route.meta?.tabKey || route.path)

const titleOf = (target) =>
  target.meta?.title || target.meta?.breadcrumb?.at(-1)?.title || target.path

// 溢出的标签靠左右箭头翻,滚动条是藏起来的,滚到两头就隐掉对应箭头
const tabsList = ref(null)
const scrollable = ref({ left: false, right: false })

const updateScrollState = () => {
  const el = tabsList.value
  if (!el) return
  scrollable.value = {
    left: el.scrollLeft > 1,
    right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
  }
}

// 步长按第一个标签的宽度,点一下大概翻过去一个
const scrollTabs = (direction) => {
  const el = tabsList.value
  if (!el) return
  const step = (el.firstElementChild?.offsetWidth || 120) + 4
  el.scrollBy({ left: direction * step, behavior: 'smooth' })
}

// 当前标签被挤出可视区时顺手带回来,只动横向,不碰页面纵向滚动
const scrollActiveIntoView = () => {
  const el = tabsList.value
  const active = el?.querySelector('.tab-item.active')
  if (!active) return
  // 两个矩形直接比,不依赖 offsetParent 是谁
  const box = el.getBoundingClientRect()
  const tab = active.getBoundingClientRect()
  if (tab.left < box.left) {
    el.scrollLeft -= box.left - tab.left + 8
  } else if (tab.right > box.right) {
    el.scrollLeft += tab.right - box.right + 8
  }
}

watch(tabs, () => nextTick(() => updateScrollState()), { deep: true })
watch(currentPath, () => nextTick(scrollActiveIntoView))

onMounted(() => {
  window.addEventListener('resize', updateScrollState)
  updateScrollState()
})
onBeforeUnmount(() => window.removeEventListener('resize', updateScrollState))

watch(
  () => route.path,
  () => {
    if (!route.matched.length) return
    if (!tabs.value.some((tab) => tab.path === currentPath.value)) {
      tabs.value.push({ path: currentPath.value, title: titleOf(route) })
    }
  },
  { immediate: true },
)

const go = (path) => {
  if (path !== currentPath.value) router.push(path)
}

// 关掉的是当前页时,自动落到相邻标签
const close = (path) => {
  const index = tabs.value.findIndex((tab) => tab.path === path)
  if (index <= 0) return
  tabs.value.splice(index, 1)
  if (path !== currentPath.value) return
  const next = tabs.value[index] || tabs.value[index - 1]
  if (next) router.push(next.path)
}

// 右键菜单:以右键点中的标签为基准关闭
const handleTabCommand = (command, path) => {
  const index = tabs.value.findIndex((tab) => tab.path === path)
  if (index < 0) return
  const affix = tabs.value[0]

  if (command === 'current') {
    close(path)
    return
  }
  if (command === 'all') {
    tabs.value = [affix]
    if (route.path !== affix.path) router.push(affix.path)
    return
  }

  // 首页固定保留,其余按基准位置筛选
  tabs.value = tabs.value.filter((tab, i) => {
    if (i === 0) return true
    if (command === 'left') return i >= index
    if (command === 'right') return i <= index
    return i === index
  })
  if (!tabs.value.some((tab) => tab.path === currentPath.value)) router.push(path)
}

const handleCommand = (command) => {
  if (command === 'current') {
    close(currentPath.value)
    return
  }
  const affix = tabs.value[0]
  if (!affix) return
  if (command === 'others') {
    tabs.value = tabs.value.filter((tab) => tab === affix || tab.path === currentPath.value)
  } else if (command === 'all') {
    tabs.value = [affix]
    if (currentPath.value !== affix.path) router.push(affix.path)
  }
}
</script>
