<template>
  <div>
    <div class="search">
      <el-form :inline="true" :model="queryForm" @submit.prevent="handleSearch">
        <el-form-item>
          <el-input
            v-model="queryForm.title"
            placeholder="标题"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item>
          <el-select v-model="queryForm.status" placeholder="状态" clearable style="width: 140px">
            <el-option
              v-for="item in STATUSES"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon class="icon"><Search /></el-icon>
            查询
          </el-button>
          <el-button @click="resetForm">
            <el-icon class="icon"><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="table">
      <!-- 流程和超时提醒还没做,先占位 -->
      <el-tabs v-model="active" class="msg-tabs">
        <el-tab-pane label="全部" name="all" />
        <el-tab-pane label="公告" name="notice" />
        <el-tab-pane label="流程" name="flow" disabled />
        <el-tab-pane label="超时提醒" name="timeout" disabled />
      </el-tabs>

      <div class="control">
        <el-button type="danger" plain :disabled="selectedRows.length === 0" @click="handleDelete">
          <el-icon class="icon"><Delete /></el-icon>
          删除
        </el-button>
        <!-- 和左边的删除按钮保持同一形态,不然看着像没渲染 -->
        <el-button type="primary" plain :disabled="noticeStore.unread === 0" @click="readAll">
          <el-icon class="icon"><Check /></el-icon>
          全部已读
        </el-button>
        <span class="control-tip">共 {{ total }} 条消息</span>
      </div>

      <el-table
        :data="list"
        v-loading="loading"
        style="width: 100%"
        row-key="id"
        border
        empty-text="暂无消息"
        @selection-change="handleSelectionChange"
        @row-dblclick="showDetail"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="title" label="标题" min-width="260" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="msg-title" :class="{ 'is-unread': !row.read }" @click="showDetail(row)">
              {{ row.title }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="类型" align="center" width="120">
          <template #default>
            <el-tag type="primary" size="small" effect="light" round>公告</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="120">
          <template #default="{ row }">
            <el-tag :type="row.read ? 'success' : 'danger'" size="small" effect="light" round>
              {{ row.read ? '已读' : '未读' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="publisher"
          label="发送人"
          align="center"
          width="140"
          show-overflow-tooltip
        >
          <template #default="{ row }">{{ row.publisher || '/' }}</template>
        </el-table-column>
        <el-table-column prop="publishTime" label="发送时间" align="center" width="180">
          <template #default="{ row }">{{ row.publishTime || row.createTime }}</template>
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

    <notice-detail
      :visible="detailVisible"
      :notice="current"
      @update:visible="detailVisible = $event"
    />
  </div>
</template>

<style scoped>
.msg-tabs {
  margin-bottom: 4px;
}

/* 工具栏和表格之间留点间距 */
.control {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.control :deep(.el-button + .el-button) {
  margin-left: 0;
}

.control-tip {
  margin-left: auto;
  font-size: 13px;
  color: var(--text-3);
}

/* 标题点开就是详情,未读加粗 */
.msg-title {
  cursor: pointer;
}

.msg-title.is-unread {
  font-weight: 600;
}

.msg-title:hover {
  color: var(--brand);
}
</style>

<script setup>
import { onMounted, ref } from 'vue'
import service from '@/utils/request'
import { useNoticeStore } from '@/stores/notice'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Delete, Check } from '@element-plus/icons-vue'
import NoticeDetail from '@/components/system/notice/detail.vue'

const STATUSES = [
  { value: false, label: '未读' },
  { value: true, label: '已读' },
]

const noticeStore = useNoticeStore()
const list = ref([])
const active = ref('all')
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const queryForm = ref({ title: '', status: null })
const selectedRows = ref([])
const detailVisible = ref(false)
const current = ref(null)

const fetchList = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/notice/my', {
      params: {
        page: currentPage.value - 1, // 后端从 0 开始
        size: pageSize.value,
        title: queryForm.value.title || null,
        // 状态列只有已读未读,直接当后端的 read 过滤条件
        read: queryForm.value.status ?? null,
      },
    })
    list.value = response.content
    total.value = response.page.totalElements
  } finally {
    loading.value = false
  }
}

const fetchUnread = () => noticeStore.refresh()

const showDetail = async (row) => {
  // 详情接口会顺带把这条标成已读,拿到的是带附件的完整数据
  current.value = await service.get(`/api/notice/my/${row.id}`)
  detailVisible.value = true
  row.read = true
  await fetchUnread()
}

const handleDelete = () => {
  if (!selectedRows.value.length) {
    ElMessage.warning('请先选择要删除的消息')
    return
  }
  ElMessageBox.confirm('确定删除选中的消息吗？删除后不再出现在你的消息列表', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    await service.delete('/api/notice/my', { data: selectedRows.value.map((row) => row.id) })
    selectedRows.value = []
    currentPage.value = 1
    ElMessage.success('删除成功')
    await Promise.all([fetchList(), fetchUnread()])
  })
}

const readAll = async () => {
  await service.put('/api/notice/my/read-all')
  await Promise.all([fetchList(), fetchUnread()])
  ElMessage.success('已全部标记为已读')
}

const handleSelectionChange = (val) => {
  selectedRows.value = val
}

const handleSearch = () => {
  currentPage.value = 1
  fetchList()
}

const resetForm = () => {
  queryForm.value = { title: '', status: null }
  handleSearch()
}

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  fetchList()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  fetchList()
}

onMounted(async () => {
  await Promise.all([fetchList(), fetchUnread()])
})
</script>
