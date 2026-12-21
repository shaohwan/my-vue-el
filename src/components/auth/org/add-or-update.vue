<template>
  <el-dialog :title="title" v-model="visible" width="520px" draggable @close="handleClose">
    <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
      <el-form-item label="名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入机构名称" />
      </el-form-item>
      <el-form-item label="上级机构" prop="parentId">
        <el-tree-select
          v-model="formData.parentId"
          :data="parentOptions"
          :props="{ label: 'name', children: 'children', value: 'id' }"
          placeholder="请选择上级机构"
          clearable
          check-strictly
          default-expand-all
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="负责人" prop="leaderName">
        <div class="leader-field">
          <el-input
            v-model="formData.leaderName"
            placeholder="请选择负责人"
            readonly
            class="leader-input"
            @click="userSelectVisible = true"
          >
            <template #suffix>
              <el-icon class="leader-icon"><Search /></el-icon>
            </template>
          </el-input>
          <el-button v-if="formData.leaderId" @click="clearLeader">清空</el-button>
        </div>
      </el-form-item>
      <el-form-item label="排序" prop="orderNum">
        <el-input-number v-model="formData.orderNum" :min="0" controls-position="right" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="save">确定</el-button>
    </template>
    <user-select
      :visible="userSelectVisible"
      @update:visible="userSelectVisible = $event"
      @confirm="handleLeaderSelected"
    />
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { Search } from '@element-plus/icons-vue'
import UserSelect from './user-select.vue'

const props = defineProps({
  title: { type: String, required: true },
  form: { type: Object, required: true },
  orgTree: { type: Array, required: true },
  visible: { type: Boolean, default: false },
})

const emit = defineEmits(['update:visible', 'save'])

const formData = ref({ ...props.form })
const formRef = ref(null)
const userSelectVisible = ref(false)

const rules = {
  name: [{ required: true, message: '请输入机构名称', trigger: 'blur' }],
}

// 编辑时把自己和自己的子孙从候选里剔除,否则会把机构挂到自己下面形成环
const parentOptions = computed(() => excludeNode(props.orgTree, formData.value.id))

function excludeNode(nodes, id) {
  if (!id) return nodes
  return nodes
    .filter((node) => node.id !== id)
    .map((node) => ({ ...node, children: excludeNode(node.children || [], id) }))
}

// 同步 visible 双向绑定
const visible = ref(props.visible)
watch(
  () => props.visible,
  (val) => {
    visible.value = val
  },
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
)

const handleLeaderSelected = (user) => {
  formData.value.leaderId = user.id
  formData.value.leaderName = user.name
  userSelectVisible.value = false
}

const clearLeader = () => {
  formData.value.leaderId = null
  formData.value.leaderName = ''
}

// 关闭时清掉校验状态,避免下次打开还留着红色提示
const handleClose = () => {
  formRef.value?.clearValidate()
}

// 保存表单
const save = async () => {
  await formRef.value.validate()
  emit('save', formData.value)
}
</script>

<style scoped>
.leader-field {
  display: flex;
  gap: 8px;
  width: 100%;
}

.leader-input {
  flex: 1;
}

/* 只读输入框整块可点,点哪里都弹用户选择 */
.leader-input,
.leader-input :deep(.el-input__wrapper),
.leader-input :deep(.el-input__inner) {
  cursor: pointer;
}
</style>
