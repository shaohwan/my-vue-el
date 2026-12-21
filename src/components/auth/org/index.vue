<template>
  <div>
    <div class="table">
      <div class="control">
        <el-button type="primary" @click="handleAdd()" v-auth="'org:add'">
          <el-icon class="icon"><Plus /></el-icon>
          新增
        </el-button>
        <el-button @click="toggleExpand">
          {{ isAllExpanded ? '全部收起' : '全部展开' }}
          <el-icon class="icon">
            <ArrowUp v-if="isAllExpanded" />
            <ArrowDown v-else />
          </el-icon>
        </el-button>
        <span class="control-tip">共 {{ orgCount }} 个机构</span>
      </div>
      <el-table
        ref="tableRef"
        :data="orgTree"
        v-loading="loading"
        row-key="id"
        :tree-props="{ children: 'children' }"
        :indent="18"
        empty-text="暂无机构数据"
        class="custom-table"
        border
      >
        <el-table-column label="名称" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="name-text">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column label="上级机构" align="center" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.parentName || '/' }}
          </template>
        </el-table-column>
        <el-table-column label="负责人" align="center" width="120" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.leaderName || '/' }}
          </template>
        </el-table-column>
        <el-table-column label="排序" align="center" width="80">
          <template #default="{ row }">
            {{ row.orderNum ?? 0 }}
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="150" fixed="right" class-name="op-col">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleAdd(row)" v-auth="'org:add'">
              新增
            </el-button>
            <el-button type="primary" size="small" @click="handleEdit(row)" v-auth="'org:edit'">
              修改
            </el-button>
            <el-button type="danger" size="small" @click="handleDelete(row)" v-auth="'org:delete'">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
    <add-or-update
      :title="dialogTitle"
      :form="orgForm"
      :org-tree="orgTree"
      :visible="dialogVisible"
      @update:visible="dialogVisible = $event"
      @save="handleSave"
    />
  </div>
</template>

<style scoped>
/* 工具栏收到表格卡片里,卡片内边距走全局样式 */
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

.custom-table {
  width: 100%;
}

/* 树形表格的名称列靠缩进分层,居中对齐会把层级打散 */
.name-text {
  font-weight: 500;
  color: var(--text-1);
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
import { ref, computed, onMounted } from 'vue'
import service from '@/utils/request'
import { ElMessageBox } from 'element-plus'
import { ArrowUp, ArrowDown } from '@element-plus/icons-vue'
import AddOrUpdate from './add-or-update.vue'

const orgTree = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('')
const orgForm = ref(emptyForm())
const tableRef = ref(null)
const isAllExpanded = ref(false)

// 树里统计机构总数,比只报顶级节点直观
const orgCount = computed(() => {
  let count = 0
  const walk = (nodes) =>
    nodes.forEach((node) => {
      count += 1
      if (node.children?.length) walk(node.children)
    })
  walk(orgTree.value)
  return count
})

function emptyForm() {
  return {
    id: null,
    name: '',
    parentId: null,
    leaderId: null,
    leaderName: '',
    orderNum: 0,
  }
}

// 行内新增时把当前节点预填为上级
const handleAdd = (row) => {
  dialogTitle.value = '新增机构'
  orgForm.value = { ...emptyForm(), parentId: row ? row.id : null }
  dialogVisible.value = true
}

const handleEdit = async (row) => {
  const org = await service.get(`/api/org/${row.id}`)
  dialogTitle.value = '修改机构'
  orgForm.value = {
    id: org.id,
    name: org.name,
    parentId: org.parentId || null,
    leaderId: org.leaderId || null,
    leaderName: org.leaderName || '',
    orderNum: org.orderNum ?? 0,
  }
  dialogVisible.value = true
}

const handleSave = async (formData) => {
  const data = {
    id: formData.id,
    name: formData.name,
    parentId: formData.parentId || null,
    leaderId: formData.leaderId || null,
    orderNum: formData.orderNum,
  }
  if (data.id) {
    await service.put('/api/org', data)
  } else {
    delete data.id
    await service.post('/api/org', data)
  }
  dialogVisible.value = false
  fetchOrgTree()
}

const handleDelete = (row) =>
  ElMessageBox.confirm(`确定要删除机构 "${row.name}" 吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => deleteOrg(row.id))

const deleteOrg = async (id) => {
  await service.delete(`/api/org/${id}`)
  await fetchOrgTree()
}

const fetchOrgTree = async () => {
  loading.value = true
  try {
    const response = await service.get('/api/org/tree')
    orgTree.value = response
  } finally {
    loading.value = false
  }
}

const toggleExpand = () => {
  isAllExpanded.value = !isAllExpanded.value
  const toggleAllRows = (rows, expand) => {
    rows.forEach((row) => {
      tableRef.value.toggleRowExpansion(row, expand)
      if (row.children && row.children.length > 0) {
        toggleAllRows(row.children, expand)
      }
    })
  }
  toggleAllRows(orgTree.value, isAllExpanded.value)
}

onMounted(() => {
  fetchOrgTree()
})
</script>
