<template>
  <div>
    <div class="search">
      <el-form :inline="true" :model="queryForm" @submit.prevent="handleSearch">
        <el-form-item>
          <el-input
            v-model="queryForm.toAddresses"
            placeholder="请输入收件人"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
            class="search-input"
          />
        </el-form-item>
        <el-form-item>
          <el-input
            v-model="queryForm.subject"
            placeholder="请输入邮件主题"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
            class="search-input"
          />
        </el-form-item>
        <el-form-item>
          <el-input
            v-model="queryForm.username"
            placeholder="请输入发送人"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
            class="search-input"
          />
        </el-form-item>
        <el-form-item>
          <el-select
            v-model="queryForm.status"
            placeholder="请选择发送状态"
            clearable
            @clear="handleSearch"
            class="search-select"
          >
            <el-option label="成功" :value="1" />
            <el-option label="失败" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch" v-auth="'mail:search'">
            <el-icon class="icon"><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetForm" v-auth="'mail:reset'">
            <el-icon class="icon"><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>
    <div class="table">
      <div class="control">
        <el-button type="primary" @click="showSend" v-auth="'mail:send'">
          <el-icon class="icon"><Promotion /></el-icon>
          发送邮件
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="selectedRows.length === 0"
          @click="handleBatchDelete"
          v-auth="'mail:delete'"
        >
          <el-icon class="icon"><Delete /></el-icon>
          批量删除
        </el-button>
        <span class="control-tip">共 {{ total }} 条发送记录</span>
      </div>
      <el-table
        :data="mails"
        v-loading="loading"
        style="width: 100%"
        row-key="id"
        border
        empty-text="暂无发送记录"
        @selection-change="handleSelectionChange"
        @row-dblclick="showDetail"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column label="序号" width="80" align="center">
          <template #default="{ $index }">
            {{ (currentPage - 1) * pageSize + $index + 1 }}
          </template>
        </el-table-column>
        <el-table-column
          prop="toAddresses"
          label="收件人"
          align="center"
          min-width="200"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.toAddresses || '/' }}</template>
        </el-table-column>
        <el-table-column
          prop="subject"
          label="主题"
          align="center"
          min-width="200"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            <span class="mail-subject" @click="showDetail(row)">{{ row.subject || '/' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="格式" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.html ? 'warning' : 'info'" size="small" effect="light" round>
              {{ row.html ? 'HTML' : '纯文本' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="发送状态" width="100" align="center">
          <template #default="{ row }">
            <!-- 失败原因很长,放 tooltip 里,不用点详情也能扫一眼 -->
            <el-tooltip
              v-if="row.status !== 1 && row.errorMessage"
              :content="row.errorMessage"
              placement="top"
              effect="dark"
            >
              <el-tag type="danger" size="small" effect="light" round>失败</el-tag>
            </el-tooltip>
            <el-tag
              v-else
              :type="row.status === 1 ? 'success' : 'danger'"
              size="small"
              effect="light"
              round
            >
              {{ row.status === 1 ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="duration" label="发送耗时" width="100" align="center">
          <template #default="{ row }">{{ row.duration }}ms</template>
        </el-table-column>
        <el-table-column
          prop="username"
          label="发送人"
          align="center"
          min-width="120"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.username || '/' }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="发送时间" width="180" align="center" />
        <el-table-column label="操作" align="center" width="140" fixed="right" class-name="op-col">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="showDetail(row)" v-auth="'mail:view'">
              详情
            </el-button>
            <el-button
              type="danger"
              size="small"
              @click="confirmDelete(row)"
              v-auth="'mail:delete'"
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

    <send :visible="sendVisible" @update:visible="sendVisible = $event" @sent="handleSearch" />
    <detail
      :visible="detailVisible"
      :mail-id="selectedMailId"
      @update:visible="detailVisible = $event"
    />
  </div>
</template>

<style scoped>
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
  width: 160px;
}

:deep(.el-pagination .el-input) {
  width: 80px;
}

/* 主题点开就是详情,给个可点的提示 */
.mail-subject {
  cursor: pointer;
}

.mail-subject:hover {
  color: var(--brand);
}
</style>

<script setup>
import { ref, onMounted } from 'vue'
import service from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Promotion, Delete } from '@element-plus/icons-vue'
import Send from './send.vue'
import Detail from './detail.vue'

const mails = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const selectedRows = ref([])
const sendVisible = ref(false)
const detailVisible = ref(false)
const selectedMailId = ref(0)
const queryForm = ref({
  toAddresses: '',
  subject: '',
  username: '',
  status: null,
})

const fetchMails = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/mail/logs', {
      params: {
        page: currentPage.value - 1, // 后端分页从0开始
        size: pageSize.value,
        toAddresses: queryForm.value.toAddresses || null,
        subject: queryForm.value.subject || null,
        username: queryForm.value.username || null,
        status: queryForm.value.status ?? null,
      },
    })
    mails.value = response.content
    total.value = response.page.totalElements
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  fetchMails()
}

const resetForm = () => {
  queryForm.value = { toAddresses: '', subject: '', username: '', status: null }
  currentPage.value = 1
  fetchMails()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  fetchMails()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  fetchMails()
}

const handleSelectionChange = (val) => {
  selectedRows.value = val
}

const showSend = () => {
  sendVisible.value = true
}

const showDetail = (row) => {
  selectedMailId.value = row.id
  detailVisible.value = true
}

const deleteMails = async (ids) => {
  await service.delete('/api/mail/logs', { data: ids })
  selectedRows.value = []
  ElMessage.success('删除成功')
  await fetchMails()
}

const confirmDelete = (row) =>
  ElMessageBox.confirm(`确定删除「${row.subject}」这条发送记录吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => deleteMails([row.id]))

const handleBatchDelete = () => {
  if (!selectedRows.value.length) {
    ElMessage.warning('请先选择要删除的记录')
    return
  }
  const names = selectedRows.value.map((row) => row.subject).join(', ')
  ElMessageBox.confirm(`确定删除以下邮件的发送记录吗？${names}`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => deleteMails(selectedRows.value.map((row) => row.id)))
}

onMounted(fetchMails)
</script>
