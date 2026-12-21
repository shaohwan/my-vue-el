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
            class="search-input"
          />
        </el-form-item>
        <el-form-item>
          <el-input
            v-model="queryForm.module"
            placeholder="请输入模块名"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
            class="search-input"
          />
        </el-form-item>
        <el-form-item>
          <el-input
            v-model="queryForm.requestUri"
            placeholder="请输入请求URI"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
            class="search-input"
          />
        </el-form-item>
        <el-form-item>
          <el-select
            v-model="queryForm.status"
            placeholder="请选择操作状态"
            clearable
            @clear="handleSearch"
            class="search-select"
          >
            <el-option label="成功" :value="1" />
            <el-option label="失败" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" v-auth="'log:operate:search'">
            <el-icon class="icon"><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetForm" v-auth="'log:operate:reset'">
            <el-icon class="icon"><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>
    <div class="table">
      <div class="control">
        <span class="control-tip">共 {{ total }} 条记录</span>
      </div>
      <el-table
        :data="logs"
        v-loading="loading"
        style="width: 100%"
        border
        empty-text="暂无操作日志"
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
        <el-table-column
          prop="module"
          label="模块名"
          align="center"
          min-width="120"
          show-overflow-tooltip
        />
        <el-table-column
          prop="requestUri"
          label="请求URI"
          align="center"
          min-width="200"
          show-overflow-tooltip
        />
        <el-table-column prop="requestMethod" label="请求方法" width="100" align="center" />
        <el-table-column
          prop="address"
          label="登录地点"
          align="center"
          min-width="140"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.address || '/' }}</template>
        </el-table-column>
        <el-table-column label="操作类型" width="110" align="center">
          <template #default="{ row }">
            <el-tag
              :type="
                row.type === 1
                  ? 'success'
                  : row.type === 2
                    ? 'info'
                    : row.type === 3
                      ? 'warning'
                      : 'danger'
              "
              size="small"
              effect="light"
              round
            >
              {{
                row.type === 1 ? '新增' : row.type === 2 ? '修改' : row.type === 3 ? '删除' : '其它'
              }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="duration" label="执行时长" width="100" align="center">
          <template #default="{ row }"> {{ row.duration }}ms </template>
        </el-table-column>
        <el-table-column label="操作状态" width="100" align="center">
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
        <el-table-column prop="createTime" label="创建时间" width="180" align="center" />
        <el-table-column label="操作" align="center" width="80" fixed="right" class-name="op-col">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              @click="showDetail(row)"
              v-auth="'log:operate:view'"
            >
              详情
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

    <detail
      :visible="detailVisible"
      :log-id="selectedLogId"
      @update:visible="detailVisible = $event"
    />
  </div>
</template>

<style scoped>
/* 搜索卡片内边距走全局样式 */
.control {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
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

:deep(.search-select) {
  width: 200px;
}

:deep(.el-pagination .el-input) {
  width: 80px;
}
</style>

<script setup>
import { ref, onMounted } from 'vue'
import service from '@/utils/request'
import Detail from './detail.vue'

const logs = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const queryForm = ref({
  username: '',
  module: '',
  requestUri: '',
  status: null,
})
const detailVisible = ref(false)
const selectedLogId = ref(0)

const fetchLogs = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/log/operate', {
      params: {
        page: currentPage.value - 1, // 后端分页从0开始
        size: pageSize.value,
        username: queryForm.value.username || null,
        module: queryForm.value.module || null,
        requestUri: queryForm.value.requestUri || null,
        status: queryForm.value.status !== null ? queryForm.value.status : null,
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
  queryForm.value = { username: '', module: '', requestUri: '', status: null }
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

const showDetail = (row) => {
  selectedLogId.value = row.id
  detailVisible.value = true
}

onMounted(fetchLogs)
</script>
