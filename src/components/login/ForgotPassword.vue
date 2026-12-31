<template>
  <el-dialog
    :model-value="modelValue"
    title="重置登录密码"
    width="440px"
    :close-on-click-modal="false"
    append-to-body
    @update:model-value="emit('update:modelValue', $event)"
    @open="onOpen"
    @closed="resetAll"
  >
    <el-steps :active="step" align-center finish-status="success" class="reset-steps">
      <el-step title="确认账号" />
      <el-step title="设置新密码" />
    </el-steps>

    <el-form
      v-if="step === 0"
      ref="accountFormRef"
      :model="accountForm"
      :rules="accountRules"
      label-position="top"
      @submit.prevent="sendCode"
    >
      <el-form-item label="登录账号" prop="username">
        <el-input
          v-model="accountForm.username"
          placeholder="请输入登录账号"
          :prefix-icon="User"
          clearable
          @keyup.enter="sendCode"
        />
      </el-form-item>
      <p class="reset-tip">验证码会寄到该账号绑定的邮箱,10 分钟内有效。收不到请联系管理员。</p>
    </el-form>

    <el-form
      v-else
      ref="resetFormRef"
      :model="resetForm"
      :rules="resetRules"
      label-position="top"
      @submit.prevent="submit"
    >
      <el-form-item label="邮箱验证码" prop="code">
        <div class="code-row">
          <el-input
            v-model="resetForm.code"
            placeholder="6 位数字验证码"
            maxlength="6"
            :prefix-icon="Message"
            @keyup.enter="submit"
          />
          <el-button
            link
            type="primary"
            :disabled="countdown > 0"
            :loading="sending"
            @click="sendCode"
          >
            {{ countdown > 0 ? `${countdown}s 后重发` : '重新发送' }}
          </el-button>
        </div>
      </el-form-item>
      <el-form-item label="新密码" prop="newPassword">
        <el-input
          v-model="resetForm.newPassword"
          type="password"
          placeholder="6-32 位"
          show-password
          clearable
          @keyup.enter="submit"
        />
      </el-form-item>
      <el-form-item label="确认新密码" prop="confirmPassword">
        <el-input
          v-model="resetForm.confirmPassword"
          type="password"
          placeholder="请再次输入新密码"
          show-password
          clearable
          @keyup.enter="submit"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button v-if="step === 1" @click="step = 0">上一步</el-button>
      <el-button @click="close">取消</el-button>
      <el-button v-if="step === 0" type="primary" :loading="sending" @click="sendCode">
        获取验证码
      </el-button>
      <el-button v-else type="primary" :loading="submitting" @click="submit">重置密码</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.reset-steps {
  margin-bottom: 20px;
}

.reset-tip {
  margin: -6px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-3);
}

.code-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
}

.code-row :deep(.el-input) {
  flex: 1;
}

.code-row :deep(.el-button) {
  flex: none;
  margin-left: 0;
}
</style>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Message, User } from '@element-plus/icons-vue'
import service from '@/utils/request'

const CODE_URL = '/api/auth/forgot-password/code'
const RESET_URL = '/api/auth/forgot-password/reset'
const RESEND_SECONDS = 60
// 163 单封实测要 6 秒上下,全局 10s 太紧,发码这一步单独放宽
const SEND_TIMEOUT = 30000

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  username: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'success'])

const step = ref(0)
const sending = ref(false)
const submitting = ref(false)
const countdown = ref(0)
let timer = null

const accountFormRef = ref(null)
const accountForm = ref({ username: '' })
const accountRules = {
  username: [{ required: true, message: '请输入登录账号', trigger: 'blur' }],
}

const resetFormRef = ref(null)
const resetForm = ref({ code: '', newPassword: '', confirmPassword: '' })
// 长度规则跟个人资料页保持一致,免得同一个人两处标准不一样
const resetRules = {
  code: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    { pattern: /^\d{6}$/, message: '验证码是 6 位数字', trigger: 'blur' },
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 32, message: '密码长度 6-32 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== resetForm.value.newPassword) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
}

const stopTimer = () => {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

const startCountdown = () => {
  stopTimer()
  countdown.value = RESEND_SECONDS
  timer = setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) stopTimer()
  }, 1000)
}

const close = () => emit('update:modelValue', false)

const onOpen = () => {
  // 登录框里已经打过账号,直接带过来
  accountForm.value.username = props.username
}

const resetAll = () => {
  stopTimer()
  countdown.value = 0
  step.value = 0
  sending.value = false
  submitting.value = false
  accountFormRef.value?.clearValidate()
  resetFormRef.value?.clearValidate()
  resetForm.value = { code: '', newPassword: '', confirmPassword: '' }
}

const sendCode = async () => {
  if (step.value === 0) {
    const valid = await accountFormRef.value.validate().catch(() => false)
    if (!valid) return
  }

  sending.value = true
  try {
    await service.post(
      CODE_URL,
      { username: accountForm.value.username },
      { timeout: SEND_TIMEOUT },
    )
    ElMessage.success('验证码已发送,请查收邮箱')
    if (step.value === 0) step.value = 1
    startCountdown()
  } finally {
    sending.value = false
  }
}

const submit = async () => {
  const valid = await resetFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    await service.post(RESET_URL, {
      username: accountForm.value.username,
      code: resetForm.value.code,
      newPassword: resetForm.value.newPassword,
      confirmPassword: resetForm.value.confirmPassword,
    })
    emit('success', accountForm.value.username)
    close()
  } finally {
    submitting.value = false
  }
}

onBeforeUnmount(stopTimer)
</script>
