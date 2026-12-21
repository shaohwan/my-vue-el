<template>
  <div class="profile-page">
    <el-row :gutter="12">
      <el-col :xs="24" :sm="24" :md="9" :lg="6">
        <el-card class="panel" shadow="never">
          <template #header>个人信息</template>
          <div class="avatar-section">
            <el-upload
              class="avatar-uploader"
              :show-file-list="false"
              :before-upload="beforeAvatarUpload"
              :http-request="uploadAvatar"
            >
              <div class="avatar-box">
                <img v-if="user.avatar" :src="user.avatar" alt="头像" class="avatar" />
                <div v-else class="avatar-placeholder">
                  {{ getFirstLetter(user.username) }}
                </div>
                <div class="avatar-mask">更换头像</div>
              </div>
            </el-upload>
          </div>
          <ul class="info-list">
            <li v-for="item in infoItems" :key="item.label">
              <span class="label">
                <el-icon class="label-icon"><component :is="item.icon" /></el-icon>
                {{ item.label }}
              </span>
              <span class="value">{{ item.value }}</span>
            </li>
          </ul>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="24" :md="15" :lg="18">
        <el-card class="panel" shadow="never">
          <template #header>基本信息</template>
          <el-tabs v-model="activeTab">
            <el-tab-pane label="基本资料" name="basic">
              <el-form
                :model="profileForm"
                :rules="profileRules"
                ref="profileFormRef"
                label-width="90px"
                class="tab-form"
              >
                <el-form-item label="姓名" prop="realName">
                  <el-input v-model="profileForm.realName" placeholder="请输入姓名" />
                </el-form-item>
                <el-form-item label="手机" prop="phone">
                  <el-input v-model="profileForm.phone" placeholder="请输入手机号" />
                </el-form-item>
                <el-form-item label="邮箱" prop="email">
                  <el-input v-model="profileForm.email" placeholder="请输入邮箱" />
                </el-form-item>
                <el-form-item label="性别" prop="gender">
                  <el-radio-group v-model="profileForm.gender">
                    <el-radio :value="0">男</el-radio>
                    <el-radio :value="1">女</el-radio>
                    <el-radio :value="2">未知</el-radio>
                  </el-radio-group>
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="saveProfile">
                    <el-icon class="icon"><Check /></el-icon>
                    保存
                  </el-button>
                </el-form-item>
              </el-form>
            </el-tab-pane>

            <el-tab-pane label="修改密码" name="password">
              <el-form
                :model="passwordForm"
                :rules="passwordRules"
                ref="passwordFormRef"
                label-width="90px"
                class="tab-form"
              >
                <el-form-item label="原密码" prop="oldPassword">
                  <el-input
                    v-model="passwordForm.oldPassword"
                    type="password"
                    show-password
                    placeholder="请输入原密码"
                  />
                </el-form-item>
                <el-form-item label="新密码" prop="newPassword">
                  <el-input
                    v-model="passwordForm.newPassword"
                    type="password"
                    show-password
                    placeholder="请输入新密码"
                  />
                </el-form-item>
                <el-form-item label="确认密码" prop="confirmPassword">
                  <el-input
                    v-model="passwordForm.confirmPassword"
                    type="password"
                    show-password
                    placeholder="请再次输入新密码"
                  />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="savePassword">
                    <el-icon class="icon"><Lock /></el-icon>
                    修改密码
                  </el-button>
                </el-form-item>
              </el-form>
            </el-tab-pane>

            <el-tab-pane label="个人签名" name="signature">
              <div class="signature-panel">
                <p class="signature-tip">我的签名（可直接在画布上签名，完成后点击保存）</p>
                <canvas
                  ref="canvasRef"
                  class="signature-canvas"
                  @pointerdown="startDraw"
                  @pointermove="draw"
                  @pointerup="endDraw"
                  @pointercancel="endDraw"
                  @pointerleave="endDraw"
                ></canvas>
                <div class="signature-actions">
                  <el-button type="primary" @click="saveSignature">
                    <el-icon class="icon"><Check /></el-icon>
                    保存
                  </el-button>
                  <el-button @click="clearSignature">
                    <el-icon class="icon"><RefreshLeft /></el-icon>
                    重写
                  </el-button>
                </div>
              </div>
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.panel {
  height: 100%;
}

