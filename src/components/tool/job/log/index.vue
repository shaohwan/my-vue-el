<template>
  <div>
    <div class="search">
      <el-form :inline="true" :model="queryForm" @submit.prevent="handleQuery">
        <el-form-item>
          <el-input
            v-model.number="queryForm.jobId"
            placeholder="请输入任务ID"
            clearable
            @clear="handleQuery"
            @keyup.enter="handleQuery"
            class="search-input"
          />
        </el-form-item>
        <el-form-item>
          <el-input
            v-model="queryForm.jobName"
            placeholder="请输入任务名称"
            clearable
            @clear="handleQuery"
            @keyup.enter="handleQuery"
            class="search-input"
          />
        </el-form-item>
        <el-form-item>
          <el-select
            v-model="queryForm.jobGroup"
            placeholder="请选择任务组名"
            clearable
            @clear="handleQuery"
            class="search-select"
          >
            <el-option label="默认" value="default" />
            <el-option label="系统" value="system" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">
            <el-icon class="icon"><Search /></el-icon>
            查询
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
        <span class="control-tip">共 {{ total }} 条日志</span>
      </div>
      <el-table
        :data="logs"
        v-loading="loading"
        style="width: 100%"
        border
        empty-text="暂无执行日志"
      >
        <el-table-column prop="jobId" label="任务ID" align="center" width="90" />
        <el-table-column
          prop="jobName"
          label="任务名称"
          align="center"
          min-width="140"
          show-overflow-tooltip
        />
        <el-table-column label="任务组名" align="center" width="110">
          <template #default="{ row }">
            <el-tag size="small" effect="light" round>{{ jobGroupText(row.jobGroup) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="执行方法" align="center" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="cell-code">{{ row.beanName + '.' + row.method + '()' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="90">
          <template #default="{ row }">
            <el-tag
              :type="row.status === 1 ? 'success' : 'danger'"
              size="small"
              effect="light"
              round
            >
              {{ row.status === 1 ? '正常' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="times" label="时长(ms)" align="center" width="100" />
        <el-table-column prop="createTime" label="执行时间" align="center" width="180" />
        <el-table-column label="操作" align="center" width="80" fixed="right" class-name="op-col">
          <template #default="{ row }">
            <el-button
              size="small"
              type="primary"
              @click="showDetailDialog(row)"
              v-auth="'job:log:view'"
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

    <!-- 详情弹窗,detail 本身就是 el-dialog,不再套一层 -->
    <detail
      :visible="detailDialogVisible"
      :log-id="selectedLogId"
      @update:visible="detailDialogVisible = $event"
    />
  </div>
</template>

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
  jobId: null,
  jobName: '',
  jobGroup: '',
})
const detailDialogVisible = ref(false)
const selectedLogId = ref(null)

// 后端只认 DEFAULT 和 SYSTEM 两组,其它值直接原样展示
const jobGroupText = (jobGroup) => {
  const group = (jobGroup || '').toLowerCase()
  if (group === 'default') return '默认'
  if (group === 'system') return '系统'
  return jobGroup || '/'
}

const fetchLogs = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/schedule/log', {
      params: {
        page: currentPage.value - 1,
        size: pageSize.value,
        jobId: queryForm.value.jobId || null,
        jobName: queryForm.value.jobName || null,
        jobGroup: queryForm.value.jobGroup || null,
      },
    })
    logs.value = response.content
    total.value = response.page.totalElements
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  currentPage.value = 1
  fetchLogs()
}

const resetQuery = () => {
  queryForm.value = { jobId: null, jobName: '', jobGroup: '' }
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

const showDetailDialog = (row) => {
  selectedLogId.value = row.id
  detailDialogVisible.value = true
}

// 抽屉打开时组件才挂载,直接拉一次即可
onMounted(fetchLogs)
</script>

<style scoped>
/* 卡片内边距走全局样式 */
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

.cell-code {
  font-family: Consolas, Monaco, monospace;
  font-size: 13px;
  color: var(--text-2);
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
