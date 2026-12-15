<template>
  <div>
    <div class="control">
      <el-button type="success" @click="handleAdd" v-auth="'permission:add'">新增</el-button>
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
        :data="permissionTree"
        row-key="id"
        :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
        class="custom-table"
        border
      >
        <el-table-column label="名称">
          <template #default="{ row }">
            <span :style="{ 'padding-left': `${row.level * 20}px` }">
              {{ row.name }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="图标" align="center" width="70">
          <template #default="{ row }">
            <el-icon v-if="row.icon" :size="18">
              <component :is="row.icon" />
            </el-icon>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="类型" align="center">
          <template #default="{ row }">
            <el-tag :type="row.type === 0 ? 'success' : 'primary'" size="small">
              {{ row.type === 0 ? '菜单' : '按钮' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="排序" align="center">
          <template #default="{ row }">
            {{ row.orderNum ?? '-' }}
          </template>
        </el-table-column>
        <el-table-column label="标识" align="center">
          <template #default="{ row }">
            {{ row.code || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="路径" align="center">
          <template #default="{ row }">
            {{ row.url || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="110" fixed="right" class-name="op-col">
          <template #default="{ row }">
            <el-tooltip :disabled="!isBuiltinHome(row)" content="内置首页,不可修改" placement="top">
              <span>
                <el-button
                  type="primary"
                  size="small"
                  :disabled="isBuiltinHome(row)"
                  @click="handleEdit(row)"
                  v-auth="'permission:edit'"
                >
                  编辑
                </el-button>
                <el-button
                  type="danger"
                  size="small"
                  :disabled="isBuiltinHome(row)"
                  @click="handleDelete(row)"
                  v-auth="'permission:delete'"
                >
                  删除
                </el-button>
              </span>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
    </div>
    <add-or-update
      :title="dialogTitle"
      :form="permissionForm"
      :menu-tree="menuTree"
      :visible="dialogVisible"
      @update:visible="dialogVisible = $event"
      @save="handleSave"
    />
  </div>
</template>

<style scoped>
.control {
  padding: 8px;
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

const permissionTree = ref([])
const menuTree = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('')
const permissionForm = ref({
  id: null,
  name: '',
  code: '',
  type: 0, // 默认值为 0（MENU）
  url: '',
  icon: '',
  parentId: null,
  orderNum: 0,
})
const tableRef = ref(null)
const isAllExpanded = ref(false)

// 内置首页固定不可编辑/删除,与后端保护保持一致
const isBuiltinHome = (row) => row.url === 'overview/index'

const showDialog = async (title, permission = null) => {
  dialogTitle.value = title
  permissionForm.value = permission
    ? {
        id: permission.id,
        name: permission.name,
        code: permission.code || '',
        type: permission.type,
        url: permission.url || '',
        icon: permission.icon || '',
        parentId: permission.parentId || (permission.parent ? permission.parent.id : null),
        orderNum: permission.orderNum,
      }
    : {
        id: null,
        name: '',
        code: '',
        type: 0,
        url: '',
        icon: '',
        parentId: null,
        orderNum: 0,
      }
  dialogVisible.value = true
}

const handleAdd = () => showDialog('新增权限')

const handleEdit = async (data) => {
  const permission = await service.get(`/api/menu/${data.id}`)
  showDialog('编辑权限', permission)
}

const handleSave = async (formData) => {
  const data = { ...formData }
  if (data.type === 0) {
    delete data.code
  }
  if (data.id) {
    await service.put('/api/menu', data)
  } else {
    await service.post('/api/menu', data)
  }
  dialogVisible.value = false
  fetchPermissionTree()
}

const handleDelete = (data) =>
  ElMessageBox.confirm(
    `确定删除权限 "${data.name}" 吗？${data.children && data.children.length > 0 ? '此操作将同时删除其子权限' : ''}`,
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    },
  ).then(() => deletePermission(data.id))

const deletePermission = async (id) => {
  await service.delete(`/api/menu/${id}`)
  fetchPermissionTree()
}

const fetchPermissionTree = async () => {
  const response = await service.get('/api/menu/tree')
  permissionTree.value = response
  menuTree.value = filterMenuTree(response)
}

const filterMenuTree = (tree) => {
  return tree
    .filter((node) => node.type === 0)
    .map((node) => ({
      ...node,
      children: node.children ? filterMenuTree(node.children) : [],
    }))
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
  toggleAllRows(permissionTree.value, isAllExpanded.value)
}

onMounted(() => {
  fetchPermissionTree()
})
</script>
