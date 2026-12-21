<template>
  <el-dialog title="详情" v-model="visible" width="860px" draggable append-to-body>
    <div class="notice" v-if="notice">
      <h3 class="notice-title">{{ notice.title }}</h3>
      <p class="notice-meta">
        {{ notice.publishTime || notice.createTime }} · {{ notice.publisher || '/' }}
      </p>
      <div class="notice-content" v-html="html"></div>
      <div v-if="files.length" class="notice-files">
        <span class="files-label">附件:</span>
        <a v-for="file in files" :key="file.id" class="file-link" @click="download(file)">
          <el-icon class="file-icon"><Document /></el-icon>
          {{ file.displayName }}
        </a>
      </div>
    </div>
    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
    </template>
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
  DOMPurify.sanitize(props.notice?.content || '<p style="color:var(--text-3)">暂无内容</p>'),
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
  /* 宽表格靠横向滚动兜,不然列多了直接被截掉 */
  overflow: auto;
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

/* 对齐/颜色/缩进这些是行内样式,DOMPurify 会留着;但编辑器自带的标签样式全在它自己作用域里,这里得重给一遍 */
.notice-content :deep(h1),
.notice-content :deep(h2),
.notice-content :deep(h3),
.notice-content :deep(h4),
.notice-content :deep(h5) {
  margin: 12px 0 8px;
  font-weight: 700;
  color: var(--text-1);
  line-height: 1.5;
}

.notice-content :deep(h1) {
  font-size: 22px;
}

.notice-content :deep(h2) {
  font-size: 19px;
}

.notice-content :deep(h3) {
  font-size: 17px;
}

.notice-content :deep(h4),
.notice-content :deep(h5) {
  font-size: 15px;
}

.notice-content :deep(ul),
.notice-content :deep(ol) {
  margin: 0 0 8px;
  padding-left: 24px;
}

.notice-content :deep(ul) {
  list-style: disc;
}

.notice-content :deep(ol) {
  list-style: decimal;
}

.notice-content :deep(li) {
  margin: 2px 0;
}

.notice-content :deep(li input[type='checkbox']) {
  margin-right: 6px;
  vertical-align: middle;
}

.notice-content :deep(blockquote) {
  margin: 8px 0;
  padding: 4px 12px;
  border-left: 3px solid var(--border-strong);
  color: var(--text-2);
}

/* 表格没边框就是“格式全没了”的主因 */
.notice-content :deep(table) {
  border-collapse: collapse;
  width: max-content;
  max-width: 100%;
}

.notice-content :deep(th),
.notice-content :deep(td) {
  min-width: 60px;
  padding: 6px 10px;
  border: 1px solid var(--border-strong);
  line-height: 1.6;
  text-align: left;
}

.notice-content :deep(th) {
  background: var(--bg-soft);
  font-weight: 700;
  text-align: center;
}

.notice-content :deep(th p),
.notice-content :deep(td p) {
  margin: 0;
}

.notice-content :deep(pre) {
  margin: 8px 0;
  padding: 12px;
  border-radius: 6px;
  background: var(--bg-soft);
  overflow-x: auto;
  font-family: Consolas, Monaco, monospace;
  font-size: 13px;
  line-height: 1.6;
}

.notice-content :deep(code) {
  padding: 1px 4px;
  border-radius: 4px;
  background: var(--bg-soft);
  font-family: Consolas, Monaco, monospace;
  font-size: 13px;
}

.notice-content :deep(pre code) {
  padding: 0;
  background: transparent;
}

.notice-content :deep(hr) {
  margin: 12px 0;
  border: none;
  border-top: 1px solid var(--border);
}

.notice-content :deep(a) {
  color: var(--brand);
  text-decoration: underline;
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
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--brand);
  cursor: pointer;
}

.file-icon {
  font-size: 14px;
}
</style>
