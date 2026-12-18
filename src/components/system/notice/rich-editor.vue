<template>
  <div class="rich-editor" :class="{ 'is-disabled': disabled }">
    <!-- 查看态直接不给工具栏,灰着能点更误导 -->
    <Toolbar
      v-if="!disabled"
      class="editor-toolbar"
      :editor="editorRef"
      :defaultConfig="toolbarConfig"
      :mode="MODE"
    />
    <Editor
      class="editor-body"
      :defaultConfig="editorConfig"
      :mode="MODE"
      @onCreated="handleCreated"
      @onChange="handleChange"
    />
  </div>
</template>

<script setup>
import '@wangeditor/editor/dist/css/style.css'
import { onBeforeUnmount, shallowRef, watch } from 'vue'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  placeholder: { type: String, default: '请输入内容' },
})

const emit = defineEmits(['update:modelValue'])

const MODE = 'default'
// 清空正文时 wangEditor 会留一个空段落,回传成空串更好判必填
const EMPTY_HTML = '<p><br></p>'

// 实例必须是 shallowRef,深度响应式会让编辑器内部节点错乱
const editorRef = shallowRef()

const toolbarConfig = {
  // 项目没有对外可访问的图片地址,content 又是 TEXT 列,插图走附件
  excludeKeys: ['group-image', 'group-video', 'insertImage', 'uploadImage', 'emotion'],
  // modalAppendToBody 不能开:官方往 body 上挂的时候只给了 left/right,不给 top,
  // 表单会掉到页面最底部;表单本来就限在编辑区里定位,外层不裁就行
}

const editorConfig = {
  placeholder: props.placeholder,
}

const applyValue = (val) => {
  const editor = editorRef.value
  if (!editor) return
  const html = val || ''
  // 自己回传的那一份别再重设,否则打字时光标会跳到末尾
  if (html === editor.getHtml()) return
  if (!html && editor.getHtml() === EMPTY_HTML) return
  editor.setHtml(html)
}

const handleCreated = (editor) => {
  editorRef.value = editor
  applyValue(props.modelValue)
  if (props.disabled) editor.disable()
}

const handleChange = (editor) => {
  const html = editor.getHtml()
  emit('update:modelValue', html === EMPTY_HTML ? '' : html)
}

watch(() => props.modelValue, applyValue)

watch(
  () => props.disabled,
  (val) => {
    const editor = editorRef.value
    if (!editor) return
    if (val) editor.disable()
    else editor.enable()
  },
)

// 路由切走时要显式销毁,不然工具栏的浮层会残留
onBeforeUnmount(() => {
  const editor = editorRef.value
  if (!editor) return
  editor.destroy()
  editorRef.value = null
})
</script>

<style scoped>
/* wangEditor 自带一套写死的亮色变量,盖成项目的语义色才能跟上暗色模式与主题色 */
.rich-editor {
  --w-e-textarea-bg-color: var(--bg-card);
  --w-e-textarea-color: var(--text-1);
  --w-e-textarea-border-color: var(--border);
  --w-e-textarea-slight-border-color: var(--border);
  --w-e-textarea-slight-color: var(--text-2);
  --w-e-textarea-slight-bg-color: var(--bg-soft);
  --w-e-textarea-selected-border-color: var(--brand);
  --w-e-textarea-handler-bg-color: var(--brand);
  --w-e-toolbar-color: var(--text-2);
  --w-e-toolbar-bg-color: var(--bg-card);
  --w-e-toolbar-active-color: var(--brand);
  --w-e-toolbar-active-bg-color: var(--bg-soft);
  --w-e-toolbar-disabled-color: var(--text-2);
  --w-e-toolbar-border-color: var(--border);
  --w-e-modal-button-bg-color: var(--bg-card);
  --w-e-modal-button-border-color: var(--border);
  width: 100%;
  height: 520px;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-card);
  /* 这里不能 overflow: hidden,插入表格那类悬浮面板会被裁掉 */
}

.editor-toolbar {
  flex: none;
  min-height: 52px;
  border-bottom: 1px solid var(--border);
  border-radius: 7px 7px 0 0;
  background: var(--bg-soft);
}

/* 工具栏比默认 40/32 大一挡,跟表单里的大号控件对齐 */
.editor-toolbar :deep(.w-e-bar-item) {
  height: 52px;
  padding: 6px;
}

.editor-toolbar :deep(.w-e-bar-item button) {
  height: 40px;
  padding: 0 12px;
}

/* 默认图标只有 14px,放在加高的按钮里太空 */
.editor-toolbar :deep(.w-e-bar-item button svg) {
  height: 17px;
  width: 17px;
}

/* 悬浮面板默认按 40px 行高定位且 z-index 只有 1,加高后会贴在按钮底下 */
.editor-toolbar :deep(.w-e-drop-panel),
.editor-toolbar :deep(.w-e-select-list) {
  margin-top: 52px;
  z-index: 10;
}

.editor-body {
  /* Editor 组件根节点写死了内联 height:100%,在 CSS 里盖不住,只能靠 flex-basis 算高度 */
  flex: 1;
  min-height: 0;
  /* 内容超出必须能滚,不然插入的表格被截在可视区外 */
  overflow-y: auto;
}

.rich-editor.is-disabled .editor-body {
  background: var(--bg-soft);
}

/* 正文字号跟原来的手写版对齐,别用 wangEditor 默认的 16px */
.editor-body :deep([data-slate-editor]) {
  font-size: 14px;
  line-height: 1.8;
  color: var(--text-1);
  word-break: break-word;
  /* 官方只给了左右内边距,首行会直接贴在工具栏按钮底下 */
  padding: 24px 24px 30px;
}

/* placeholder 是绝对定位在容器上的,不跟着内边距走,手动对齐首行 */
.editor-body :deep(.w-e-text-placeholder) {
  top: 25px;
  left: 24px;
}

/* 官方给段落的是 15px,权重跟这里一样,必须多选一层才抢得过 */
.editor-body :deep([data-slate-editor] p) {
  margin: 0 0 8px;
}

.editor-body :deep([data-slate-editor] blockquote) {
  margin: 8px 0;
  padding: 4px 12px;
  border-left: 3px solid var(--border-strong);
  color: var(--text-2);
}

.editor-body :deep([data-slate-editor] a) {
  color: var(--brand);
}

/* 插入表格那个 10x10 网格默认只有 15x20,难点不中 */
.editor-toolbar :deep(.w-e-panel-content-table td) {
  height: 20px;
  width: 24px;
}

/* 插入链接那类表单默认 z-index 只有 1,会被正文里的元素盖住 */
.editor-body :deep(.w-e-modal) {
  z-index: 10;
}
</style>
