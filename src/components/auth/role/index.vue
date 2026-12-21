<template>
  <div>
    <div class="search">
      <el-form :inline="true" :model="queryForm" @submit.prevent="handleSearch">
        <el-form-item>
          <el-input
            v-model="queryForm.name"
            placeholder="请输入角色名称"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" v-auth="'role:search'">
            <el-icon class="icon"><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetForm" v-auth="'role:reset'">
            <el-icon class="icon"><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>
    <div class="table">
      <div class="control">
        <el-button type="primary" @click="showAddDialog" v-auth="'role:add'">
          <el-icon class="icon"><Plus /></el-icon>
          新增
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="selectedRows.length === 0"
          @click="handleBatchDelete"
          v-auth="'role:delete'"
        >
          <el-icon class="icon"><Delete /></el-icon>
          批量删除
        </el-button>
        <span class="control-tip">共 {{ total }} 个角色</span>
      </div>
      <el-table
        :data="roles"
        v-loading="loading"
        style="width: 100%"
        border
        empty-text="暂无角色数据"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column
          prop="name"
          label="角色名称"
          align="center"
          min-width="140"
          show-overflow-tooltip
        />
        <el-table-column label="描述" align="center" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ row.description || '/' }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" align="center" width="180" />
        <el-table-column label="操作" align="center" width="110" fixed="right" class-name="op-col">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              @click="showEditDialog(row)"
              v-auth="'role:edit'"
            >
              编辑
            </el-button>
            <el-button
              type="danger"
              size="small"
              @click="confirmDelete(row.id)"
              v-auth="'role:delete'"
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
      :permission-tree="permissionTree"
      :tree-props="treeProps"
      :visible="dialogVisible"
      @update:visible="dialogVisible = $event"
      @save="saveRole"
    />
  </div>
</template>

<style scoped>
/* 搜索区和表格的卡片内边距走全局样式,这里不再覆盖 */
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
</style>

<script setup>
import { ref, onMounted } from 'vue'
import service from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import AddOrUpdate from './add-or-update.vue'

const roles = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('')
// 内置首页固定授予所有用户,与菜单管理的保护保持一致
const HOME_MENU_URL = 'overview/index'
const form = ref({
  id: null,
  name: '',
  description: '',
  permissionIds: [],
})
const permissionTree = ref([])
// disabled 键让首页节点只展示不可操作
const treeProps = { label: 'name', children: 'children', disabled: 'disabled' }
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const queryForm = ref({
  name: '',
})
const selectedRows = ref([])

const showDialog = (title, role = null) => {
  dialogTitle.value = title
  form.value = role
    ? {
        id: role.id,
        name: role.name,
        description: role.description || '',
        permissionIds: role.permissionIds || [],
      }
    : {
        id: null,
        name: '',
        description: '',
        permissionIds: [],
      }
  dialogVisible.value = true
}

const showAddDialog = () => showDialog('新增角色')

const showEditDialog = async (row) => {
  const role = await service.get(`/api/role/${row.id}`)
  showDialog('编辑角色', role)
}

const saveRole = async (formData) => {
  const data = { ...formData }
  if (data.id) {
    await service.put('/api/role', data)
  } else {
    await service.post('/api/role', data)
  }
  dialogVisible.value = false
  currentPage.value = 1 // 重置到第一页以显示最新数据
  selectedRows.value = [] // 清空选中状态
  await fetchRoles()
}

const confirmDelete = (id) =>
  ElMessageBox.confirm('确定要删除此角色吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => deleteRole(id))

const deleteRole = async (id) => {
  await service.delete('/api/role', { data: [id] })
  selectedRows.value = [] // 清空选中状态
  await fetchRoles()
  ElMessage.success('删除成功')
}

const handleSelectionChange = (val) => {
  selectedRows.value = val
}

const handleBatchDelete = () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请先选择要删除的角色')
    return
  }
  const names = selectedRows.value.map((row) => row.name).join(', ')
  ElMessageBox.confirm(`确定删除以下角色吗？${names}`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const ids = selectedRows.value.map((row) => row.id)
      await service.delete('/api/role', { data: ids })
      ElMessage.success('删除成功')
    } finally {
      // 不论成功或失败，都刷新界面
      selectedRows.value = []
      currentPage.value = 1 // 重置到第一页
      await fetchRoles()
    }
  })
}

const fetchRoles = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/role', {
      params: {
        page: currentPage.value - 1, // 0-based page for backend
        size: pageSize.value,
        name: queryForm.value.name || null,
      },
    })
    roles.value = response.content
    total.value = response.page.totalElements
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1 // 重置到第一页
  selectedRows.value = [] // 清空选中状态
  fetchRoles()
}

const resetForm = () => {
  queryForm.value = { name: '' }
  currentPage.value = 1
  selectedRows.value = [] // 清空选中状态
  fetchRoles()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  selectedRows.value = [] // 清空选中状态
  fetchRoles()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  selectedRows.value = [] // 清空选中状态
  fetchRoles()
}

// 首页节点固定不可勾选,只能由系统默认授予
const markHomeDisabled = (nodes) => {
  nodes.forEach((node) => {
    if (node.url === HOME_MENU_URL) {
      node.disabled = true
    } else if (node.children?.length) {
      markHomeDisabled(node.children)
    }
  })
}

onMounted(async () => {
  await fetchRoles()
  const tree = await service.get('/api/menu/tree')
  markHomeDisabled(tree)
  permissionTree.value = tree
})
</script>
