<template>
  <div>
    <div class="control">
      <el-button type="primary" @click="handleAdd()" v-auth="'org:add'">新增</el-button>
      <el-button type="primary" @click="toggleExpand">
        {{ isAllExpanded ? '全部收起' : '全部展开' }}
        <el-icon class="icon">
          <ArrowUp v-if="isAllExpanded" />
          <ArrowDown v-else />
        </el-icon>
      </el-button>
    </div>
    <div class="table">
      <el-table
        ref="tableRef"
        :data="orgTree"
        row-key="id"
        :tree-props="{ children: 'children' }"
        class="custom-table"
        border
      >
        <el-table-column prop="name" label="名称" show-overflow-tooltip />
        <el-table-column label="上级" align="center" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.parentName || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="排序" align="center">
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
.control {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 8px;
}

/* 间距改由 flex gap 统一控制,否则换行后第二个按钮会多缩进 8px */
.control :deep(.el-button + .el-button) {
  margin-left: 0;
}

.table {
  padding: 8px;
  width: 100%;
  overflow: auto;
}

.custom-table {
  width: 100%;
}

:deep(.el-button + .el-button) {
  margin-left: 8px;
  /* 按钮间距 */
}

.icon {
  margin-left: 4px;
  /* 图标与文本间距 */
}
</style>

<script setup>
import { ref, onMounted } from 'vue'
import service from '@/utils/request'
import { ElMessageBox } from 'element-plus'
import { ArrowUp, ArrowDown } from '@element-plus/icons-vue'
import AddOrUpdate from './add-or-update.vue'

const orgTree = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('')
const orgForm = ref(emptyForm())
const tableRef = ref(null)
const isAllExpanded = ref(false)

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
  const response = await service.get('/api/org/tree')
  orgTree.value = response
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
