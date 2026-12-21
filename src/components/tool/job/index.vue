<template>
  <div>
    <div class="search">
      <el-form :inline="true" :model="queryForm" @submit.prevent="handleSearch">
        <el-form-item>
          <el-input
            v-model="queryForm.jobName"
            placeholder="请输入任务名称"
            clearable
            @clear="handleSearch"
            class="search-input"
          />
        </el-form-item>
        <el-form-item>
          <el-select
            v-model="queryForm.jobGroup"
            placeholder="请选择任务组名"
            clearable
            @clear="handleSearch"
            class="search-select"
          >
            <el-option label="默认" value="DEFAULT" />
            <el-option label="系统" value="SYSTEM" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-select
            v-model="queryForm.status"
            placeholder="请选择任务状态"
            clearable
            @clear="handleSearch"
            class="search-select"
          >
            <el-option label="正常" :value="1" />
            <el-option label="暂停" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" v-auth="'job:search'">
            <el-icon class="icon"><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetForm" v-auth="'job:reset'">
            <el-icon class="icon"><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>
    <div class="table">
      <div class="control">
        <el-button type="success" @click="showAddDialog" v-auth="'job:add'">
          <el-icon class="icon"><Plus /></el-icon>
          新增
        </el-button>
        <el-button @click="showLogDrawer" v-auth="'job:log:search'">
          <el-icon class="icon"><Document /></el-icon>
          任务日志
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="selectedRows.length === 0"
          @click="batchDeleteJobs"
          v-auth="'job:delete'"
        >
          <el-icon class="icon"><Delete /></el-icon>
          批量删除
        </el-button>
        <span class="control-tip">共 {{ total }} 个任务</span>
      </div>
      <el-table
        :data="jobs"
        v-loading="loading"
        style="width: 100%"
        border
        empty-text="暂无定时任务"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column label="序号" width="80" align="center">
          <template #default="{ $index }">
            {{ (currentPage - 1) * pageSize + $index + 1 }}
          </template>
        </el-table-column>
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
        <el-table-column
          prop="cronExpression"
          label="Cron表达式"
          align="center"
          min-width="140"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            <span class="cell-code">{{ row.cronExpression }}</span>
          </template>
        </el-table-column>
        <el-table-column label="任务状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small" effect="light" round>
              {{ row.status === 1 ? '正常' : '暂停' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="200" fixed="right" class-name="op-col">
          <template #default="{ row }">
            <el-button size="small" type="primary" @click="showEditDialog(row)" v-auth="'job:edit'"
              >修改</el-button
            >
            <el-button
              size="small"
              :type="row.status === 0 ? 'warning' : 'success'"
              @click="toggleStatus(row)"
              v-auth="'job:change-status'"
            >
              {{ row.status === 1 ? '暂停' : '恢复' }}
            </el-button>
            <el-button size="small" type="primary" @click="runJob(row)" v-auth="'job:run'"
              >执行</el-button
            >
            <el-button size="small" type="danger" @click="deleteJob(row)" v-auth="'job:delete'"
              >删除</el-button
            >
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

    <!-- Add/Edit Dialog -->
    <add-or-update
      :title="dialogTitle"
      :form="formData"
      :visible="dialogVisible"
      @update:visible="dialogVisible = $event"
      @save="submitForm"
    />

    <!-- Job Log Drawer -->
    <el-drawer
      v-model="logDrawerVisible"
      title="任务日志"
      direction="rtl"
      :size="1100"
      header-class="drawer-header"
    >
      <el-divider />
      <!-- 列表本身就在抽屉里,关掉即销毁,下次打开重拉 -->
      <job-log v-if="logDrawerVisible" />
    </el-drawer>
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

/* 间距交给 flex gap,不然换行后第二个按钮多缩 8px */
.control :deep(.el-button + .el-button) {
  margin-left: 0;
}

.control-tip {
  margin-left: auto;
  font-size: 13px;
  color: var(--text-3);
}

:deep(.el-drawer__header) {
  margin-bottom: 0px;
  margin-top: 0px;
}

:deep(.el-divider) {
  margin-bottom: 22px;
  margin-top: 0px;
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

<script setup>
import { ref, onMounted } from 'vue'
import service from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import AddOrUpdate from './add-or-update.vue'
import JobLog from './log/index.vue'

const jobs = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const queryForm = ref({
  jobName: '',
  jobGroup: '',
  status: null,
})
const dialogVisible = ref(false)
const dialogTitle = ref('新增任务')
const formData = ref({
  id: null,
  jobName: '',
  jobGroup: '',
  beanName: '',
  method: '',
  params: '',
  cronExpression: '',
  remark: '',
})
const selectedRows = ref([])
const logDrawerVisible = ref(false)

// 后端只认 DEFAULT 和 SYSTEM 两组,其它值直接原样展示
const jobGroupText = (jobGroup) => {
  const group = (jobGroup || '').toLowerCase()
  if (group === 'default') return '默认'
  if (group === 'system') return '系统'
  return jobGroup || '/'
}

const fetchJobs = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/schedule', {
      params: {
        page: currentPage.value - 1,
        size: pageSize.value,
        jobName: queryForm.value.jobName || null,
        jobGroup: queryForm.value.jobGroup || null,
        status: queryForm.value.status !== null ? queryForm.value.status : null,
      },
    })
    jobs.value = response.content
    total.value = response.page.totalElements
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  selectedRows.value = []
  fetchJobs()
}

