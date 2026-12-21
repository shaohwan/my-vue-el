<template>
  <div class="user-page">
    <!-- 左侧机构树:点节点即按机构(含下级部门)过滤人员 -->
    <div class="org-panel" :class="{ collapsed: orgCollapsed }">
      <div class="org-header">
        <span v-if="!orgCollapsed" class="org-title">机构列表</span>
        <div class="org-actions" v-if="!orgCollapsed">
          <el-dropdown trigger="click" @command="handleOrgCommand">
            <el-icon class="org-toggle" title="更多操作"><Menu /></el-icon>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="refresh">刷新数据</el-dropdown-item>
                <el-dropdown-item command="expand">展开全部</el-dropdown-item>
                <el-dropdown-item command="collapse">折叠全部</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
        <el-icon class="org-toggle" @click="orgCollapsed = !orgCollapsed">
          <Expand v-if="orgCollapsed" />
          <Fold v-else />
        </el-icon>
      </div>
      <template v-if="!orgCollapsed">
        <el-input v-model="orgKeyword" placeholder="请输入关键字" clearable />
        <el-tree
          ref="orgTreeRef"
          class="org-tree"
          :data="orgs"
          :props="{ label: 'name', children: 'children' }"
          node-key="id"
          highlight-current
          default-expand-all
          :expand-on-click-node="false"
          :filter-node-method="filterOrgNode"
          @node-click="handleOrgClick"
        />
      </template>
    </div>

    <div class="user-main">
      <div class="search">
        <el-form :inline="true" :model="queryForm" @submit.prevent="handleSearch">
          <el-form-item>
            <el-input
              v-model="queryForm.username"
              placeholder="请输入用户名"
              clearable
              @keyup.enter="handleSearch"
            />
          </el-form-item>
          <el-form-item>
            <el-input
              v-model="queryForm.phone"
              placeholder="请输入手机号"
              clearable
              @keyup.enter="handleSearch"
            />
          </el-form-item>
          <el-form-item>
            <el-select v-model="queryForm.gender" placeholder="性别" clearable style="width: 120px">
              <el-option
                v-for="item in GENDERS"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleSearch" v-auth="'user:search'">
              <el-icon class="icon"><Search /></el-icon>
              查询
            </el-button>
            <el-button @click="resetForm" v-auth="'user:reset'">
              <el-icon class="icon"><Refresh /></el-icon>
              重置
            </el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="table">
        <div class="control">
          <el-button type="primary" @click="showAddDialog" v-auth="'user:add'">
            <el-icon class="icon"><Plus /></el-icon>
            新增
          </el-button>
          <el-button @click="exportToExcel" v-auth="'user:export'">
            <el-icon class="icon"><Download /></el-icon>
            导出
          </el-button>
          <el-button
            type="danger"
            plain
            :disabled="selectedRows.length === 0"
            @click="handleBatchDelete"
            v-auth="'user:delete'"
          >
            <el-icon class="icon"><Delete /></el-icon>
            批量删除
          </el-button>
          <span class="control-tip">共 {{ total }} 个用户</span>
        </div>
        <el-table
          :data="users"
          v-loading="loading"
          style="width: 100%"
          row-key="id"
          border
          empty-text="暂无用户数据"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="55" />
          <el-table-column
            prop="realName"
            label="姓名"
            align="center"
            min-width="100"
            show-overflow-tooltip
          />
          <el-table-column
            prop="username"
            label="用户名"
            align="center"
            min-width="120"
            show-overflow-tooltip
          />
          <el-table-column label="性别" align="center" width="80">
            <template #default="{ row }">
              <el-tag size="small" effect="light" round>{{ genderText(row.gender) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="phone" label="手机号" align="center" width="130" />
          <el-table-column label="所属机构" align="center" min-width="120" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.orgName || '/' }}
            </template>
          </el-table-column>
          <el-table-column label="状态" align="center" width="90">
            <template #default="{ row }">
              <el-tag :type="row.enabled ? 'success' : 'danger'" size="small" effect="light" round>
                {{ row.enabled ? '启用' : '禁用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="createTime" label="创建时间" align="center" width="180" />
          <el-table-column
            label="操作"
            align="center"
            width="110"
            fixed="right"
            class-name="op-col"
          >
            <template #default="{ row }">
              <el-button
                type="primary"
                size="small"
                @click="showEditDialog(row)"
                v-auth="'user:edit'"
              >
                修改
              </el-button>
              <el-button
                type="danger"
                size="small"
                @click="confirmDelete(row.id)"
                v-auth="'user:delete'"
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

    <add-or-update
      :title="dialogTitle"
      :form="form"
      :roles="roles"
      :positions="positions"
      :orgs="orgs"
      :visible="dialogVisible"
      @update:visible="dialogVisible = $event"
      @save="saveUser"
    />
  </div>
</template>

<style scoped>
.user-page {
  display: flex;
  align-items: stretch;
  gap: 12px;
}

.user-main {
  flex: 1;
  min-width: 0;
}

.org-panel {
  flex: 0 0 240px;
  padding: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 10px;
  box-shadow: var(--shadow-sm);
}

/* 收起后只留一条窄栏,腾出表格空间 */
.org-panel.collapsed {
  flex: 0 0 48px;
}

.org-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.org-panel.collapsed .org-header {
  justify-content: center;
}

.org-title {
  font-weight: 600;
  flex: 1;
}

.org-actions {
  display: flex;
  align-items: center;
}

.org-toggle {
  cursor: pointer;
  color: var(--text-2);
  outline: none;
}

.org-tree {
  margin-top: 12px;
  max-height: calc(100vh - 260px);
  overflow: auto;
  background: transparent;
}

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
import { ref, onMounted, watch } from 'vue'
import service from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Download, Delete, Fold, Expand, Menu } from '@element-plus/icons-vue'
import AddOrUpdate from './add-or-update.vue'

// 性别编码与后端 User.gender 保持一致
const GENDERS = [
  { label: '男', value: 0 },
  { label: '女', value: 1 },
  { label: '未知', value: 2 },
]

// 没填过性别的老数据后端返回 null,和筛选项一起按"未知"展示
const genderText = (gender) => GENDERS.find((item) => item.value === (gender ?? 2))?.label || '/'

const users = ref([])
const loading = ref(false)
const roles = ref([])
const positions = ref([])
const orgs = ref([])
const orgKeyword = ref('')
const orgCollapsed = ref(false)
const orgTreeRef = ref(null)
const dialogVisible = ref(false)
const dialogTitle = ref('')
const form = ref(emptyForm())
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const queryForm = ref({
  username: '',
  phone: '',
  gender: null,
  orgId: null,
})
const selectedRows = ref([])

function emptyForm() {
  return {
    id: null,
    username: '',
    password: '',
    realName: '',
    email: '',
    phone: '',
    gender: 0,
    enabled: true,
    orgId: null,
    roleIds: [],
    positionIds: [],
  }
}

watch(orgKeyword, (val) => {
  orgTreeRef.value?.filter(val)
})

const filterOrgNode = (value, data) => {
  if (!value) return true
  return (data.name || '').includes(value)
}

const handleOrgClick = (data) => {
  queryForm.value.orgId = data.id
  handleSearch()
}

const handleOrgCommand = (command) => {
  if (command === 'refresh') {
    refreshOrgTree()
  } else {
    setOrgExpand(command === 'expand')
  }
}

const refreshOrgTree = async () => {
  orgKeyword.value = ''
  orgTreeRef.value?.filter('')
  await fetchOrgs()
  ElMessage.success('刷新成功')
}

// el-tree 没有展开/折叠全部的现成方法,直接改内部节点的 expanded
const setOrgExpand = (expanded) => {
  const nodes = orgTreeRef.value?.store?.nodesMap || {}
  Object.values(nodes).forEach((node) => {
    node.expanded = expanded
  })
}

const showDialog = (title, user = null) => {
  dialogTitle.value = title
  form.value = user
    ? {
        id: user.id,
        username: user.username,
        password: '',
        realName: user.realName,
        email: user.email || '',
        phone: user.phone || '',
        gender: user.gender ?? 0,
        enabled: user.enabled,
        orgId: user.orgId || null,
        roleIds: user.roles ? user.roles.map((role) => role.id) : [],
        positionIds: user.positions ? user.positions.map((position) => position.id) : [],
      }
    : emptyForm()
  dialogVisible.value = true
}

const showAddDialog = () => showDialog('新增用户')

const showEditDialog = async (row) => {
  const user = await service.get(`/api/user/${row.id}`)
  showDialog('修改用户', user)
}

const saveUser = async (formData) => {
  if (!formData.id) {
    const userData = { ...formData }
    delete userData.id
    await service.post('/api/user', userData)
  } else {
    const userData = { ...formData }
    delete userData.password
    await service.put('/api/user', userData)
  }
  dialogVisible.value = false
  currentPage.value = 1 // 重置到第一页以显示最新数据
  selectedRows.value = [] // 清空选中状态
  await fetchUsers()
}

const confirmDelete = (id) =>
  ElMessageBox.confirm('确定要删除此用户吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => deleteUser(id))

const deleteUser = async (id) => {
  await service.delete('/api/user', { data: [id] })
  selectedRows.value = [] // 清空选中状态
  await fetchUsers()
  ElMessage.success('删除成功')
}

const handleSelectionChange = (val) => {
  selectedRows.value = val
}

const handleBatchDelete = () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请先选择要删除的用户')
    return
  }
  const usernames = selectedRows.value.map((row) => row.username).join(', ')
  ElMessageBox.confirm(`确定删除以下用户吗？${usernames}`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const ids = selectedRows.value.map((row) => row.id)
      await service.delete('/api/user', { data: ids })
      ElMessage.success('删除成功')
    } finally {
      // 不论成功或失败，都刷新界面
      selectedRows.value = []
      currentPage.value = 1 // 重置到第一页
      await fetchUsers()
    }
  })
}

