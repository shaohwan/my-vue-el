<template>
  <el-dialog title="发送邮件" v-model="visible" width="680px" draggable @close="handleClose">
    <el-form :model="form" :rules="rules" ref="formRef" label-width="80px">
      <el-form-item label="收件人" prop="to">
        <el-select
          v-model="form.to"
          multiple
          filterable
          allow-create
          default-first-option
          :reserve-keyword="false"
          placeholder="输入邮箱地址后回车,可添加多个"
          class="address-select"
        />
      </el-form-item>
      <el-form-item label="抄送" prop="cc">
        <el-select
          v-model="form.cc"
          multiple
          filterable
          allow-create
          default-first-option
          :reserve-keyword="false"
          placeholder="可留空,同样回车添加"
          class="address-select"
        />
      </el-form-item>
      <el-form-item label="主题" prop="subject">
        <el-input
          v-model="form.subject"
          placeholder="请输入邮件主题"
          maxlength="200"
          show-word-limit
          clearable
        />
      </el-form-item>
      <el-form-item label="正文" prop="content">
        <el-input
          v-model="form.content"
          type="textarea"
          :rows="10"
          resize="vertical"
          placeholder="请输入邮件正文"
        />
      </el-form-item>
      <el-form-item label="格式">
        <el-switch v-model="form.html" active-text="HTML" inactive-text="纯文本" />
        <span class="form-tip">打开后正文里的 HTML 标签会按富文本渲染</span>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false" :disabled="sending">取消</el-button>
      <el-button type="primary" @click="send" :loading="sending">
        {{ sending ? '发送中...' : '发送' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.address-select {
  width: 100%;
}

.form-tip {
  margin-left: 12px;
  font-size: 12px;
  color: var(--text-3);
}
</style>

<script setup>
import { ref, watch } from 'vue'
import service from '@/utils/request'
import { ElMessage } from 'element-plus'

const props = defineProps({
  visible: { type: Boolean, default: false },
})

const emit = defineEmits(['update:visible', 'sent'])

const formRef = ref(null)
const sending = ref(false)

// 草稿留在组件里,发送失败时不用重敲一遍正文
const form = ref({ to: [], cc: [], subject: '', content: '', html: false })

const ADDRESS_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/

// 收件人是数组,逐个判;顺手把不合法的那个带回去,提示里能看见到底哪里写错了
const findInvalid = (list = []) => list.find((item) => !ADDRESS_PATTERN.test(item))

const addressRule = (required) => ({
  validator: (rule, value, callback) => {
    if (!value?.length) {
      return required ? callback(new Error('请至少填写一个收件人')) : callback()
    }
    const invalid = findInvalid(value)
    return invalid ? callback(new Error(`邮箱格式不正确: ${invalid}`)) : callback()
  },
  trigger: 'change',
})

const rules = {
  to: [addressRule(true)],
  cc: [addressRule(false)],
  subject: [{ required: true, message: '请输入邮件主题', trigger: 'blur' }],
  content: [{ required: true, message: '请输入邮件正文', trigger: 'blur' }],
}

const visible = ref(props.visible)
watch(
  () => props.visible,
  (val) => {
    visible.value = val
  },
)
watch(visible, (val) => {
  emit('update:visible', val)
})

const handleClose = () => {
  formRef.value?.clearValidate()
}

const send = async () => {
  await formRef.value.validate()
  sending.value = true
  try {
    await service.post('/api/mail/send', form.value, {
      // 163 实测单封要 6 秒上下,全局 10 秒容易在半路上超时
      timeout: 30000,
    })
    ElMessage.success('发送成功')
    form.value = { to: [], cc: [], subject: '', content: '', html: false }
    visible.value = false
    emit('sent')
  } catch {
    // 错误提示交给响应拦截器,弹窗留着让人改
  } finally {
    sending.value = false
  }
}
</script>
