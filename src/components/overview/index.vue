<template>
  <div class="overview">
    <!-- 欢迎区 -->
    <section class="hero">
      <div class="hero-text">
        <h1 class="hero-title">{{ greeting }}，{{ userInitial }}</h1>
        <p class="hero-sub">这是系统首页，所有用户登录后默认进入，内容随布局设置自适应。</p>
        <div class="hero-meta">
          <span
            ><el-icon><Monitor /></el-icon>前端 Vue 3 + Element Plus</span
          >
          <span
            ><el-icon><Coin /></el-icon>后端 Spring Boot 3</span
          >
          <span
            ><el-icon><MagicStick /></el-icon>AI AgentScope + {{ model }}</span
          >
        </div>
      </div>
      <div class="hero-side">
        <Weather />
        <div class="hero-badge">
          <el-icon><HomeFilled /></el-icon>
          <span>Dashboard</span>
        </div>
      </div>
    </section>

    <div class="grid">
      <!-- 仓库地址 -->
      <section class="card">
        <header class="card-head">
          <el-icon class="card-icon"><Files /></el-icon>
          <span class="card-title">项目仓库</span>
        </header>
        <ul class="repo-list">
          <li v-for="repo in repos" :key="repo.label" class="repo-item">
            <div class="repo-top">
              <span class="repo-label">{{ repo.label }}</span>
              <div class="repo-actions">
                <button class="mini-btn" @click="copy(repo.url)">复制</button>
                <button class="mini-btn ghost" @click="open(repo.url)">打开</button>
              </div>
            </div>
            <code class="repo-url">{{ repo.url }}</code>
          </li>
        </ul>
      </section>

      <!-- 技术栈 -->
      <section class="card">
        <header class="card-head">
          <el-icon class="card-icon"><Cpu /></el-icon>
          <span class="card-title">技术栈</span>
        </header>
        <div class="stack-group">
          <span class="stack-tag">后端</span>
          <div class="chips">
            <span v-for="s in backendStack" :key="s" class="chip">{{ s }}</span>
          </div>
        </div>
        <div class="stack-group">
          <span class="stack-tag">前端</span>
          <div class="chips">
            <span v-for="s in frontendStack" :key="s" class="chip">{{ s }}</span>
          </div>
        </div>
      </section>

      <!-- 快捷入口 -->
      <section class="card">
        <header class="card-head">
          <el-icon class="card-icon"><Grid /></el-icon>
          <span class="card-title">快捷入口</span>
        </header>
        <div class="shortcuts">
          <button
            v-for="link in availableShortcuts"
            :key="link.path"
            class="shortcut"
            @click="go(link.path)"
          >
            <el-icon class="shortcut-icon"><component :is="link.icon" /></el-icon>
            <span>{{ link.name }}</span>
          </button>
        </div>
      </section>

      <!-- 功能导览:按当前用户的菜单权限动态生成 -->
      <section class="card">
        <header class="card-head">
          <el-icon class="card-icon"><Reading /></el-icon>
          <span class="card-title">功能导览</span>
        </header>
        <div v-if="navGroups.length" class="nav-groups">
          <div v-for="group in navGroups" :key="group.name" class="nav-group">
            <span class="nav-group-name">{{ group.name }}</span>
            <div class="chips">
              <button
                v-for="item in group.items"
                :key="item.path"
                class="chip link"
                @click="go(item.path)"
              >
                <el-icon v-if="item.icon" class="chip-icon">
                  <component :is="item.icon" />
                </el-icon>
                {{ item.name }}
              </button>
            </div>
          </div>
        </div>
        <p v-else class="empty-tip">暂无可访问的菜单</p>
      </section>

      <!-- 使用小贴士 -->
      <section class="card">
        <header class="card-head">
          <el-icon class="card-icon"><Star /></el-icon>
          <span class="card-title">使用小贴士</span>
        </header>
        <ul class="tips">
          <li v-for="tip in tips" :key="tip">{{ tip }}</li>
        </ul>
      </section>

      <!-- 项目特性 -->
      <section class="card">
        <header class="card-head">
          <el-icon class="card-icon"><MagicStick /></el-icon>
          <span class="card-title">项目特性</span>
        </header>
        <div class="chips">
          <span v-for="f in features" :key="f" class="chip">{{ f }}</span>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import service from '@/utils/request'
