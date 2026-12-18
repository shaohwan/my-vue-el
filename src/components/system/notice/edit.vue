<template>
  <div class="notice-edit">
    <div class="edit-head">
      <div class="head-left">
        <span class="head-back" @click="goBack">
          <el-icon><ArrowLeft /></el-icon>
          返回
        </span>
        <span class="head-divider"></span>
        <span class="head-title">{{ pageTitle }}</span>
      </div>
      <div class="head-right" v-if="!readonly">
        <el-button type="primary" :loading="saving" @click="submit">确定</el-button>
        <el-button @click="goBack">取消</el-button>
      </div>
    </div>

    <div class="edit-body" v-loading="loading">
      <el-form label-width="76px" label-position="left" @submit.prevent>
        <el-form-item>
          <template #label><span class="req">*</span>标题</template>
          <div class="field-main">
            <el-input
              v-model="form.title"
              placeholder="标题"
              :disabled="readonly"
              :class="{ 'is-error': touched && !form.title }"
              @blur="touched = true"
            />
            <p v-if="touched && !form.title" class="req-tip">必填项不能为空</p>
          </div>
        </el-form-item>

        <el-form-item label="接收人">
          <div class="receiver-box" :class="{ 'is-readonly': readonly }" @click="openPicker">
            <div class="receiver-main">
              <span v-if="!chips.length" class="receiver-empty">全部用户</span>
              <span
                v-for="chip in chips"
                :key="`${chip.type}${chip.id}`"
                class="chip"
                :class="`is-${chip.type}`"
              >
                <el-icon>
                  <OfficeBuilding v-if="chip.type === 'org'" />
                  <User v-else />
                </el-icon>
                {{ chip.name }}
              </span>
            </div>
            <!-- 查看态不给搜索入口,免得看着还能点 -->
            <span v-if="!readonly" class="receiver-append">
              <el-icon><Search /></el-icon>
            </span>
          </div>
        </el-form-item>

        <el-form-item label="附件">
          <div class="field-main">
            <el-upload
              v-if="!readonly"
              action="#"
              :http-request="customUpload"
              :show-file-list="false"
              :disabled="uploading"
            >
              <el-button :loading="uploading">
                <el-icon v-if="!uploading"><Upload /></el-icon>
                点击上传
              </el-button>
            </el-upload>
            <div v-for="file in form.attachments" :key="file.id" class="file-item">
              <el-icon><Document /></el-icon>
              <span class="file-name">{{ file.displayName }}</span>
              <el-icon class="file-down" title="下载" @click="download(file)"><Download /></el-icon>
              <el-icon
                v-if="!readonly"
                class="file-remove"
                title="移除"
                @click="removeFile(file.id)"
              >
                <Close />
              </el-icon>
            </div>
            <p v-if="readonly && !form.attachments.length" class="file-none">/</p>
          </div>
        </el-form-item>

        <el-form-item label="内容">
          <rich-editor v-model="form.content" :disabled="readonly" />
        </el-form-item>
      </el-form>
    </div>

    <receiver-select
      :visible="pickerVisible"
      :value="receiverValue"
      @update:visible="pickerVisible = $event"
      @confirm="handleReceiverConfirm"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  ArrowLeft,
  Search,
  Upload,
  User,
  OfficeBuilding,
  Document,
  Download,
  Close,
} from '@element-plus/icons-vue'
import service from '@/utils/request'
import { useNoticeStore } from '@/stores/notice'
import RichEditor from './rich-editor.vue'
import ReceiverSelect from './receiver-select.vue'

const route = useRoute()
const router = useRouter()
const noticeStore = useNoticeStore()

// 同一个组件承担新增/编辑/查看三种形态
const mode = computed(() => route.query.mode || 'add')
const readonly = computed(() => mode.value === 'view')
const pageTitle = computed(() => ({ add: '新增', edit: '编辑', view: '查看' })[mode.value])

const loading = ref(false)
const saving = ref(false)
const uploading = ref(false)
const touched = ref(false)
const pickerVisible = ref(false)

const form = ref(emptyForm())

function emptyForm() {
  return {
    id: null,
    title: '',
    content: '',
    orgIds: [],
    orgNames: [],
    userIds: [],
    userNames: [],
    attachments: [],
  }
}

const chips = computed(() => [
  ...form.value.orgIds.map((id, index) => ({
    type: 'org',
    id,
    name: form.value.orgNames[index] || String(id),
  })),
  ...form.value.userIds.map((id, index) => ({
    type: 'user',
    id,
    name: form.value.userNames[index] || String(id),
  })),
])

const receiverValue = computed(() => ({
  orgIds: form.value.orgIds,
  orgNames: form.value.orgNames,
  userIds: form.value.userIds,
  userNames: form.value.userNames,
}))

const init = async () => {
  touched.value = false
  form.value = emptyForm()
  const id = route.query.id
  if (!id) return
  loading.value = true
  try {
    const notice = await service.get(`/api/notice/${id}`)
    form.value = {
      id: notice.id,
      title: notice.title || '',
      content: notice.content || '',
      orgIds: notice.orgIds || [],
      orgNames: notice.orgNames || [],
      userIds: notice.userIds || [],
      userNames: notice.userNames || [],
      attachments: (notice.attachments || []).map(toFileItem),
    }
    // 查看就算读过了,顺手把铃铛上的未读数刷下来
    if (readonly.value) await markRead(notice.id)
  } finally {
    loading.value = false
  }
}

