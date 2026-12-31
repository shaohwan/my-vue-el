<template>
  <div>
    <div class="search">
      <el-form :inline="true" :model="queryForm" @submit.prevent="handleSearch">
        <el-form-item>
          <el-input
            v-model="queryForm.username"
            placeholder="请输入用户名"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item>
          <el-date-picker
            v-model="queryForm.startTime"
            type="date"
            placeholder="选择开始时间"
            value-format="YYYY-MM-DD"
            clearable
          />
        </el-form-item>
        <el-form-item>
          <el-date-picker
            v-model="queryForm.endTime"
            type="date"
            placeholder="选择结束时间"
            value-format="YYYY-MM-DD"
            clearable
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" v-auth="'log:login:search'">
            <el-icon class="icon"><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetForm" v-auth="'log:login:reset'">
            <el-icon class="icon"><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>
    <div class="table">
      <div class="control">
        <el-button type="success" plain @click="exportToExcel" v-auth="'log:login:export'">
          <el-icon class="icon"><Download /></el-icon>
          导出
        </el-button>
        <span class="control-tip">共 {{ total }} 条记录</span>
      </div>
      <el-table
        :data="logs"
        v-loading="loading"
        style="width: 100%"
        border
        empty-text="暂无登录日志"
      >
        <el-table-column label="序号" width="80" align="center">
          <template #default="{ $index }">
            {{ (currentPage - 1) * pageSize + $index + 1 }}
          </template>
        </el-table-column>
        <el-table-column
          prop="username"
          label="用户名"
          align="center"
          min-width="120"
          show-overflow-tooltip
        />
        <el-table-column prop="ip" label="IP地址" align="center" width="140" />
        <el-table-column
          prop="address"
          label="登录地点"
          align="center"
          min-width="140"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.address || '/' }}</template>
        </el-table-column>
        <el-table-column
          prop="userAgent"
          label="User Agent"
          align="center"
          min-width="200"
          show-overflow-tooltip
        />
        <el-table-column label="登录状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.status === 1 ? 'success' : 'danger'"
              size="small"
              effect="light"
              round
            >
              {{ row.status === 1 ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作类型" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="operationOf(row.operation).tag" size="small" effect="light" round>
              {{ operationOf(row.operation).text }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="180" align="center" />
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
import { ElMessage } from 'element-plus'

const logs = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const queryForm = ref({
  username: '',
  startTime: '',
  endTime: '',
})

// 操作类型后端是枚举按 ORDINAL 落库,新增枚举值只改这里,别再用三元链兜底
const OPERATIONS = {
  0: { text: '登录成功', tag: 'success' },
  1: { text: '退出成功', tag: 'info' },
  2: { text: '账号错误', tag: 'danger' },
  3: { text: '重置密码', tag: 'warning' },
}
const operationOf = (value) => OPERATIONS[value] || { text: '未知', tag: 'info' }

const fetchLogs = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/log/login', {
      params: {
        page: currentPage.value - 1, // 0-based page for backend
        size: pageSize.value,
        username: queryForm.value.username || null,
        startTime: queryForm.value.startTime || null,
        endTime: queryForm.value.endTime || null,
      },
    })
    logs.value = response.content
    total.value = response.page.totalElements
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1 // 重置到第一页
  fetchLogs()
}

const resetForm = () => {
  queryForm.value = { username: '', startTime: '', endTime: '' }
  currentPage.value = 1
  fetchLogs()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  fetchLogs()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  fetchLogs()
}

const exportToExcel = async () => {
  const response = await service.get('/api/log/login/export', {
    responseType: 'blob',
  })
  const contentDisposition = response.headers['content-disposition']
  const fileName = contentDisposition
    ? decodeURIComponent(
        contentDisposition.match(/filename\*=utf-8''(.+)/)?.[1] || 'log_login_excel.xlsx',
      )
    : 'log_login_excel.xlsx'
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

onMounted(fetchLogs)
</script>