import {
  HomeFilled,
  Files,
  Cpu,
  Grid,
  User,
  ChatDotRound,
  Histogram,
  Menu,
  Reading,
  Star,
  MagicStick,
  Monitor,
  Coin,
} from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import Weather from './Weather.vue'

const router = useRouter()
const authStore = useAuthStore()

const model = 'GLM-4.5-Flash'
const userInitial = computed(() => authStore.username || '访客')

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 12) return '早上好'
  if (h < 18) return '下午好'
  return '晚上好'
})

const repos = [
  { label: '后端', url: 'https://github.com/shaohwan/my-springboot.git' },
  { label: '前端', url: 'https://github.com/shaohwan/my-vue-el.git' },
]

const backendStack = ['Spring Boot', 'Spring Security', 'JPA', 'Redis', 'JWT', 'AgentScope']
const frontendStack = ['Vue 3', 'Vite', 'Element Plus', 'Pinia', 'ECharts', 'Axios']

const shortcuts = [
  { name: '个人中心', path: '/home/profile', icon: User },
  { name: '智能聊天', path: '/ai/index', icon: ChatDotRound },
  { name: '数据图表', path: '/chart/index', icon: Histogram },
  { name: '菜单管理', path: '/auth/permission/index', icon: Menu },
]

// 动态路由按菜单授权生成,未授权的入口不显示,避免点了跳不过去
const availableShortcuts = computed(() =>
  shortcuts.filter((link) => router.resolve(link.path).matched.length > 0),
)

const copy = async (text) => {
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success('已复制到剪贴板')
  } catch {
    ElMessage.warning('复制失败，请手动选择文本')
  }
}

const open = (url) => window.open(url, '_blank', 'noopener')
const go = (path) => router.push(path)

// 功能导览:复用菜单树接口,只展示当前用户真正有权限的页面
const menuTree = ref([])
const normalizePath = (url) =>
  `/${String(url)
    .trim()
    .replace(/^\/+|\/+$/g, '')}`
const collectLeaves = (nodes = []) =>
  nodes.flatMap((node) => {
    if (node.type !== 0) return []
    if (node.url?.trim())
      return [{ name: node.name, icon: node.icon, path: normalizePath(node.url) }]
    return collectLeaves(node.children)
  })
const navGroups = computed(() =>
  menuTree.value
    .map((root) => ({
      name: root.name,
      items: root.url?.trim()
        ? [{ name: root.name, icon: root.icon, path: normalizePath(root.url) }]
        : collectLeaves(root.children),
    }))
    .filter((group) => group.name !== '首页' && group.items.length)
    .slice(0, 4),
)

const tips = [
  '顶栏「布局设置」可切换主题模式、主题色、圆角、字号与紧凑模式',
  '标签栏支持右键批量关闭，首页标签固定不会被关掉',
  'AI 聊天支持多轮上下文，历史会话自动保存',
  '聊天输入 Enter 发送，Shift + Enter 换行',
]

const features = [
  'JWT 认证',
  'RBAC 权限',
  '操作日志',
  '定时任务',
  '文件存储',
  '数据看板',
  'AI 对话',
  '主题配置',
]

onMounted(async () => {
  try {
    const tree = await service.get('/api/menu/tree', {
      params: { username: authStore.username || 'default' },
    })
    menuTree.value = Array.isArray(tree) ? tree : []
  } catch {
    menuTree.value = []
  }
})
</script>

<style scoped>
.overview {
  /* 字号跟随主题档位:其余尺寸基于 --font-size-base 推算 */
  --fs-xs: calc(var(--font-size-base, 14px) - 2px);
  --fs-sm: calc(var(--font-size-base, 14px) - 1px);
  --fs-md: var(--font-size-base, 14px);
  --fs-lg: calc(var(--font-size-base, 14px) + 1px);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 欢迎区 */
.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  padding: 24px 28px;
  border-radius: var(--radius-lg);
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
  color: #fff;
  box-shadow: var(--shadow-md);
}

