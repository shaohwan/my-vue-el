<template>
  <div>
    <div class="search">
      <el-form :inline="true" :model="queryForm" @submit.prevent="handleSearch">
        <el-form-item>
          <el-input
            v-model="queryForm.title"
            placeholder="标题"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item>
          <el-select v-model="queryForm.status" placeholder="状态" clearable style="width: 140px">
            <el-option
              v-for="item in STATUSES"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" v-auth="'notice:search'">
            <el-icon class="icon"><Search /></el-icon>
            查询
          </el-button>
          <el-button @click="resetForm" v-auth="'notice:reset'">
            <el-icon class="icon"><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>
    <div class="table">
      <div class="control">
        <el-button type="primary" @click="showAdd" v-auth="'notice:add'">
          <el-icon class="icon"><Plus /></el-icon>
          新增
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="selectedRows.length === 0"
          @click="handleBatchDelete"
          v-auth="'notice:delete'"
        >
          <el-icon class="icon"><Delete /></el-icon>
          批量删除
        </el-button>
        <span class="control-tip">共 {{ total }} 条公告</span>
      </div>
      <el-table
        :data="notices"
        v-loading="loading"
        style="width: 100%"
        row-key="id"
        border
        empty-text="暂无公告数据"
        @selection-change="handleSelectionChange"
        @row-dblclick="showView"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="title" label="标题" min-width="240" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="notice-title" @click="showView(row)">{{ row.title }}</span>
          </template>
        </el-table-column>
        <el-table-column
          prop="publisher"
          label="发布人"
          align="center"
          width="120"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.publisher || '/' }}</template>
        </el-table-column>
        <el-table-column prop="publishTime" label="发布时间" align="center" width="180">
          <template #default="{ row }">{{ row.publishTime || '/' }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" align="center" width="180" />
        <el-table-column prop="status" label="状态" align="center" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small" effect="light" round>
              {{ statusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="120" fixed="right" class-name="op-col">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="showView(row)">查看</el-button>
            <el-button
              type="danger"
              size="small"
              @click="confirmDelete(row.id)"
              v-auth="'notice:delete'"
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
/* 工具栏和表格之间留点间距,否则新增按钮紧贴表头 */
.control {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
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

/* 标题点开就是查看页,给个可点的提示 */
.notice-title {
  cursor: pointer;
}

.notice-title:hover {
  color: var(--brand);
}
</style>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import service from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, Delete } from '@element-plus/icons-vue'

const router = useRouter()

const STATUSES = [
  { value: 0, label: '草稿' },
  { value: 1, label: '已发送' },
]

const notices = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const queryForm = ref({ title: '', status: null })
const selectedRows = ref([])

const statusText = (status) => STATUSES.find((item) => item.value === status)?.label || '/'

// 新增/编辑/查看都是整页表单,靠 query 区分形态
const openEdit = (query) => router.push({ path: '/system/notice/edit', query })

const showAdd = () => openEdit({ mode: 'add' })

const showView = (row) => openEdit({ mode: 'view', id: row.id })

const confirmDelete = (id) =>
  ElMessageBox.confirm('确定要删除此公告吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => deleteNotices([id]))

const handleBatchDelete = () => {
  if (!selectedRows.value.length) {
    ElMessage.warning('请先选择要删除的公告')
    return
  }
  const names = selectedRows.value.map((row) => row.title).join(', ')
  ElMessageBox.confirm(`确定删除以下公告吗？${names}`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => deleteNotices(selectedRows.value.map((row) => row.id)))
}

const deleteNotices = async (ids) => {
  await service.delete('/api/notice', { data: ids })
  selectedRows.value = []
  ElMessage.success('删除成功')
  await fetchNotices()
}

const handleSelectionChange = (val) => {
  selectedRows.value = val
}

const fetchNotices = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/notice', {
      params: {
        page: currentPage.value - 1, // 后端从 0 开始
        size: pageSize.value,
        title: queryForm.value.title || null,
        status: queryForm.value.status ?? null,
      },
    })
    notices.value = response.content
    total.value = response.page.totalElements
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  fetchNotices()
}

const resetForm = () => {
  queryForm.value = { title: '', status: null }
  handleSearch()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  fetchNotices()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  fetchNotices()
}

onMounted(fetchNotices)
</script>