const markRead = async (id) => {
  try {
    await service.put('/api/notice/my/read', [id])
    await noticeStore.refresh()
  } catch {
    // 标已读失败不影响看公告
  }
}

// 上传时后端给名字加了时间戳前缀,展示时去掉更友好
const toFileItem = (item) => ({
  id: item.id,
  displayName: (item.name || '').replace(/^\d+_/, ''),
  name: item.name,
})

watch(() => route.fullPath, init)
onMounted(init)

const openPicker = () => {
  if (readonly.value) return
  pickerVisible.value = true
}

const handleReceiverConfirm = (value) => {
  form.value = { ...form.value, ...value }
}

const customUpload = async (options) => {
  const data = new FormData()
  data.append('file', options.file)
  uploading.value = true
  try {
    const attachment = await service.post('/api/file/upload', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    form.value.attachments.push(toFileItem(attachment))
  } finally {
    uploading.value = false
  }
}

const removeFile = (id) => {
  form.value.attachments = form.value.attachments.filter((item) => item.id !== id)
}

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

const submit = async () => {
  touched.value = true
  if (!form.value.title.trim()) {
    ElMessage.warning('请输入公告标题')
    return
  }
  const payload = {
    id: form.value.id,
    title: form.value.title,
    content: form.value.content,
    // 表单里没有状态开关,点确定即发布
    status: 1,
    orgIds: form.value.orgIds,
    userIds: form.value.userIds,
    attachmentIds: form.value.attachments.map((item) => item.id),
  }
  saving.value = true
  try {
    if (payload.id) {
      await service.put('/api/notice', payload)
    } else {
      delete payload.id
      await service.post('/api/notice', payload)
    }
    ElMessage.success('保存成功')
    goBack()
  } finally {
    saving.value = false
  }
}

const goBack = () => router.push('/system/notice/index')
</script>

<style scoped>
.notice-edit {
  display: flex;
  flex-direction: column;
  /* 不能钉死 height:100%,否则正文会在卡片里自己开一条滚动条,跟其它页面不一致 */
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 10px;
  box-shadow: var(--shadow-sm);
}

.edit-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
  /* 正文改成整页滚动,头部得粘住,否则确定按钮会滚出视野 */
  position: sticky;
  top: 0;
  z-index: 5;
  background: var(--bg-card);
  /* 外层没 overflow: hidden(会裁掉富文本悬浮面板),圆角靠这里自己对齐 */
  border-radius: 9px 9px 0 0;
}

.head-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.head-back {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--text-2);
  cursor: pointer;
}

.head-back:hover {
  color: var(--brand);
}

.head-divider {
  width: 1px;
  height: 14px;
  background: var(--border);
}

.head-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-1);
}

.edit-body {
  padding: 20px 16px;
}

.edit-body :deep(.el-form-item) {
  margin-bottom: 18px;
  align-items: flex-start;
}

.edit-body :deep(.el-form-item__label) {
  color: var(--text-2);
  font-size: 13px;
}

.field-main {
  flex: 1;
  min-width: 0;
}

.req {
  margin-right: 2px;
  color: var(--el-color-danger);
}

.req-tip {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 1.4;
  color: var(--el-color-danger);
}

:deep(.el-input.is-error .el-input__wrapper) {
  box-shadow: 0 0 0 1px var(--el-color-danger) inset;
}

.receiver-box {
  display: flex;
  /* 靠 stretch 让右侧搜索块上下边正好接到外框,不会留缺口 */
  align-items: stretch;
  flex: 1;
  min-width: 0;
  min-height: 32px;
  padding: 0;
  border: 1px solid var(--el-border-color);
  border-radius: var(--el-border-radius-base);
  background: var(--el-fill-color-blank);
  /* 子块贴着圆角裁切,四角不会露出缺口 */
  overflow: hidden;
  cursor: text;
  transition:
    border-color 0.2s,
    box-shadow 0.2s;
}

.receiver-box:not(.is-readonly):hover {
  border-color: var(--brand);
}

.receiver-box.is-readonly {
  background: var(--bg-soft);
  cursor: default;
}

.receiver-main {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  flex: 1;
  min-width: 0;
  padding: 3px 11px;
}

.receiver-empty {
  font-size: 13px;
  color: var(--text-3);
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  padding: 2px 8px;
  border: 1px solid transparent;
  border-radius: 4px;
  font-size: 13px;
  line-height: 20px;
}

/* 部门走品牌色,人员走绿色,一眼能分辨选的是部门还是人 */
.chip.is-org {
  border-color: var(--brand-border);
  background: var(--brand-soft);
  color: var(--brand-strong);
}

.chip.is-user {
  border-color: var(--el-color-success-light-7);
  background: var(--el-color-success-light-9);
  color: var(--el-color-success);
}

.receiver-append {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 32px;
  border-left: 1px solid var(--el-border-color);
  background: var(--bg-soft);
  color: var(--text-2);
  cursor: pointer;
}

.receiver-append:hover {
  color: var(--brand);
}

.file-item {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  padding: 6px 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 13px;
  color: var(--text-2);
  max-width: 420px;
}

.file-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-remove {
  cursor: pointer;
  color: var(--text-3);
}

.file-down {
  cursor: pointer;
  color: var(--text-3);
}

.file-down:hover {
  color: var(--brand);
}

.file-remove:hover {
  color: var(--el-color-danger);
}

.file-none {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--text-3);
}

.edit-body :deep(.rich-editor) {
  width: 100%;
}
</style>
