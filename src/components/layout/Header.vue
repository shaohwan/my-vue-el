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
              <el-dropdown-item command="profile">个人中心</el-dropdown-item>
              <el-dropdown-item command="changePassword">修改密码</el-dropdown-item>
              <el-dropdown-item command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
  </header>

  <SettingDrawer :visible="settingVisible" @update:visible="settingVisible = $event" />

  <!-- 修改密码对话框 -->
  <el-dialog title="修改密码" v-model="dialogVisible" width="30%" :before-close="handleDialogClose">
    <el-form :model="passwordForm" :rules="passwordRules" ref="passwordFormRef" label-width="100px">
      <el-form-item label="旧密码" prop="oldPassword">
        <el-input
          v-model="passwordForm.oldPassword"
          type="password"
          placeholder="请输入旧密码"
          show-password
        />
      </el-form-item>
      <el-form-item label="新密码" prop="newPassword">
        <el-input
          v-model="passwordForm.newPassword"
          type="password"
          placeholder="请输入新密码"
          show-password
        />
      </el-form-item>
      <el-form-item label="确认新密码" prop="confirmPassword">
        <el-input
          v-model="passwordForm.confirmPassword"
          type="password"
          placeholder="请再次输入新密码"
          show-password
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="handleDialogClose">取消</el-button>
      <el-button type="primary" @click="submitChangePassword">确定</el-button>
    </template>
  </el-dialog>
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
</style>

<script setup>
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'
import service from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowDown, Expand, Fold, FullScreen, Refresh, Setting } from '@element-plus/icons-vue'
import Breadcrumb from './Breadcrumb.vue'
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
  } else if (command === 'changePassword') {
    showChangePasswordDialog()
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

// 修改密码对话框
const dialogVisible = ref(false)
const passwordFormRef = ref(null)
const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const passwordRules = {
  oldPassword: [{ required: true, message: '请输入旧密码', trigger: 'blur' }],
  newPassword: [{ required: true, message: '请输入新密码', trigger: 'blur' }],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== passwordForm.newPassword) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
}

const showChangePasswordDialog = () => {
  dialogVisible.value = true
}

const handleDialogClose = () => {
  dialogVisible.value = false
  passwordFormRef.value.resetFields() // 重置表单
}

const submitChangePassword = () => {
  passwordFormRef.value.validate((valid) => {
    if (valid) {
      service
        .put('/api/user/password', {
          username: authStore.username,
          oldPassword: passwordForm.oldPassword,
          newPassword: passwordForm.newPassword,
        })
        .then(() => {
          ElMessage.success('密码修改成功，即将退出登录')
          dialogVisible.value = false
          passwordFormRef.value.resetFields()
          // 强制退出登录，无需确认
          handleLogout(false)
        })
    }
  })
}
</script>