const fetchUsers = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/user', {
      params: {
        page: currentPage.value - 1, // 0-based page for backend
        size: pageSize.value,
        username: queryForm.value.username || null,
        phone: queryForm.value.phone || null,
        gender: queryForm.value.gender ?? null,
        orgId: queryForm.value.orgId || null,
      },
    })
    users.value = response.content
    total.value = response.page.totalElements
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1 // 重置到第一页
  selectedRows.value = [] // 清空选中状态
  fetchUsers()
}

const resetForm = () => {
  queryForm.value = { username: '', phone: '', gender: null, orgId: null }
  orgKeyword.value = ''
  orgTreeRef.value?.setCurrentKey(null)
  currentPage.value = 1
  selectedRows.value = [] // 清空选中状态
  fetchUsers()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  selectedRows.value = [] // 清空选中状态
  fetchUsers()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  selectedRows.value = [] // 清空选中状态
  fetchUsers()
}

const exportToExcel = async () => {
  const response = await service.get('/api/user/export', {
    responseType: 'blob',
  })
  const contentDisposition = response.headers['content-disposition']
  const fileName = contentDisposition
    ? decodeURIComponent(
        contentDisposition.match(/filename\*=utf-8''(.+)/)?.[1] || 'user_excel.xlsx',
      )
    : 'user_excel.xlsx'
  const blob = new Blob([response.data], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  window.URL.revokeObjectURL(url)
  link.remove()
  ElMessage.success('导出成功')
}

const fetchOrgs = async () => {
  const response = await service.get('/api/org/tree')
  orgs.value = response
}

onMounted(async () => {
  await fetchUsers()
  const response = await service.get('/api/role')
  roles.value = response.content
  const response1 = await service.get('/api/post')
  positions.value = response1.content
  await fetchOrgs()
})
</script>