const resetForm = () => {
  queryForm.value = { jobName: '', jobGroup: '', status: null }
  currentPage.value = 1
  selectedRows.value = []
  fetchJobs()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  selectedRows.value = []
  fetchJobs()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  selectedRows.value = []
  fetchJobs()
}

const handleSelectionChange = (val) => {
  selectedRows.value = val
}

const showAddDialog = () => {
  dialogTitle.value = '新增任务'
  formData.value = {
    id: null,
    jobName: '',
    jobGroup: '',
    beanName: '',
    method: '',
    params: '',
    cronExpression: '',
    remark: '',
  }
  dialogVisible.value = true
}

const showEditDialog = (row) => {
  dialogTitle.value = '修改任务'
  formData.value = { ...row }
  dialogVisible.value = true
}

const submitForm = async (formData) => {
  const url = formData.id ? '/api/schedule' : '/api/schedule'
  const method = formData.id ? 'put' : 'post'
  await service[method](url, formData)
  ElMessage.success(`${dialogTitle.value}成功`)
  dialogVisible.value = false
  fetchJobs()
}

const toggleStatus = async (row) => {
  const newStatus = row.status === 0 ? 1 : 0
  await service.put('/api/schedule/change-status', { id: row.id, status: newStatus })
  ElMessage.success(`任务${newStatus === 1 ? '恢复' : '暂停'}成功`)
  fetchJobs()
}

const runJob = async (row) => {
  await service.put('/api/schedule/run', row)
  ElMessage.success('任务执行成功')
}

const deleteJob = async (row) => {
  await ElMessageBox.confirm('确定删除该任务?', '警告', { type: 'warning' })
  await service.delete('/api/schedule', { data: [row.id] })
  ElMessage.success('删除成功')
  fetchJobs()
}

const batchDeleteJobs = async () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请选择要删除的任务')
    return
  }
  const jobNames = selectedRows.value.map((row) => row.jobName).join(', ')
  await ElMessageBox.confirm(`确定删除以下任务吗？${jobNames}`, '警告', { type: 'warning' })
  await service.delete('/api/schedule', { data: selectedRows.value.map((row) => row.id) })
  ElMessage.success('删除成功')
  selectedRows.value = []
  currentPage.value = 1
  fetchJobs()
}

const showLogDrawer = () => {
  logDrawerVisible.value = true
}

onMounted(fetchJobs)
</script>
