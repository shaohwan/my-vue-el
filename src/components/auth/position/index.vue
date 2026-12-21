<template>
  <div>
    <div class="search">
      <el-form :inline="true" :model="queryForm" @submit.prevent="handleSearch">
        <el-form-item>
          <el-input
            v-model="queryForm.code"
            placeholder="请输入岗位编码"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item>
          <el-input
            v-model="queryForm.name"
            placeholder="请输入岗位名称"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" v-auth="'post:search'">
            <el-icon class="icon"><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetForm" v-auth="'post:reset'">
            <el-icon class="icon"><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>
    <div class="table">
      <div class="control">
        <el-button type="primary" @click="showAddDialog" v-auth="'post:add'">
          <el-icon class="icon"><Plus /></el-icon>
          新增
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="selectedRows.length === 0"
          @click="handleBatchDelete"
          v-auth="'post:delete'"
        >
          <el-icon class="icon"><Delete /></el-icon>
          批量删除
        </el-button>
        <span class="control-tip">共 {{ total }} 个岗位</span>
      </div>
      <el-table
        :data="positions"
        v-loading="loading"
        style="width: 100%"
        row-key="id"
        border
        empty-text="暂无岗位数据"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="code" label="岗位编码" align="center" min-width="140">
          <template #default="{ row }">
            <span class="cell-code">{{ row.code }}</span>
          </template>
        </el-table-column>
        <el-table-column
          prop="name"
          label="岗位名称"
          align="center"
          min-width="160"
          show-overflow-tooltip
        />
        <el-table-column prop="createTime" label="创建时间" align="center" width="180" />
        <el-table-column label="操作" align="center" width="110" fixed="right" class-name="op-col">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              @click="showEditDialog(row)"
              v-auth="'post:edit'"
            >
              编辑
            </el-button>
            <el-button
              type="danger"
              size="small"
              @click="confirmDelete(row.id)"
              v-auth="'post:delete'"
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
    <add-or-update
      :title="dialogTitle"
      :form="form"
      :visible="dialogVisible"
      @update:visible="dialogVisible = $event"
      @save="savePosition"
    />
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

/* 间距改由 flex gap 统一控制,否则换行后第二个按钮会多缩进 8px */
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
  /* 按钮间距 */
}

.icon {
  margin-right: 4px;
}

.cell-code {
  font-family: Consolas, Monaco, monospace;
  font-size: 13px;
  color: var(--text-2);
}
</style>

<script setup>
import { ref, onMounted } from 'vue'
import service from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import AddOrUpdate from './add-or-update.vue'

const positions = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('')
const form = ref({
  id: null,
  code: '',
  name: '',
})
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const queryForm = ref({
  code: '',
  name: '',
})
const selectedRows = ref([])

const showDialog = (title, position = null) => {
  dialogTitle.value = title
  form.value = position
    ? {
        id: position.id,
        code: position.code,
        name: position.name,
      }
    : {
        id: null,
        code: '',
        name: '',
      }
  dialogVisible.value = true
}

const showAddDialog = () => showDialog('新增岗位')

const showEditDialog = async (row) => {
  const position = await service.get(`/api/post/${row.id}`)
  showDialog('编辑岗位', position)
}

const savePosition = async (formData) => {
  if (!formData.id) {
    const positionData = { ...formData }
    delete positionData.id
    await service.post('/api/post', positionData)
  } else {
    const positionData = { ...formData }
    await service.put('/api/post', positionData)
  }
  dialogVisible.value = false
  currentPage.value = 1 // 重置到第一页以显示最新数据
  selectedRows.value = [] // 清空选中状态
  await fetchPositions()
}

const confirmDelete = (id) =>
  ElMessageBox.confirm('确定要删除此岗位吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => deletePosition(id))

const deletePosition = async (id) => {
  await service.delete('/api/post', { data: [id] })
  selectedRows.value = [] // 清空选中状态
  await fetchPositions()
  ElMessage.success('删除成功')
}

const handleSelectionChange = (val) => {
  selectedRows.value = val
}

const handleBatchDelete = () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请先选择要删除的岗位')
    return
  }
  const names = selectedRows.value.map((row) => row.name).join(', ')
  ElMessageBox.confirm(`确定删除以下岗位吗？${names}`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const ids = selectedRows.value.map((row) => row.id)
      await service.delete('/api/post', { data: ids })
      ElMessage.success('删除成功')
    } finally {
      // 不论成功或失败，都刷新界面
      selectedRows.value = []
      currentPage.value = 1 // 重置到第一页
      await fetchPositions()
    }
  })
}

const fetchPositions = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/post', {
      params: {
        page: currentPage.value - 1, // 0-based page for backend
        size: pageSize.value,
        code: queryForm.value.code || null,
        name: queryForm.value.name || null,
      },
    })
    positions.value = response.content
    total.value = response.page.totalElements
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1 // 重置到第一页
  selectedRows.value = [] // 清空选中状态
  fetchPositions()
}

const resetForm = () => {
  queryForm.value = { code: '', name: '' }
  currentPage.value = 1
  selectedRows.value = [] // 清空选中状态
  fetchPositions()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  selectedRows.value = [] // 清空选中状态
  fetchPositions()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  selectedRows.value = [] // 清空选中状态
  fetchPositions()
}

onMounted(fetchPositions)
</script>
