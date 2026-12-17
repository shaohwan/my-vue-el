<template>
  <div class="rich-editor" :class="{ 'is-fullscreen': fullscreen, 'is-disabled': disabled }">
    <div class="editor-toolbar" v-if="!disabled">
      <el-select
        v-model="block"
        placeholder="正文"
        size="small"
        class="tool-block"
        @change="applyBlock"
      >
        <el-option
          v-for="item in BLOCKS"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
      <span class="tool-divider"></span>
      <span
        v-for="cmd in MARKS"
        :key="cmd.command"
        class="tool-btn tool-text"
        :class="{ active: queryState(cmd.command) }"
        :style="cmd.style"
        :title="cmd.label"
        @mousedown.prevent="exec(cmd.command)"
      >
        {{ cmd.text }}
      </span>
      <span class="tool-divider"></span>
      <el-color-picker
        v-model="color"
        size="small"
        :predefine="PREDEFINE"
        @change="exec('foreColor', $event)"
      />
      <span class="tool-divider"></span>
      <el-icon class="tool-btn" title="无序列表" @mousedown.prevent="exec('insertUnorderedList')">
        <List />
      </el-icon>
      <el-icon class="tool-btn" title="有序列表" @mousedown.prevent="exec('insertOrderedList')">
        <Tickets />
      </el-icon>
      <el-icon class="tool-btn" title="插入链接" @mousedown.prevent="insertLink"><Link /></el-icon>
      <el-icon class="tool-btn" title="清除格式" @mousedown.prevent="exec('removeFormat')">
        <Brush />
      </el-icon>
      <span class="tool-spacer"></span>
      <el-icon class="tool-btn" title="撤销" @mousedown.prevent="exec('undo')"
        ><RefreshLeft
      /></el-icon>
      <el-icon class="tool-btn" title="重做" @mousedown.prevent="exec('redo')"
        ><RefreshRight
      /></el-icon>
      <el-icon class="tool-btn" title="全屏" @mousedown.prevent="fullscreen = !fullscreen">
        <FullScreen />
      </el-icon>
    </div>
    <div
      ref="editorRef"
      class="editor-body"
      :contenteditable="!disabled"
      :data-placeholder="placeholder"
      @input="handleInput"
      @blur="handleInput"
    ></div>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import {
  List,
  Tickets,
  Link,
  Brush,
  RefreshLeft,
  RefreshRight,
  FullScreen,
} from '@element-plus/icons-vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  placeholder: { type: String, default: '请输入内容' },
})

const emit = defineEmits(['update:modelValue'])

const PREDEFINE = ['#303133', '#f56c6c', '#e6a23c', '#67c23a', '#409eff', '#909399']

const BLOCKS = [
  { label: '正文', value: 'P' },
  { label: '标题1', value: 'H1' },
  { label: '标题2', value: 'H2' },
  { label: '标题3', value: 'H3' },
  { label: '引用', value: 'BLOCKQUOTE' },
]
const MARKS = [
  { label: '加粗', command: 'bold', text: 'B', style: 'font-weight:700' },
  { label: '斜体', command: 'italic', text: 'I', style: 'font-style:italic' },
  { label: '下划线', command: 'underline', text: 'U', style: 'text-decoration:underline' },
  { label: '删除线', command: 'strikeThrough', text: 'S', style: 'text-decoration:line-through' },
]

const editorRef = ref(null)
const block = ref('P')
const color = ref('#303133')
const fullscreen = ref(false)

// 只在外部值真的变了的时候回写,否则打字时光标会跳到末尾
watch(
  () => props.modelValue,
  (val) => {
    if (editorRef.value && editorRef.value.innerHTML !== (val || '')) {
      editorRef.value.innerHTML = val || ''
    }
  },
)

onMounted(() => {
  editorRef.value.innerHTML = props.modelValue || ''
})

const handleInput = () => {
  emit('update:modelValue', editorRef.value.innerHTML)
}

const exec = (command, value = null) => {
  editorRef.value.focus()
  document.execCommand(command, false, value)
  handleInput()
}

const applyBlock = (tag) => {
  exec('formatBlock', `<${tag}>`)
}

const queryState = (command) => {
  try {
    return document.queryCommandState(command)
  } catch {
    return false
  }
}

const insertLink = () => {
  ElMessageBox.prompt('请输入链接地址', '插入链接', {
    inputValue: 'https://',
    confirmButtonText: '确定',
    cancelButtonText: '取消',
  })
    .then(({ value }) => value && exec('createLink', value))
    .catch(() => {})
}
</script>

<style scoped>
.rich-editor {
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-card);
  overflow: hidden;
}

.rich-editor.is-fullscreen {
  position: fixed;
  inset: 12px;
  z-index: 2000;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-lg, 0 8px 24px rgb(0 0 0 / 18%));
}

.rich-editor.is-fullscreen .editor-body {
  flex: 1;
  max-height: none;
}

.editor-toolbar {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  padding: 6px 10px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-soft);
}

.tool-block {
  width: 88px;
}

.tool-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
  border-radius: 4px;
  /* 图标按钮给大一点,太小时看不清也难点 */
  font-size: 16px;
  color: var(--text-2);
  cursor: pointer;
}

.tool-text {
  width: 22px;
  font-size: 14px;
  text-align: center;
  line-height: 1.4;
}

.tool-btn:hover {
  background: var(--bg-card);
  color: var(--brand);
}

.tool-btn.active {
  color: var(--brand);
  background: var(--brand-soft);
}

.tool-divider {
  width: 1px;
  height: 16px;
  margin: 0 4px;
  background: var(--border);
}

.tool-spacer {
  flex: 1;
}

.editor-body {
  min-height: 220px;
  max-height: 420px;
  overflow-y: auto;
  padding: 12px 14px;
  font-size: 14px;
  line-height: 1.8;
  color: var(--text-1);
  outline: none;
  word-break: break-word;
}

.editor-body:empty::before {
  content: attr(data-placeholder);
  color: var(--text-3);
}

.rich-editor.is-disabled .editor-body {
  background: var(--bg-soft);
  cursor: default;
}

.editor-body :deep(blockquote) {
  margin: 8px 0;
  padding: 4px 12px;
  border-left: 3px solid var(--border-strong);
  color: var(--text-2);
}

.editor-body :deep(a) {
  color: var(--brand);
}
</style>
