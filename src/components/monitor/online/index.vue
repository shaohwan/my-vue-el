<template>
  <div>
    <div class="search">
      <el-form :inline="true" :model="queryForm" @submit.prevent="handleSearch">
        <el-form-item>
          <el-input
            v-model="queryForm.keyword"
            placeholder="请输入登录名或姓名"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
            class="search-input"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" v-auth="'monitor:online:all'">
            <el-icon class="icon"><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetQuery">
            <el-icon class="icon"><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="table">
      <div class="control">
        <el-button
          type="danger"
          plain
          :disabled="selectedRows.length === 0"
          @click="handleBatchLogout"
          v-auth="'monitor:online:force-logout'"
        >
          <el-icon class="icon"><CircleClose /></el-icon>
          批量强制下线
        </el-button>
        <span class="control-tip">当前 {{ total }} 个在线会话（同一账号多端各算一个）</span>
      </div>

      <el-table
        :data="onlineUsers"
        v-loading="loading"
        style="width: 100%"
        row-key="sessionId"
        border
        empty-text="当前没有在线会话"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" :selectable="canSelect" />
        <el-table-column
          prop="sessionId"
          label="会话编号"
          align="center"
          min-width="230"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            <span class="cell-code">{{ row.sessionId || '/' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="username" label="登录名" align="center" min-width="150">
          <template #default="{ row }">
            <span class="cell-code">{{ row.username }}</span>
            <el-tag
              v-if="isSelf(row)"
              type="success"
              size="small"
              effect="plain"
              round
              class="self-tag"
            >
              本端
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="姓名" align="center" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.realName || '/' }}</template>
        </el-table-column>
        <el-table-column label="账号类型" align="center" width="110">
          <template #default="{ row }">
            <el-tag :type="row.superAdmin ? 'warning' : 'info'" size="small" effect="light" round>
              {{ row.superAdmin ? '超级管理员' : '普通用户' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="登录 IP" align="center" width="130">
          <template #default="{ row }">{{ row.ip || '/' }}</template>
        </el-table-column>
        <el-table-column label="登录地点" align="center" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ row.address || '/' }}</template>
        </el-table-column>
        <el-table-column label="浏览器 / 系统" align="center" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            <span :title="row.userAgent">{{ clientText(row) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="loginTime" label="登录时间" align="center" width="180">
          <template #default="{ row }">{{ row.loginTime || '/' }}</template>
        </el-table-column>
        <el-table-column label="会话剩余" align="center" width="120">
          <template #default="{ row }">
            <el-tooltip :content="`有效期至 ${row.tokenExpiry}`" placement="top">
              <span>{{ remainText(row) }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column
          label="操作"
          align="center"
          width="110"
          fixed="right"
          class-name="op-col"
          v-auth="'monitor:online:force-logout'"
        >
          <template #default="{ row }">
            <el-button
              type="danger"
              size="small"
              :disabled="isSelf(row)"
              :title="isSelf(row) ? '不能强制下线自己正在用的这台设备' : ''"
              @click="handleLogout(row)"
            >
              强制下线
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
/* 卡片内边距走全局样式,这里只管工具栏 */
.control {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

/* 间距交给 flex gap,否则换行后第二颗按钮多缩 8px */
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

.icon {
  margin-right: 4px;
}

.cell-code {
  font-family: Consolas, Monaco, monospace;
  font-size: 13px;
  color: var(--text-2);
}

.self-tag {
  margin-left: 6px;
}

:deep(.search-input) {
  width: 220px;
}
</style>

<script setup>
import { ref, computed, onMounted } from 'vue'
import service from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

const onlineUsers = ref([])
const loading = ref(false)
const selectedRows = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const queryForm = ref({ keyword: '' })

// 会话号就在后端签发的 access token 里,解一下就能认出哪一行是自己
const decodeSessionId = (token) => {
  const payload = token?.split('.')[1]
  if (!payload) return ''
  try {
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))).sid || ''
  } catch {
    return ''
  }
}

const currentSessionId = computed(() => decodeSessionId(authStore.accessToken))
const isSelf = (row) => !!currentSessionId.value && row.sessionId === currentSessionId.value
// 自己这台设备的勾选框直接禁用,全选也会跳过它,不依赖后端拦
const canSelect = (row) => !isSelf(row)

const clientText = (row) => [row.browser, row.os].filter(Boolean).join(' / ') || '/'

const remainText = (row) => {
  const minutes = Number(row.remainMinutes ?? 0)
  if (minutes <= 0) return '即将过期'
  const hours = Math.floor(minutes / 60)
  return hours >= 1 ? `${hours} 小时 ${minutes % 60} 分` : `${minutes} 分钟`
}

const fetchOnlineUsers = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/monitor/online', {
      params: {
        page: currentPage.value - 1,
        size: pageSize.value,
        keyword: queryForm.value.keyword || null,
      },
    })
    onlineUsers.value = response.content
    total.value = response.page.totalElements
  } finally {
    loading.value = false
  }
}

const handleSelectionChange = (rows) => {
  selectedRows.value = rows
}

const doLogout = async (sessionIds, tip) => {
  await service.delete('/api/monitor/online', { data: sessionIds })
  ElMessage.success(`${tip}已强制下线`)
}

const handleLogout = (row) =>
  ElMessageBox.confirm(`确定要强制下线 ${row.username} 的这台设备吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        await doLogout([row.sessionId], row.username)
      } finally {
        selectedRows.value = []
        await fetchOnlineUsers()
      }
    })
    .catch(() => {})

const handleBatchLogout = () => {
  // 本端已经勾不到,这里再兜一道,免得整批被后端拦下
  const selected = selectedRows.value.filter((row) => !isSelf(row))
  if (!selected.length) {
    ElMessage.warning('请先选择要下线的会话')
    return
  }
  const names = selected.map((row) => `${row.username}(${clientText(row)})`).join('、')
  ElMessageBox.confirm(`确定要强制下线 ${names} 吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        await doLogout(
          selected.map((row) => row.sessionId),
          `已下线 ${selected.length} 个`,
        )
      } finally {
        selectedRows.value = []
        await fetchOnlineUsers()
      }
    })
    .catch(() => {})
}

const handleSearch = () => {
  currentPage.value = 1
  selectedRows.value = []
  fetchOnlineUsers()
}

const resetQuery = () => {
  queryForm.value = { keyword: '' }
  currentPage.value = 1
  selectedRows.value = []
  fetchOnlineUsers()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  selectedRows.value = []
  fetchOnlineUsers()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  selectedRows.value = []
  fetchOnlineUsers()
}

onMounted(fetchOnlineUsers)
</script>