.hero-title {
  font-size: calc(var(--font-size-base, 14px) + 12px);
  font-weight: 800;
}

.hero-sub {
  margin-top: 6px;
  font-size: var(--font-size-base, 14px);
  opacity: 0.9;
}

.hero-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin-top: 14px;
  font-size: var(--fs-xs);
  opacity: 0.92;
}

.hero-meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.hero-meta .el-icon {
  font-size: var(--fs-md);
}

.hero-side {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.hero-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: var(--radius-lg);
  background: rgba(255, 255, 255, 0.18);
  font-weight: 600;
  backdrop-filter: blur(6px);
}

/* 卡片网格:列宽撑满均分,高度随内容自然撑开;窄屏自动折行 */
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  align-content: start;
  gap: 16px;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
  padding: 18px 20px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--bg-card);
  box-shadow: var(--shadow-sm);
}

.card-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-icon {
  color: var(--brand);
  font-size: calc(var(--font-size-base, 14px) + 4px);
}

.card-title {
  font-size: var(--fs-lg);
  font-weight: 700;
  color: var(--text-1);
}

/* 仓库 */
.repo-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.repo-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-radius: var(--radius);
  background: var(--bg-soft);
}

.repo-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.repo-label {
  font-size: var(--fs-xs);
  color: var(--text-3);
}

.repo-url {
  font-family: 'JetBrains Mono', Consolas, monospace;
  font-size: var(--fs-xs);
  line-height: 1.5;
  color: var(--text-1);
  word-break: break-all;
}

.repo-actions {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

.mini-btn {
  height: 28px;
  padding: 0 12px;
  border: none;
  border-radius: var(--radius-sm);
  background: var(--brand);
  color: #fff;
  font-size: var(--fs-xs);
  cursor: pointer;
  transition: filter 0.2s;
}

.mini-btn.ghost {
  background: transparent;
  border: 1px solid var(--border-strong);
  color: var(--text-2);
}

.mini-btn:hover {
  filter: brightness(1.08);
}

/* 技术栈 */
.stack-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.stack-tag {
  flex-shrink: 0;
  padding: 3px 10px;
  border-radius: var(--radius-sm);
  background: var(--brand-soft);
  color: var(--brand);
  font-size: var(--fs-xs);
  font-weight: 600;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip {
  padding: 3px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg-soft);
  color: var(--text-2);
  font-size: var(--fs-xs);
}

/* 功能导览 */
.nav-groups {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.nav-group {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.nav-group-name {
  flex-shrink: 0;
  width: 64px;
  padding-top: 3px;
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--text-3);
}

.chip.link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  font-family: inherit;
  transition:
    border-color 0.2s,
    color 0.2s,
    background-color 0.2s;
}

.chip.link:hover {
  border-color: var(--brand-border);
  background: var(--brand-soft);
  color: var(--brand);
}

.chip-icon {
  font-size: var(--fs-sm);
}

.empty-tip {
  font-size: var(--fs-sm);
  color: var(--text-3);
  text-align: center;
  padding: 12px 0;
}

/* 小贴士 */
.tips {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tips li {
  position: relative;
  padding-left: 16px;
  font-size: var(--fs-sm);
  line-height: 1.5;
  color: var(--text-2);
}

.tips li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 7px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--brand);
  opacity: 0.6;
}

/* 快捷入口 */
.shortcuts {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.shortcut {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 16px 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg-soft);
  color: var(--text-1);
  font-size: var(--fs-sm);
  cursor: pointer;
  transition:
    border-color 0.2s,
    background-color 0.2s,
    transform 0.1s;
}

.shortcut:hover {
  border-color: var(--brand-border);
  background: var(--brand-soft);
  color: var(--brand);
}

.shortcut:active {
  transform: scale(0.97);
}

.shortcut-icon {
  font-size: calc(var(--font-size-base, 14px) + 8px);
  color: var(--brand);
}

/* 紧凑模式:收紧首页留白 */
html.compact .hero {
  padding: 16px 18px;
}

html.compact .overview {
  gap: 12px;
}

html.compact .grid {
  gap: 12px;
}

html.compact .card {
  padding: 14px 16px;
  gap: 10px;
}
</style>