.icon {
  margin-right: 4px;
}

.avatar-section {
  display: flex;
  justify-content: center;
  padding: 16px 0 24px;
}

.avatar-box {
  position: relative;
  width: 140px;
  height: 140px;
  border-radius: 50%;
  overflow: hidden;
  cursor: pointer;
}

.avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-placeholder {
  width: 100%;
  height: 100%;
  background-color: var(--brand);
  color: var(--el-bg-color);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
  font-weight: 600;
}

/* 头像上悬浮提示更换,不额外占位 */
.avatar-mask {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: var(--el-bg-color);
  background: color-mix(in srgb, #000 45%, transparent);
  opacity: 0;
  transition: opacity 0.2s;
}

.avatar-box:hover .avatar-mask {
  opacity: 1;
}

.info-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.info-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 2px;
  border-bottom: 1px solid var(--border);
  font-size: 14px;
}

.info-list li:last-child {
  border-bottom: none;
}

.label {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--text-2);
  white-space: nowrap;
}

.label-icon {
  color: var(--text-3);
}

.value {
  color: var(--text-1);
  text-align: right;
  word-break: break-all;
}

.tab-form {
  max-width: 760px;
}

.signature-panel {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 16px;
}

.signature-tip {
  margin: 0 0 12px;
  font-weight: 600;
  color: var(--text-2);
}

.signature-canvas {
  display: block;
  width: 100%;
  height: 240px;
  border: 1px dashed var(--border);
  border-radius: 8px;
  background: var(--el-bg-color);
  /* 触屏下画笔拖动不触发页面滚动 */
  touch-action: none;
  cursor: crosshair;
}

.signature-actions {
  margin-top: 16px;
}
</style>

<script setup>
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'
import service from '@/utils/request'
import { ElMessage } from 'element-plus'
import {
  User,
  Postcard,
  Cellphone,
  Message,
  OfficeBuilding,
  PriceTag,
  Calendar,
} from '@element-plus/icons-vue'

const authStore = useAuthStore()
const router = useRouter()
const activeTab = ref('basic')

const user = ref({
  username: '',
  realName: '',
  phone: '',
  email: '',
  avatar: '',
  gender: 0,
  signature: '',
  orgName: '',
  positions: [],
  createTime: '',
})

// 左侧只读概览,没有值时统一显示斜杠,与参考图保持一致
const infoItems = computed(() => [
  { label: '用户名', icon: User, value: user.value.username || '/' },
  { label: '姓名', icon: Postcard, value: user.value.realName || '/' },
  { label: '手机号码', icon: Cellphone, value: user.value.phone || '/' },
  { label: '用户邮箱', icon: Message, value: user.value.email || '/' },
  { label: '所属机构', icon: OfficeBuilding, value: user.value.orgName || '/' },
  {
    label: '所属岗位',
    icon: PriceTag,
    value: user.value.positions?.length ? user.value.positions.map((p) => p.name).join('、') : '/',
  },
  { label: '创建日期', icon: Calendar, value: user.value.createTime || '/' },
])

const profileFormRef = ref(null)
const profileForm = ref({ realName: '', phone: '', email: '', gender: 0 })
const profileRules = {
  realName: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的手机号', trigger: 'blur' },
  ],
  email: [{ type: 'email', message: '请输入正确的邮箱地址', trigger: ['blur', 'change'] }],
}

const passwordFormRef = ref(null)
const passwordForm = ref({ oldPassword: '', newPassword: '', confirmPassword: '' })
const passwordRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 32, message: '密码长度 6-32 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== passwordForm.value.newPassword) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
}

const getFirstLetter = (username) => (username ? username.charAt(0).toUpperCase() : '')

const beforeAvatarUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  const isLt2M = file.size / 1024 / 1024 < 2
  if (!isImage) ElMessage.error('请上传图片文件！')
  if (!isLt2M) ElMessage.error('图片大小不能超过 2MB！')
  return isImage && isLt2M
}

