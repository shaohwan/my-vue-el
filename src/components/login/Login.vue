<template>
  <div class="login-page">
    <div class="login-backdrop">
      <span class="blob blob-1"></span>
      <span class="blob blob-2"></span>
      <span class="grid"></span>
    </div>

    <div class="login-card">
      <div class="login-brand">
        <div class="brand-logo">M</div>
        <div>
          <h1 class="title">管理系统</h1>
          <p class="subtitle">欢迎回来，请登录您的账号</p>
        </div>
      </div>

      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
        @submit.prevent="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
            size="large"
            :prefix-icon="User"
            clearable
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            size="large"
            :prefix-icon="Lock"
            show-password
            clearable
            @keyup.enter="handleLogin"
          />
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            @click="handleLogin"
            class="login-button"
            size="large"
            :loading="submitting"
          >
            登 录
          </el-button>
        </el-form-item>

        <div class="login-footer">
          <el-checkbox v-model="rememberMe">记住我</el-checkbox>
          <el-link type="primary" :underline="false" @click="forgotVisible = true"
            >忘记密码?</el-link
          >
        </div>
      </el-form>
    </div>

    <ForgotPassword v-model="forgotVisible" :username="loginForm.username" @success="onReseted" />
  </div>
</template>

<style scoped>
.login-page {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  overflow: hidden;
  background: var(--bg-page);
}

.login-backdrop {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      900px 520px at 12% 15%,
      color-mix(in srgb, var(--brand) 28%, transparent),
      transparent 60%
    ),
    radial-gradient(
      820px 520px at 88% 85%,
      color-mix(in srgb, var(--brand-strong) 26%, transparent),
      transparent 60%
    ),
    linear-gradient(135deg, var(--brand-soft) 0%, var(--bg-page) 45%, var(--bg-card) 100%);
}

.login-backdrop .grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(color-mix(in srgb, var(--brand) 7%, transparent) 1px, transparent 1px),
    linear-gradient(90deg, color-mix(in srgb, var(--brand) 7%, transparent) 1px, transparent 1px);
  background-size: 40px 40px;
  mask-image: radial-gradient(circle at 50% 45%, #000 30%, transparent 85%);
}

.login-backdrop .blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(60px);
  opacity: 0.55;
  animation: float 9s ease-in-out infinite;
}

.blob-1 {
  width: 320px;
  height: 320px;
  left: -60px;
  top: -80px;
  background: color-mix(in srgb, var(--brand) 60%, var(--bg-card));
}

.blob-2 {
  width: 360px;
  height: 360px;
  right: -80px;
  bottom: -100px;
  background: color-mix(in srgb, var(--brand) 40%, var(--bg-card));
  animation-delay: -4s;
}

.login-card {
  position: relative;
  width: 100%;
  max-width: 420px;
  padding: 36px 32px 28px;
  background: color-mix(in srgb, var(--bg-card) 92%, transparent);
  backdrop-filter: blur(12px);
  border: 1px solid color-mix(in srgb, var(--bg-card) 80%, transparent);
  border-radius: 20px;
  box-shadow: var(--shadow-md);
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 28px;
}

.brand-logo {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 800;
  color: #fff;
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
  box-shadow: 0 10px 24px color-mix(in srgb, var(--brand) 35%, transparent);
}

.title {
  font-size: 22px;
  font-weight: 700;
  color: var(--text-1);
}

.subtitle {
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-3);
}

.login-button,
.login-button:hover,
.login-button:focus {
  width: 100%;
  height: 46px;
  margin-top: 6px;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  letter-spacing: 4px;
  color: #fff;
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
  box-shadow: 0 10px 24px color-mix(in srgb, var(--brand) 35%, transparent);
}

.login-button:hover {
  filter: brightness(1.06);
}

.login-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
  font-size: 13px;
}

:deep(.el-form-item) {
  margin-bottom: 18px;
}

:deep(.el-input__wrapper) {
  height: 46px;
  border-radius: 12px;
  padding: 0 14px;
}

:deep(.el-input__prefix) {
  display: flex;
  align-items: center;
  margin-right: 8px;
  color: var(--text-3);
}

@keyframes float {
  0%,
  100% {
    transform: translateY(0);
  }

  50% {
    transform: translateY(-18px);
  }
}

@media (max-height: 620px) {
  .login-card {
    padding: 24px 24px 20px;
  }

  .login-brand {
    margin-bottom: 18px;
  }
}
</style>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useSettingStore } from '@/stores/setting'
import { User, Lock } from '@element-plus/icons-vue'
import { loadMenuAndRoutes } from '@/router'
import service from '@/utils/request'
import { ElMessage } from 'element-plus'
import ForgotPassword from './ForgotPassword.vue'

const loginFormRef = ref(null)
const router = useRouter()
const authStore = useAuthStore()
const settingStore = useSettingStore()

const loginForm = ref({
  username: '',
  password: '',
})

// 没有规则时 validate 会直接放行,空账号点了只能等后端报错
const loginRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

const rememberMe = ref(false)
const submitting = ref(false)
const forgotVisible = ref(false)

// 重置成功后把账号回填到登录框,密码清掉,免得拿旧密码再撞一次
const onReseted = (username) => {
  loginForm.value.username = username
  loginForm.value.password = ''
  ElMessage.success('密码已重置,请用新密码登录')
}

const handleLogin = async () => {
  const valid = await loginFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const response = await service.post('/api/auth/login', {
      username: loginForm.value.username,
      password: loginForm.value.password,
      rememberMe: rememberMe.value,
    })
    authStore.login(
      response.username,
      response.accessToken,
      response.refreshToken,
      rememberMe.value,
    )
    // 先把这个人的偏好就位并与后端对齐再进系统,避免进去之后主题跳两次
    settingStore.switchUser(response.username)
    await settingStore.syncFromServer()
    await loadMenuAndRoutes()
    router.push('/home')
    ElMessage.success('登录成功')
  } finally {
    submitting.value = false
  }
}
</script>
