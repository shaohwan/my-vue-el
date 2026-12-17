<template>
  <el-dialog
    title="选择用户"
    v-model="visible"
    width="900px"
    append-to-body
    draggable
    class="receiver-dialog"
    @open="handleOpen"
  >
    <div class="picker">
      <!-- 左栏:部门 + 人员混排树,点一行即选/取消 -->
      <div class="picker-col">
        <el-input v-model="keyword" placeholder="请输入关键词" clearable class="picker-search">
          <template #prefix
            ><el-icon><Search /></el-icon
          ></template>
        </el-input>
        <el-tree
          ref="treeRef"
          v-loading="loading"
          class="picker-tree"
          :data="tree"
          node-key="key"
          :props="{ label: 'label' }"
          default-expand-all
          :expand-on-click-node="false"
          :filter-node-method="filterNode"
          @node-click="toggle"
        >
          <template #default="{ data }">
            <span class="node" :class="[`is-${data.type}`, { 'is-checked': isChecked(data) }]">
              <el-icon class="node-icon">
                <OfficeBuilding v-if="data.type === 'org'" />
                <User v-else />
              </el-icon>
              <span class="node-label">{{ data.label }}</span>
              <span class="node-check">
                <el-icon v-if="isChecked(data)"><Check /></el-icon>
              </span>
            </span>
          </template>
        </el-tree>
      </div>

      <!-- 右栏:已选清单,按部门/用户分组 -->
      <div class="picker-col">
        <div class="picked-head">
          <span class="picked-title">已选</span>
          <el-button
            v-if="picked.orgs.length || picked.users.length"
            link
            type="danger"
            size="small"
            @click="clearAll"
          >
            清空列表
          </el-button>
        </div>
        <div class="picked-body">
          <div class="picked-group">
            <span class="group-label is-org"
              ><el-icon><OfficeBuilding /></el-icon>部门
              <em v-if="picked.orgs.length" class="group-count">{{ picked.orgs.length }}</em></span
            >
          </div>
          <div v-for="item in picked.orgs" :key="`o${item.id}`" class="picked-item is-org">
            <span class="item-avatar">{{ item.name.charAt(0) }}</span>
            <span class="item-name">{{ item.name }}</span>
            <el-icon class="item-remove" title="移除" @click="remove('org', item.id)"
              ><Delete
            /></el-icon>
          </div>
          <p v-if="!picked.orgs.length" class="picked-empty is-org">暂无部门</p>

          <div class="picked-group">
            <span class="group-label is-user"
              ><el-icon><User /></el-icon>用户
              <em v-if="picked.users.length" class="group-count">{{
                picked.users.length
              }}</em></span
            >
          </div>
          <div v-for="item in picked.users" :key="`u${item.id}`" class="picked-item is-user">
            <span class="item-avatar">{{ item.name.charAt(0) }}</span>
            <span class="item-name">{{ item.name }}</span>
            <el-icon class="item-remove" title="移除" @click="remove('user', item.id)"
              ><Delete
            /></el-icon>
          </div>
          <p v-if="!picked.users.length" class="picked-empty is-user">暂无用户</p>
        </div>
      </div>
    </div>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="confirm">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { Search, User, OfficeBuilding, Check, Delete } from '@element-plus/icons-vue'
import service from '@/utils/request'

