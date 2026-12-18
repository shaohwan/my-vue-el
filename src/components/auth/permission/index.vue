<template>
  <div class="permission-page">
    <div class="table">
      <div class="control">
        <el-button type="primary" @click="handleAdd" v-auth="'permission:add'">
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
        <span class="control-tip">共 {{ counts.menu }} 个菜单 · {{ counts.button }} 个按钮</span>
      </div>
      <el-table
        ref="tableRef"
        :data="permissionTree"
        v-loading="loading"
        row-key="id"
        :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
        :indent="18"
        empty-text="暂无菜单数据"
        class="custom-table"
        border
      >
        <el-table-column label="名称" min-width="180">
          <template #default="{ row }">
            <span class="name-text" :class="row.type === 0 ? 'is-menu' : 'is-button'">
              {{ row.name }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="图标" align="center" width="80">
          <template #default="{ row }">
            <span v-if="row.icon" class="icon-chip">
              <el-icon :size="16">
                <component :is="row.icon" />
              </el-icon>
            </span>
            <span v-else class="cell-none">/</span>
          </template>
        </el-table-column>
        <el-table-column label="类型" align="center" width="100">
          <template #default="{ row }">
            <el-tag :type="row.type === 0 ? 'success' : 'info'" size="small" effect="light" round>
              {{ row.type === 0 ? '菜单' : '按钮' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="排序" align="center" width="80">
          <template #default="{ row }">
            <span class="cell-num">{{ row.orderNum ?? '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="标识" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.code" class="cell-code">{{ row.code }}</span>
            <span v-else class="cell-none">/</span>
          </template>
        </el-table-column>
        <el-table-column label="路径" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.url" class="cell-code">{{ row.url }}</span>
            <span v-else class="cell-none">/</span>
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
/* 工具栏和表格同卡片,靠 flex 换行,间距交给 gap,否则窄屏第二行会多缩进 */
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

.icon {
  margin-left: 4px;
}

/* 菜单名比按钮名重一档,扫列表时能直接分出层级 */
.name-text {
  font-size: 14px;
}

.name-text.is-menu {
  font-weight: 600;
  color: var(--text-1);
}

.name-text.is-button {
  color: var(--text-2);
}

.icon-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  color: var(--brand);
  background: var(--bg-soft);
}

.cell-code {
  font-family: Consolas, Monaco, monospace;
  font-size: 13px;
  color: var(--text-2);
}

.cell-num {
  color: var(--text-2);
}

.cell-none {
  color: var(--text-3);
}

.custom-table {
  width: 100%;
}
</style>

<script setup>
import { computed, onMounted, ref } from 'vue'
import service from '@/utils/request'
import { ElMessageBox } from 'element-plus'
import { ArrowDown, ArrowUp, Plus } from '@element-plus/icons-vue'
import AddOrUpdate from './add-or-update.vue'

const permissionTree = ref([])
const menuTree = ref([])
const loading = ref(false)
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

const counts = computed(() => {
  const result = { menu: 0, button: 0 }
  const walk = (nodes) =>
    nodes.forEach((node) => {
      if (node.type === 0) result.menu += 1
      else result.button += 1
      if (node.children?.length) walk(node.children)
    })
  walk(permissionTree.value)
  return result
})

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
  loading.value = true
  try {
    const response = await service.get('/api/menu/tree')
    permissionTree.value = response
    menuTree.value = filterMenuTree(response)
  } finally {
    loading.value = false
  }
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