const uploadAvatar = async ({ file }) => {
  const formData = new FormData()
  formData.append('avatar', file)
  const response = await service.put('/api/user/avatar', formData)
  user.value.avatar = response.url
  ElMessage.success('头像上传成功')
}

const fetchUserProfile = async () => {
  const response = await service.get('/api/user/profile', {
    params: { username: authStore.username },
  })
  user.value = response
  profileForm.value = {
    realName: response.realName || '',
    phone: response.phone || '',
    email: response.email || '',
    gender: response.gender ?? 0,
  }
}

const saveProfile = async () => {
  await profileFormRef.value.validate()
  await service.put('/api/user/profile', {
    username: user.value.username,
    ...profileForm.value,
  })
  ElMessage.success('个人信息更新成功')
  await fetchUserProfile()
}

const savePassword = async () => {
  await passwordFormRef.value.validate()
  await service.put('/api/user/password', {
    username: user.value.username,
    oldPassword: passwordForm.value.oldPassword,
    newPassword: passwordForm.value.newPassword,
  })
  passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
  passwordFormRef.value?.clearValidate()
  // 密码已改,当前会话不再可信,强制重新登录
  service.post('/api/auth/logout', { username: user.value.username })
  authStore.logout()
  ElMessage.success('密码修改成功，即将退出登录')
  router.push('/login')
}

/* ---------- 手写签名 ---------- */
const canvasRef = ref(null)
let ctx = null
let drawing = false
let lastPoint = null

// canvas 读不到 CSS 变量,自己取当前主题的正文色,否则暗色下黑字看不见
const inkColor = () =>
  getComputedStyle(document.documentElement).getPropertyValue('--text-1').trim() || '#000'

const getPoint = (event) => {
  const rect = canvasRef.value.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

const initCanvas = () => {
  const canvas = canvasRef.value
  if (!canvas) return
  // 按设备像素比放大画布,避免高分屏下笔迹发虚
  const dpr = window.devicePixelRatio || 1
  const rect = canvas.getBoundingClientRect()
  canvas.width = rect.width * dpr
  canvas.height = rect.height * dpr
  ctx = canvas.getContext('2d')
  ctx.scale(dpr, dpr)
  ctx.lineWidth = 2.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = inkColor()
  restoreSignature()
}

// 回填已保存的签名,注意重设宽高会清空画布所以要等 onload
const restoreSignature = () => {
  if (!user.value.signature || !ctx) return
  const img = new Image()
  img.onload = () => {
    const rect = canvasRef.value.getBoundingClientRect()
    ctx.drawImage(img, 0, 0, rect.width, rect.height)
  }
  img.src = user.value.signature
}

const startDraw = (event) => {
  if (!ctx) initCanvas()
  drawing = true
  lastPoint = getPoint(event)
  canvasRef.value.setPointerCapture(event.pointerId)
}

const draw = (event) => {
  if (!drawing || !ctx) return
  const point = getPoint(event)
  ctx.beginPath()
  ctx.moveTo(lastPoint.x, lastPoint.y)
  ctx.lineTo(point.x, point.y)
  ctx.stroke()
  lastPoint = point
}

const endDraw = () => {
  drawing = false
}

const saveSignature = async () => {
  if (!ctx) return
  const dataUrl = canvasRef.value.toDataURL('image/png')
  await service.put('/api/user/signature', { signature: dataUrl })
  user.value.signature = dataUrl
  ElMessage.success('签名已保存')
}

const clearSignature = async () => {
  if (!ctx) return
  const rect = canvasRef.value.getBoundingClientRect()
  ctx.clearRect(0, 0, rect.width, rect.height)
  await service.put('/api/user/signature', { signature: '' })
  user.value.signature = ''
  ElMessage.success('签名已清除')
}

// 画布在未展开的 tab 里量不到宽度,切到签名页时重新初始化
watch(activeTab, (tab) => {
  if (tab === 'signature') nextTick(initCanvas)
})

onMounted(() => {
  fetchUserProfile()
})
</script>