const props = defineProps({
  visible: { type: Boolean, default: false },
  // 已选值,形如 { orgIds, orgNames, userIds, userNames }
  value: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:visible', 'confirm'])

const visible = ref(props.visible)
watch(
  () => props.visible,
  (val) => {
    visible.value = val
  },
)
watch(visible, (val) => emit('update:visible', val))

const treeRef = ref(null)
const tree = ref([])
const loading = ref(false)
const keyword = ref('')
const picked = ref({ orgs: [], users: [] })

watch(keyword, (val) => treeRef.value?.filter(val))

const filterNode = (value, data) => !value || data.label.includes(value)

const userName = (user) => user.realName || user.username

watch(
  () => props.value,
  (val) => syncPicked(val),
  { deep: true },
)

// 父组件给的是 ID + 名字两组数组,按下标配对成对象方便渲染
function syncPicked(value = {}) {
  const pairs = (ids, names) =>
    (ids || []).map((id, index) => ({ id, name: (names || [])[index] || String(id) }))
  picked.value = {
    orgs: pairs(value.orgIds, value.orgNames),
    users: pairs(value.userIds, value.userNames),
  }
}

const handleOpen = async () => {
  syncPicked(props.value)
  keyword.value = ''
  if (tree.value.length) return
  loading.value = true
  try {
    const [orgs, response] = await Promise.all([
      service.get('/api/org/tree'),
      service.get('/api/user', { params: { page: 0, size: 1000 } }),
    ])
    tree.value = buildTree(orgs || [], response.content || [])
  } finally {
    loading.value = false
  }
}

// 部门节点下先挂子部门再挂本部门的人,没归部门的人平铺在根上
const buildTree = (orgs, users) => {
  const allOrgIds = new Set()
  const collect = (list) =>
    list.forEach((org) => {
      allOrgIds.add(org.id)
      collect(org.children || [])
    })
  collect(orgs)

  const mapOrg = (org) => ({
    key: `o_${org.id}`,
    type: 'org',
    id: org.id,
    label: org.name,
    children: [
      ...(org.children || []).map(mapOrg),
      ...users
        .filter((user) => user.orgId === org.id)
        .map((user) => ({ key: `u_${user.id}`, type: 'user', id: user.id, label: userName(user) })),
    ],
  })

  const orphans = users
    .filter((user) => !user.orgId || !allOrgIds.has(user.orgId))
    .map((user) => ({ key: `u_${user.id}`, type: 'user', id: user.id, label: userName(user) }))
  return [...orgs.map(mapOrg), ...orphans]
}

const group = (type) => (type === 'org' ? 'orgs' : 'users')

const isChecked = (data) => picked.value[group(data.type)].some((item) => item.id === data.id)

const toggle = (data) => {
  const list = picked.value[group(data.type)]
  const index = list.findIndex((item) => item.id === data.id)
  if (index >= 0) {
    list.splice(index, 1)
  } else {
    list.push({ id: data.id, name: data.label })
  }
}

const remove = (type, id) => {
  const list = picked.value[group(type)]
  const index = list.findIndex((item) => item.id === id)
  if (index >= 0) list.splice(index, 1)
}

const clearAll = () => {
  picked.value = { orgs: [], users: [] }
}

const confirm = () => {
  const { orgs, users } = picked.value
  emit('confirm', {
    orgIds: orgs.map((item) => item.id),
    orgNames: orgs.map((item) => item.name),
    userIds: users.map((item) => item.id),
    userNames: users.map((item) => item.name),
  })
  visible.value = false
}
</script>

<style scoped>
.picker {
  display: flex;
  gap: 12px;
  height: 420px;
}

.picker-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
}

.picker-search {
  margin: 10px;
  width: auto;
}

.picker-tree {
  flex: 1;
  overflow: auto;
  padding: 0 6px 8px;
}

.node {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
  padding-right: 4px;
  font-size: 13px;
  color: var(--text-1);
}

.node-icon {
  color: var(--text-3);
}

/* 部门用品牌色,人员用绿色,两栏保持一致 */
.node.is-org .node-icon {
  color: var(--brand);
}

.node.is-user .node-icon {
  color: var(--el-color-success);
}

.node.is-org .node-label {
  font-weight: 500;
}

.node-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.node-check {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border: 1px solid var(--border-strong);
  border-radius: 50%;
  color: transparent;
  font-size: 12px;
  transition: all 0.2s;
}

.node.is-checked .node-check {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
}

.node.is-user.is-checked .node-check {
  background: var(--el-color-success);
  border-color: var(--el-color-success);
}

.picked-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--bg-soft);
  border-bottom: 1px solid var(--border);
}

.picked-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-1);
}

.picked-body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 10px;
}

.picked-group {
  display: flex;
  align-items: center;
  margin: 8px 0 6px;
}

.group-label {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-3);
}

.group-label.is-org {
  color: var(--brand);
}

.group-label.is-user {
  color: var(--el-color-success);
}

.group-count {
  margin-left: 2px;
  padding: 0 6px;
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  background: var(--bg-card);
  font-size: 11px;
  font-style: normal;
  line-height: 16px;
}

.picked-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  margin-bottom: 6px;
  border: 1px solid transparent;
  border-radius: 6px;
  font-size: 13px;
  transition: border-color 0.2s;
}

.picked-item.is-org {
  border-color: var(--brand-border);
  background: var(--brand-soft);
  color: var(--brand-strong);
}

.picked-item.is-user {
  border-color: var(--el-color-success-light-7);
  background: var(--el-color-success-light-9);
  color: var(--el-color-success);
}

.picked-item.is-org:hover {
  border-color: var(--brand);
}

.picked-item.is-user:hover {
  border-color: var(--el-color-success);
}

.item-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--text-3);
  color: #fff;
  font-size: 12px;
}

.picked-item.is-org .item-avatar {
  background: var(--brand);
}

.picked-item.is-user .item-avatar {
  background: var(--el-color-success);
}

.item-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-1);
}

.item-remove {
  display: none;
  color: var(--el-color-danger);
  cursor: pointer;
}

.picked-item:hover .item-remove {
  display: inline-flex;
}

.picked-empty {
  margin: 0 0 10px;
  padding: 14px 0;
  border: 1px dashed var(--border-strong);
  border-radius: 6px;
  text-align: center;
  font-size: 12px;
  color: var(--text-3);
}
</style>
