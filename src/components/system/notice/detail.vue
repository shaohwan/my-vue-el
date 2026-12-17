<template>
  <el-dialog title="详情" v-model="visible" width="860px" draggable append-to-body>
    <div class="notice" v-if="notice">
      <h3 class="notice-title">{{ notice.title }}</h3>
      <p class="notice-meta">
        {{ notice.publishTime || notice.createTime }} {{ notice.publisher }}
      </p>
      <div class="notice-content" v-html="html"></div>
      <div v-if="files.length" class="notice-files">
        <span class="files-label">附件:</span>
        <a v-for="file in files" :key="file.id" class="file-link" @click="download(file)">
          {{ file.displayName }}
        </a>
      </div>
    </div>
  </el-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import DOMPurify from 'dompurify'
import service from '@/utils/request'

const props = defineProps({
  notice: { type: Object, default: null },
  visible: { type: Boolean, default: false },
})

const emit = defineEmits(['update:visible'])

const visible = ref(props.visible)
watch(
  () => props.visible,
  (val) => {
    visible.value = val
  },
)
watch(visible, (val) => emit('update:visible', val))

// 内容是富文本 HTML,渲染前先过一遍 XSS 过滤
const html = computed(() =>
  DOMPurify.sanitize(props.notice?.content || '<p style="color:#909399">暂无内容</p>'),
)

const files = computed(() =>
  (props.notice?.attachments || []).map((item) => ({
    ...item,
    displayName: (item.name || '').replace(/^\d+_/, ''),
  })),
)

const download = async (file) => {
  // blob 响应拦截器给的是完整 response,取 response.data
  const response = await service.get(`/api/file/download/${file.id}`, { responseType: 'blob' })
  const href = URL.createObjectURL(new Blob([response.data]))
  const link = document.createElement('a')
  link.href = href
  link.download = file.displayName || file.name
  link.click()
  URL.revokeObjectURL(href)
}
</script>

<style scoped>
.notice-title {
  margin: 0;
  text-align: center;
  font-size: 17px;
  font-weight: 600;
  color: var(--text-1);
  line-height: 1.6;
}

.notice-meta {
  margin: 10px 0 0;
  text-align: center;
  font-size: 13px;
  color: var(--text-3);
}

.notice-content {
  margin-top: 14px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
  max-height: 420px;
  overflow-y: auto;
  font-size: 14px;
  line-height: 1.8;
  color: var(--text-1);
  word-break: break-word;
}

.notice-content :deep(p) {
  margin: 0 0 8px;
}

.notice-content :deep(img) {
  max-width: 100%;
}

.notice-files {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 12px;
  font-size: 13px;
}

.files-label {
  color: var(--text-3);
}

.file-link {
  color: var(--brand);
  cursor: pointer;
}
</style>
