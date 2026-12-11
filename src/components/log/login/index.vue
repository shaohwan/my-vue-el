<template>
  <div>
    <div class="search">
      <el-form :inline="true" :model="queryForm" @submit.prevent="handleSearch">
        <el-form-item>
          <el-input v-model="queryForm.username" placeholder="请输入用户名" @clear="handleSearch" />
        </el-form-item>
        <el-form-item>
          <el-date-picker
            v-model="queryForm.startTime"
            type="date"
            placeholder="选择开始时间"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item>
          <el-date-picker
            v-model="queryForm.endTime"
            type="date"
            placeholder="选择结束时间"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" v-auth="'log:login:search'"
            >搜索</el-button
          >
          <el-button @click="resetForm" v-auth="'log:login:reset'">重置</el-button>
          <el-button type="success" @click="exportToExcel" v-auth="'log:login:export'"
            >导出</el-button
          >
        </el-form-item>
      </el-form>
    </div>
    <div class="table">
      <el-table :data="logs" style="width: 100%" border>
        <el-table-column label="序号" width="80" align="center">
          <template #default="{ $index }">
            {{ (currentPage - 1) * pageSize + $index + 1 }}
          </template>
        </el-table-column>
        <el-table-column prop="username" label="用户名" align="center" />
        <el-table-column prop="ip" label="IP地址" align="center" />
        <el-table-column prop="address" label="登录地点" align="center" />
        <el-table-column prop="userAgent" label="User Agent" align="center" show-overflow-tooltip />
        <el-table-column label="登录状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'">
              {{ row.status === 1 ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作类型" width="110" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.operation === 0 ? 'success' : row.operation === 1 ? 'info' : 'danger'"
            >
              {{ row.operation === 0 ? '登录成功' : row.operation === 1 ? '退出成功' : '账号错误' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="200" align="center" />
      </el-table>
      <el-pagination
        :current-page="currentPage"
        :page-size="pageSize"
        :page-sizes="[5, 10, 20, 50]"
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
.search {
  padding: 8px;
}

.table {
  padding: 8px;
}

:deep(.el-form-item) {
  margin-right: 16px;
}

:deep(.el-button + .el-button) {
  margin-left: 8px;
  /* 按钮间距 */
}
</style>

<script setup>
import { ref } from 'vue'
import service from '@/utils/request'

const logs = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const queryForm = ref({
  username: '',
})

const fetchLogs = async () => {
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

fetchLogs()
</script>
