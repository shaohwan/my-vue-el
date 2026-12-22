<template>
  <el-popover
    v-model:visible="visible"
    placement="bottom-end"
    trigger="click"
    :width="440"
    :popper-style="{ padding: '10px' }"
  >
    <template #reference>
      <el-icon class="icon-btn" title="菜单搜索">
        <Search />
      </el-icon>
    </template>

    <el-input
      ref="inputRef"
      v-model="keyword"
      placeholder="搜索菜单,回车直接打开"
      clearable
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
      @keydown.enter.prevent="pick(matched[active])"
    >
      <template #prefix>
        <el-icon><Search /></el-icon>
      </template>
    </el-input>

    <div ref="listRef" class="search-list">
      <button
        v-for="(item, index) in matched"
        :key="item.path"
        class="search-item"
        :class="{ active: index === active }"
        @mouseenter="active = index"
        @click="pick(item)"
      >
        <el-icon class="search-item-icon">
          <component :is="item.icon || Menu" />
        </el-icon>
        <span class="search-item-name">
          <span v-for="(seg, i) in segments(item.name)" :key="i" :class="{ hit: seg.hit }">
            {{ seg.text }}
          </span>
        </span>
        <span v-if="item.group" class="search-item-group">{{ item.group }}</span>
      </button>
      <p v-if="!matched.length" class="search-empty">未找到匹配的菜单</p>
    </div>
  </el-popover>
</template>

<style scoped>
.icon-btn {
  font-size: 30px;
  padding: 6px;
  border-radius: 8px;
  color: var(--text-2);
  cursor: pointer;
  transition:
    background-color 0.2s,
    color 0.2s;
}

.icon-btn:hover {
  background: var(--bg-soft);
  color: var(--brand);
}

.search-list {
  margin-top: 8px;
  max-height: 340px;
  overflow-y: auto;
}

.search-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-1);
  font-family: inherit;
  font-size: inherit;
  text-align: left;
  cursor: pointer;
}

.search-item.active {
  background: var(--brand-soft);
  color: var(--brand);
}

.search-item-icon {
  flex-shrink: 0;
  font-size: 16px;
}

.search-item-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.search-item-name .hit {
  color: var(--brand);
  font-weight: 700;
}

.search-item-group {
  flex-shrink: 0;
  max-width: 40%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 12px;
  color: var(--text-3);
}

.search-empty {
  padding: 16px 0;
  font-size: 13px;
  text-align: center;
  color: var(--text-3);
}
</style>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Menu, Search } from '@element-plus/icons-vue'

const router = useRouter()

const visible = ref(false)
const keyword = ref('')
const active = ref(0)
const options = ref([])
const inputRef = ref(null)
const listRef = ref(null)

// 路由表不是响应式的,菜单是登录后动态注册的、退出时会重置,
// 所以每次打开面板重新取一遍,不建 computed 缓存
const buildOptions = () => {
  const seen = new Set()
  options.value = router
    .getRoutes()
    .filter((route) => {
      // 整页表单(如公告编辑)不是菜单入口,靠 tabKey 认出来
      if (!route.meta?.title || route.meta.tabKey || seen.has(route.path)) return false
      seen.add(route.path)
      return true
    })
    .map((route) => {
      const chain = route.meta.breadcrumb || []
      return {
        name: route.meta.title,
        path: route.path,
        icon: route.meta.icon || null,
        // 面包屑去掉自己那一节,剩下的就是所属分组
        group: chain
          .slice(0, -1)
          .map((item) => item.title)
          .join(' / '),
      }
    })
}

const matched = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return options.value
  return options.value.filter((item) =>
    `${item.name}${item.group}${item.path}`.toLowerCase().includes(kw),
  )
})

// 命中片段单独标色,不用 v-html,菜单名是库里来的
const segments = (text) => {
  const kw = keyword.value.trim()
  if (!kw) return [{ text, hit: false }]
  const parts = []
  const lower = text.toLowerCase()
  let from = 0
  let at = lower.indexOf(kw.toLowerCase())
  while (at !== -1) {
    if (at > from) parts.push({ text: text.slice(from, at), hit: false })
    parts.push({ text: text.slice(at, at + kw.length), hit: true })
    from = at + kw.length
    at = lower.indexOf(kw.toLowerCase(), from)
  }
  if (from < text.length) parts.push({ text: text.slice(from), hit: false })
  return parts
}

const move = (step) => {
  if (!matched.value.length) return
  active.value = (active.value + step + matched.value.length) % matched.value.length
  nextTick(() => {
    listRef.value?.querySelector('.search-item.active')?.scrollIntoView({ block: 'nearest' })
  })
}

const pick = (item) => {
  if (!item) return
  visible.value = false
  if (item.path !== router.currentRoute.value.path) router.push(item.path)
}

watch(keyword, () => {
  active.value = 0
})

watch(visible, (opened) => {
  if (!opened) {
    keyword.value = ''
    return
  }
  buildOptions()
  nextTick(() => inputRef.value?.focus())
})

onMounted(buildOptions)
</script>
