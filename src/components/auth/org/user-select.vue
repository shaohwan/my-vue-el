<template>
  <el-dialog
    title="用户选择"
    v-model="visible"
    width="880px"
    append-to-body
    draggable
    @open="handleOpen"
  >
    <el-form :inline="true" :model="queryForm" class="query" @submit.prevent="handleSearch">
      <el-form-item label="用户名">
        <el-input
          v-model="queryForm.username"
          placeholder="请输入"
          clearable
          @keyup.enter="handleSearch"
        />
      </el-form-item>
      <el-form-item label="手机号">
        <el-input
          v-model="queryForm.phone"
          placeholder="请输入"
          clearable
          @keyup.enter="handleSearch"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">
          <el-icon class="icon"><Search /></el-icon>
          查询
        </el-button>
        <el-button @click="handleReset">
          <el-icon class="icon"><Refresh /></el-icon>
          重置
        </el-button>
      </el-form-item>
    </el-form>
    <el-table
      :data="users"
      v-loading="loading"
      border
      max-height="360"
      highlight-current-row
      row-key="id"
      empty-text="暂无用户数据"
      @current-change="handleCurrentChange"
      @row-dblclick="handleRowDblClick"
    >
      <el-table-column label="选择" width="60" align="center">
        <template #default="{ row }">
          <el-radio v-model="selectedId" :value="row.id" />
        </template>
      </el-table-column>
      <el-table-column prop="id" label="用户ID" align="center" width="90" />
      <el-table-column prop="username" label="用户名" align="center" show-overflow-tooltip />
      <el-table-column prop="realName" label="姓名" align="center" show-overflow-tooltip />
      <el-table-column prop="phone" label="手机号" align="center" show-overflow-tooltip />
      <el-table-column prop="createTime" label="创建时间" align="center" width="180" />
    </el-table>
    <el-pagination
      :current-page="currentPage"
      :page-size="pageSize"
      :page-sizes="[10, 20, 50, 100]"
      layout="total, sizes, prev, pager, next, jumper"
      :total="total"
      @size-change="handleSizeChange"
      @current-change="handlePageChange"
      style="display: flex; justify-content: flex-end; margin-top: 16px"
    />
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="confirm">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import service from '@/utils/request'
import { ElMessage } from 'element-plus'

const props = defineProps({
  visible: { type: Boolean, default: false },
})

const emit = defineEmits(['update:visible', 'confirm'])

const users = ref([])
const loading = ref(false)
const selectedId = ref(null)
const selectedRow = ref(null)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const queryForm = ref({ username: '', phone: '' })

const visible = ref(props.visible)
watch(
  () => props.visible,
  (val) => {
    visible.value = val
  },
)
watch(visible, (val) => {
  emit('update:visible', val)
})

// 每次打开都重新拉列表,清掉上次的选中
const handleOpen = () => {
  selectedId.value = null
  selectedRow.value = null
  currentPage.value = 1
  fetchUsers()
}

const fetchUsers = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/user', {
      params: {
        page: currentPage.value - 1, // 后端从 0 开始
        size: pageSize.value,
        username: queryForm.value.username || null,
        phone: queryForm.value.phone || null,
      },
    })
    users.value = response.content
    total.value = response.page.totalElements
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  fetchUsers()
}

const handleReset = () => {
  queryForm.value = { username: '', phone: '' }
  handleSearch()
}

const handleCurrentChange = (row) => {
  if (!row) return
  selectedId.value = row.id
  selectedRow.value = row
}

// 双击行直接选中并回填,不用再点确定
const handleRowDblClick = (row) => {
  selectedId.value = row.id
  selectedRow.value = row
  emitConfirm(row)
}

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  fetchUsers()
}

const handlePageChange = (val) => {
  currentPage.value = val
  fetchUsers()
}

const emitConfirm = (row) => {
  if (!row) {
    ElMessage.warning('请选择一个用户')
    return
  }
  emit('confirm', { id: row.id, name: row.realName || row.username })
  visible.value = false
}

const confirm = () => {
  emitConfirm(users.value.find((user) => user.id === selectedId.value) || selectedRow.value)
}
</script>

<style scoped>
.query {
  margin-bottom: 4px;
}

:deep(.el-form-item) {
  margin-right: 16px;
  margin-bottom: 8px;
}

.icon {
  margin-right: 4px;
}
</style>
