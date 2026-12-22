<template>
  <header class="custom-header">
    <div class="header-left">
      <el-icon
        class="icon-btn"
        :title="settingStore.asideCollapsed ? '展开侧栏' : '折叠侧栏'"
        @click="toggleAside"
      >
        <Expand v-if="settingStore.asideCollapsed" />
        <Fold v-else />
      </el-icon>
      <el-icon class="icon-btn" title="刷新当前页" @click="$emit('refresh')">
        <Refresh />
      </el-icon>
      <Breadcrumb v-if="settingStore.showBreadcrumb" />
    </div>
    <div class="header-right">
      <MenuSearch />
      <NoticeBell />
      <el-icon class="icon-btn" title="布局设置" @click="settingVisible = true">
        <Setting />
      </el-icon>
      <el-icon
        class="icon-btn"
        :title="isFullscreen ? '退出全屏' : '全屏'"
        @click="toggleFullscreen"
      >
        <FullScreen />
      </el-icon>
      <div class="user-menu" v-if="authStore.isLoggedIn">
        <el-dropdown trigger="click" @command="handleDropdownCommand">
          <span class="user-trigger">
            <span class="avatar-circle">{{ getFirstLetter(authStore.username) }}</span>
            <span class="user-name">{{ authStore.username }}</span>
            <el-icon class="caret">
              <ArrowDown />
            </el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">
                <el-icon><User /></el-icon><span class="menu-text">个人中心</span>
              </el-dropdown-item>
              <el-dropdown-item command="logout" divided>
                <el-icon><SwitchButton /></el-icon><span class="menu-text">退出登录</span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
  </header>

  <SettingDrawer :visible="settingVisible" @update:visible="settingVisible = $event" />
</template>

<style scoped>
.custom-header {
  height: 56px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 0 16px;
  background: var(--bg-card);
  border-bottom: 1px solid var(--border);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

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

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-menu {
  display: flex;
  align-items: center;
}

.user-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px 4px 4px;
  border-radius: 20px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.user-trigger:hover {
  background: var(--bg-soft);
}

.user-name {
  font-size: 13px;
  color: var(--text-2);
}

.caret {
  font-size: 12px;
  color: var(--text-3);
}

.avatar-circle {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
}

/* 下拉面板挂在 body 上,深选不到,间距只能给 slot 里的文本自己加 */
.menu-text {
  margin-left: 6px;
}
</style>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'
import service from '@/utils/request'
import { ElMessageBox } from 'element-plus'
import {
  User,
  ArrowDown,
  Expand,
  Fold,
  FullScreen,
  Refresh,
  Setting,
  SwitchButton,
} from '@element-plus/icons-vue'
import Breadcrumb from './Breadcrumb.vue'
import MenuSearch from './MenuSearch.vue'
import NoticeBell from './NoticeBell.vue'
import SettingDrawer from './SettingDrawer.vue'
import { useSettingStore } from '@/stores/setting'

defineEmits(['refresh'])

const authStore = useAuthStore()
const router = useRouter()
const settingStore = useSettingStore()

const isFullscreen = ref(false)
const settingVisible = ref(false)

// 侧栏折叠:状态存 store,刷新后保持
const toggleAside = () => {
  settingStore.update({ asideCollapsed: !settingStore.asideCollapsed })
}

const syncFullscreen = () => {
  isFullscreen.value = !!document.fullscreenElement
}

const toggleFullscreen = () => {
  if (document.fullscreenElement) {
    document.exitFullscreen()
  } else {
    document.documentElement.requestFullscreen()
  }
}

onMounted(() => document.addEventListener('fullscreenchange', syncFullscreen))
onBeforeUnmount(() => document.removeEventListener('fullscreenchange', syncFullscreen))

// 获取用户名首字母并转换为大写
const getFirstLetter = (username) => {
  return username ? username.charAt(0).toUpperCase() : ''
}

// 下拉菜单处理
const handleDropdownCommand = (command) => {
  if (command === 'profile') {
    router.push('/home/profile')
  } else if (command === 'logout') {
    handleLogout(true)
  }
}

// 退出登录
const handleLogout = (withConfirm = false) => {
  if (withConfirm) {
    ElMessageBox.confirm(`是否确认退出当前用户 ${authStore.username}？`, '退出确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
      .then(() => {
        performLogout()
      })
      .catch(() => {
        // 用户取消退出
      })
  } else {
    performLogout()
  }
}

// 执行退出登录逻辑
const performLogout = () => {
  service.post('/api/auth/logout', { username: authStore.username })
  authStore.logout()
  router.push('/login')
}
</script>
