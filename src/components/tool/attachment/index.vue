<template>
  <div>
    <div class="search">
      <el-form :inline="true" :model="queryForm" @submit.prevent="handleSearch">
        <el-form-item>
          <el-input
            v-model="queryForm.name"
            placeholder="请输入文件名"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
            class="search-input"
          />
        </el-form-item>
        <el-form-item>
          <el-input
            v-model="queryForm.platform"
            placeholder="请输入存储平台"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
            class="search-input"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" v-auth="'file:search'">
            <el-icon class="icon"><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetForm" v-auth="'file:reset'">
            <el-icon class="icon"><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>
    <div class="table">
      <div class="control">
        <el-upload
          :http-request="customUpload"
          :show-file-list="false"
          :on-success="handleUploadSuccess"
          :on-error="handleUploadError"
          :before-upload="beforeUpload"
          v-auth="'file:upload'"
        >
          <el-button type="primary" :loading="uploading" v-auth="'file:upload'">
            <el-icon class="icon"><Upload /></el-icon>
            上传
          </el-button>
        </el-upload>
        <el-button
          type="danger"
          plain
          :disabled="selectedRows.length === 0"
          @click="handleBatchDelete"
          v-auth="'file:delete'"
        >
          <el-icon class="icon"><Delete /></el-icon>
          批量删除
        </el-button>
        <span class="control-tip">共 {{ total }} 个文件</span>
      </div>
      <el-table
        :data="files"
        v-loading="loading"
        style="width: 100%"
        border
        empty-text="暂无附件数据"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column label="序号" width="80" align="center">
          <template #default="{ $index }">
            {{ (currentPage - 1) * pageSize + $index + 1 }}
          </template>
        </el-table-column>
        <el-table-column
          prop="name"
          label="文件名"
          align="center"
          min-width="200"
          show-overflow-tooltip
        />
        <el-table-column prop="platform" label="存储平台" width="120" align="center">
          <template #default="{ row }">
            <el-tag size="small" effect="light" round>{{ row.platform || '/' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="size" label="文件大小" width="120" align="center">
          <template #default="{ row }">
            {{ formatFileSize(row.size) }}
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="上传时间" width="180" align="center" />
        <el-table-column
          prop="url"
          label="文件地址"
          align="center"
          min-width="220"
          show-overflow-tooltip
        />
        <el-table-column label="操作" align="center" width="110" fixed="right" class-name="op-col">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              @click="handleDownload(row)"
              v-auth="'file:download'"
            >
              下载
            </el-button>
            <el-button
              type="danger"
              size="small"
              @click="confirmDelete(row)"
              v-auth="'file:delete'"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        :current-page="currentPage"
        :page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
        style="display: flex; justify-content: flex-end; margin-top: 20px"
      />
    </div>
  </div>
</template>

<style scoped>
/* 卡片内边距走全局样式,这里不再覆盖 */
.control {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

/* 上传组件外层是个 div,得本身撑不开,抹平默认间距 */
.control :deep(.el-upload) {
  display: inline-flex;
}

/* 间距交给 flex gap,不然换行后第二个按钮多缩 8px */
.control :deep(.el-button + .el-button) {
  margin-left: 0;
}

.control-tip {
  margin-left: auto;
  font-size: 13px;
  color: var(--text-3);
}

:deep(.el-form-item) {
  margin-right: 16px;
}

:deep(.el-button + .el-button) {
  margin-left: 8px;
}

.icon {
  margin-right: 4px;
}

:deep(.search-input) {
  width: 200px;
}

:deep(.el-pagination .el-input) {
  width: 80px;
}
</style>

<script setup>
import { ref, onMounted } from 'vue'
import service from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'

const files = ref([])
const loading = ref(false)
const uploading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const queryForm = ref({
  name: '',
  platform: '',
})
const selectedRows = ref([])

const handleSelectionChange = (val) => {
  selectedRows.value = val
}

const fetchFiles = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/file', {
      params: {
        page: currentPage.value - 1,
        size: pageSize.value,
        name: queryForm.value.name || null,
        platform: queryForm.value.platform || null,
      },
    })
    files.value = response.content
    total.value = response.page.totalElements
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  selectedRows.value = []
  fetchFiles()
}

const resetForm = () => {
  queryForm.value = { name: '', platform: '' }
  currentPage.value = 1
  selectedRows.value = []
  fetchFiles()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  selectedRows.value = []
  fetchFiles()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  selectedRows.value = []
  fetchFiles()
}

const handleUploadSuccess = () => {
  ElMessage.success('文件上传成功')
  fetchFiles()
}

const handleUploadError = (error) => {
  ElMessage.error(error.message || '文件上传失败，请重试')
}

const beforeUpload = (file) => {
  const maxSize = 10 * 1024 * 1024
  if (file.size > maxSize) {
    ElMessage.error('文件大小不能超过10MB')
    return false
  }
  return true
}

const customUpload = async (options) => {
  const formData = new FormData()
  formData.append('file', options.file)
  uploading.value = true
  try {
    await service.post('/api/file/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  } finally {
    uploading.value = false
  }
}

const handleDownload = async (row) => {
  const response = await service.get(`/api/file/download/${row.id}`, {
    responseType: 'blob',
  })
  const filename = row.name || `file_${row.id}`
  const url = window.URL.createObjectURL(new Blob([response.data]))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
  ElMessage.success('文件下载成功')
}

const confirmDelete = (row) =>
  ElMessageBox.confirm(`确定要删除此文件吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => deleteFile(row.id))

const deleteFile = async (id) => {
  await service.delete('/api/file', { data: [id] })
  selectedRows.value = []
  await fetchFiles()
  ElMessage.success('删除成功')
}

const handleBatchDelete = () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请先选择要删除的文件')
    return
  }
  const filenames = selectedRows.value.map((row) => row.name).join(', ')
  ElMessageBox.confirm(`确定删除以下文件吗？${filenames}`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const ids = selectedRows.value.map((row) => row.id)
      await service.delete('/api/file', { data: ids })
      ElMessage.success('删除成功')
    } finally {
      selectedRows.value = []
      currentPage.value = 1
      await fetchFiles()
    }
  })
}

const formatFileSize = (size) => {
  if (!size) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let index = 0
  let formattedSize = size
  while (formattedSize >= 1024 && index < units.length - 1) {
    formattedSize /= 1024
    index++
  }
  return `${formattedSize.toFixed(2)} ${units[index]}`
}

onMounted(fetchFiles)
</script>
