<template>
  <el-dialog title="邮件详情" v-model="dialogVisible" width="760px" @close="handleClose">
    <el-descriptions v-if="mail" :column="2" border class="detail-desc">
      <el-descriptions-item label="邮件ID">{{ mail.id }}</el-descriptions-item>
      <el-descriptions-item label="发送人">{{ mail.username || '/' }}</el-descriptions-item>
      <el-descriptions-item label="收件人" :span="2">{{
        mail.toAddresses || '/'
      }}</el-descriptions-item>
      <el-descriptions-item label="抄送" :span="2">{{
        mail.ccAddresses || '/'
      }}</el-descriptions-item>
      <el-descriptions-item label="主题" :span="2">{{ mail.subject || '/' }}</el-descriptions-item>
      <el-descriptions-item label="邮件格式">
        <el-tag :type="mail.html ? 'warning' : 'info'" size="small" effect="light" round>
          {{ mail.html ? 'HTML' : '纯文本' }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="发送耗时">{{ mail.duration }}ms</el-descriptions-item>
      <el-descriptions-item label="发送状态">
        <el-tag :type="mail.status === 1 ? 'success' : 'danger'" size="small" effect="light" round>
          {{ mail.status === 1 ? '成功' : '失败' }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="发送时间">{{ mail.createTime }}</el-descriptions-item>
      <el-descriptions-item v-if="mail.errorMessage" label="失败原因" :span="2">
        <span class="error-text">{{ mail.errorMessage }}</span>
      </el-descriptions-item>
      <el-descriptions-item label="邮件正文" :span="2">
        <div class="content-bar">
          <el-radio-group v-if="mail.html" v-model="mode" size="small">
            <el-radio-button value="source">原文</el-radio-button>
            <el-radio-button value="preview">渲染</el-radio-button>
          </el-radio-group>
        </div>
        <el-input
          v-if="mode === 'source'"
          type="textarea"
          :value="mail.content"
          :rows="10"
          readonly
          class="content-textarea"
        />
        <!-- 正文是自己发出去的内容,和公告详情一样直接渲染 -->
        <div v-else class="content-preview" v-html="mail.content"></div>
      </el-descriptions-item>
    </el-descriptions>
    <div v-else class="loading">加载中...</div>
    <template #footer>
      <el-button @click="dialogVisible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.loading {
  padding: 20px;
  text-align: center;
  color: var(--text-3);
}

.detail-desc :deep(.el-descriptions__label) {
  width: 90px;
  color: var(--text-2);
}

.detail-desc :deep(.el-descriptions__cell) {
  vertical-align: top;
}

.error-text {
  color: var(--el-color-danger);
  word-break: break-all;
}

.content-bar {
  margin-bottom: 8px;
}

.content-textarea {
  width: 100%;
}

.content-textarea :deep(.el-textarea__inner) {
  background-color: var(--bg-soft);
  color: var(--text-2);
  font-family: Consolas, Monaco, monospace;
  font-size: 13px;
  cursor: default;
}

.content-preview {
  max-height: 320px;
  padding: 12px;
  overflow: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background-color: var(--bg-card);
}
</style>

<script setup>
import { ref, watch } from 'vue'
import service from '@/utils/request'

const props = defineProps({
  visible: { type: Boolean, default: false },
  mailId: { type: [Number, String], required: true },
})

const emit = defineEmits(['update:visible'])

const dialogVisible = ref(props.visible)
const mail = ref(null)
// 只在 HTML 邮件上给切换,纯文本没什么可渲染的
const mode = ref('source')

watch(
  () => props.visible,
  (val) => {
    dialogVisible.value = val
    if (val) fetchDetail()
  },
)

watch(dialogVisible, (val) => {
  emit('update:visible', val)
})

const fetchDetail = async () => {
  mail.value = null
  mode.value = 'source'
  const response = await service.get(`/api/mail/logs/${props.mailId}`)
  mail.value = response
}

const handleClose = () => {
  dialogVisible.value = false
}
</script>
