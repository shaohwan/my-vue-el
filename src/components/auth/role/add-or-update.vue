<template>
  <el-dialog :title="title" v-model="visible" width="720px" draggable @close="handleClose">
    <el-form :model="formData" label-width="100px" :rules="rules" ref="formRef">
      <el-form-item label="角色名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入角色名称" />
      </el-form-item>
      <el-form-item label="描述">
        <el-input
          v-model="formData.description"
          type="textarea"
          placeholder="请输入描述"
          :rows="3"
        />
      </el-form-item>
      <el-form-item label="权限选择">
        <div class="tree-panel">
          <div class="tree-toolbar">
            <el-button link type="primary" @click="toggleExpand">
              {{ isExpanded ? '全部收起' : '全部展开' }}
            </el-button>
            <span class="tree-count">已选 {{ checkedCount }} 项</span>
          </div>
          <el-tree
            ref="tree"
            :data="permissionTree"
            :props="treeProps"
            show-checkbox
            node-key="id"
            :default-checked-keys="formData.permissionIds"
            :default-expanded-keys="expandedKeys"
            class="custom-tree"
            @check="updateCheckedCount"
          >
            <template #default="{ data }">
              <div class="custom-tree-node">
                <span class="node-label">{{ data.name }}</span>
                <span v-if="data.type === 1" class="node-tag">按钮</span>
              </div>
            </template>
          </el-tree>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="save">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, watch, computed, nextTick, onMounted } from 'vue'

const props = defineProps({
  title: { type: String, required: true },
  form: { type: Object, required: true },
  permissionTree: { type: Array, required: true },
  treeProps: { type: Object, required: true },
  visible: { type: Boolean, default: false },
})

const emit = defineEmits(['update:visible', 'save'])

const formData = ref({ ...props.form })
const formRef = ref(null)
const tree = ref(null)
const isExpanded = ref(false)
const checkedCount = ref(0)

// 默认只展开一级菜单,权限项多时不至于把弹窗拉成长页
const expandedKeys = computed(() =>
  props.permissionTree.filter((node) => node.children?.length).map((node) => node.id),
)

// el-tree 没有整体展开/收起的方法,只能逐个节点改 expanded
const toggleExpand = () => {
  isExpanded.value = !isExpanded.value
  const walk = (nodes) =>
    nodes.forEach((node) => {
      const item = tree.value?.getNode(node.id)
      if (!item) return
      item.expanded = isExpanded.value
      if (node.children?.length) walk(node.children)
    })
  walk(props.permissionTree)
}

const updateCheckedCount = () => {
  checkedCount.value = tree.value?.getCheckedKeys().length || 0
}

const rules = { name: [{ required: true, message: '请输入角色名称', trigger: 'blur' }] }

// 内置首页固定必选,树里已被禁用,只能由系统默认勾上
const HOME_MENU_URL = 'overview/index'

// 同步 visible 双向绑定
const visible = ref(props.visible)
watch(
  () => props.visible,
  async (val) => {
    visible.value = val
    if (val) {
      await nextTick()
      // 确保在树组件完全渲染后设置选中状态
      applyCheckedKeys()
    }
  },
  { immediate: true },
)

watch(visible, (val) => {
  emit('update:visible', val)
})

// 同步 form 数据
watch(
  () => props.form,
  (val) => {
    formData.value = { ...val }
  },
  { deep: true, immediate: true },
)

// 获取所有叶子节点ID
const getLeafNodeIds = (treeData, checkedIds) => {
  const leafIds = []

  const traverse = (nodes) => {
    nodes.forEach((node) => {
      // 如果当前节点在已选ID中且是叶子节点，或者它的子节点都不在已选ID中
      if (checkedIds.includes(node.id) && (!node.children || node.children.length === 0)) {
        leafIds.push(node.id)
      } else if (node.children) {
        // 检查子节点是否有被选中的
        const hasCheckedChild = node.children.some((child) => checkedIds.includes(child.id))
        if (hasCheckedChild) {
          traverse(node.children)
        } else if (checkedIds.includes(node.id)) {
          // 当前节点被选中但没有子节点被选中（可能是父节点被直接选中）
          leafIds.push(node.id)
        }
      } else if (checkedIds.includes(node.id)) {
        // 当前节点被选中但没有子节点
        leafIds.push(node.id)
      }
    })
  }

  traverse(treeData)
  return leafIds
}

// 同步树的选中状态,顺便补齐首页
const applyCheckedKeys = () => {
  if (!tree.value) return
  // 先重置选中状态
  tree.value.setCheckedKeys([])
  // 然后设置正确的选中状态
  const leafIds = getLeafNodeIds(props.permissionTree, formData.value.permissionIds)
  const homeId = findHomeId(props.permissionTree)
  if (homeId != null && !leafIds.includes(homeId)) {
    leafIds.push(homeId)
  }
  tree.value.setCheckedKeys(leafIds)
  checkedCount.value = leafIds.length
}

const findHomeId = (nodes) => {
  for (const node of nodes || []) {
    if (node.url === HOME_MENU_URL) return node.id
    const childId = findHomeId(node.children)
    if (childId != null) return childId
  }
  return null
}

// 关闭时清掉校验状态,避免下次打开还留着红色提示
const handleClose = () => {
  formRef.value?.clearValidate()
}

// 保存表单
const save = async () => {
  await formRef.value.validate()
  const checkedNodes = tree.value.getCheckedNodes(false, true)
  const permissionIds = checkedNodes.map((node) => node.id)
  // 禁用的节点不参与级联,这里再兜一次底
  const homeId = findHomeId(props.permissionTree)
  if (homeId != null && !permissionIds.includes(homeId)) {
    permissionIds.push(homeId)
  }
  formData.value.permissionIds = permissionIds
  emit('save', formData.value)
}

// 初始化时设置一次
onMounted(() => {
  if (props.visible) {
    nextTick(applyCheckedKeys)
  }
})
</script>

<style scoped>
/* 树套一层定高容器,菜单多的时候在弹窗内滚而不是撑高弹窗 */
.tree-panel {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-card);
  overflow: hidden;
}

.tree-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 10px;
  border-bottom: 1px solid var(--border);
}

.tree-count {
  font-size: 13px;
  color: var(--text-3);
}

.custom-tree {
  max-height: 320px;
  padding: 8px 10px;
  overflow: auto;
  background: transparent;
}

.custom-tree-node {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* 按钮权限比菜单多,给个后缀区分开,免得看着像重名 */
.node-tag {
  padding: 0 6px;
  font-size: 12px;
  line-height: 18px;
  color: var(--text-3);
  background: var(--bg-soft);
  border: 1px solid var(--border);
  border-radius: 4px;
}
</style>
