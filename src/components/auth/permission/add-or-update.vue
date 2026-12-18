<template>
  <el-dialog :title="title" v-model="visible" width="560px" draggable @close="handleClose">
    <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
      <el-form-item label="权限名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入权限名称" />
      </el-form-item>
      <el-form-item label="类型" prop="type">
        <!-- 只两个选项,分段按钮比下拉框直接 -->
        <el-radio-group v-model="formData.type" @change="handleTypeChange">
          <el-radio-button :value="0">菜单</el-radio-button>
          <el-radio-button :value="1">按钮</el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="路径" v-if="formData.type === 0">
        <el-input v-model="formData.url" placeholder="请输入路径" />
      </el-form-item>
      <el-form-item label="权限编码" prop="code" v-if="formData.type === 1">
        <el-input v-model="formData.code" placeholder="请输入权限编码" />
      </el-form-item>
      <el-form-item label="图标" v-if="formData.type === 0">
        <div class="icon-field">
          <el-input
            v-model="formData.icon"
            placeholder="点击选择图标"
            readonly
            class="icon-input"
            @click="iconDialogVisible = true"
          >
            <template #prefix>
              <el-icon v-if="formData.icon">
                <component :is="formData.icon" />
              </el-icon>
            </template>
          </el-input>
          <el-button v-if="formData.icon" @click="formData.icon = ''">清空</el-button>
        </div>
        <el-dialog v-model="iconDialogVisible" title="选择图标" width="760px" append-to-body>
          <div class="icon-toolbar">
            <el-input v-model="keyword" placeholder="搜索图标名称" clearable class="icon-search">
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>
            <span class="icon-count">{{ filteredIcons.length }} 个</span>
          </div>
          <div v-if="filteredIcons.length" class="icon-grid">
            <div
              v-for="name in filteredIcons"
              :key="name"
              class="icon-cell"
              :class="{ active: name === formData.icon }"
              @click="selectIcon(name)"
            >
              <el-icon :size="18">
                <component :is="name" />
              </el-icon>
              <span class="icon-name">{{ name }}</span>
            </div>
          </div>
          <p v-else class="icon-empty">没有匹配的图标</p>
          <template #footer>
            <el-button @click="iconDialogVisible = false">取消</el-button>
          </template>
        </el-dialog>
      </el-form-item>
      <el-form-item label="父权限" prop="parentId">
        <el-tree-select
          v-model="formData.parentId"
          :data="menuTree"
          :props="{ label: 'name', children: 'children', value: 'id' }"
          placeholder="请选择父权限（仅菜单）"
          clearable
          check-strictly
        />
      </el-form-item>
      <el-form-item label="排序">
        <el-input-number v-model="formData.orderNum" :min="0" controls-position="right" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="save">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

// 搜索图标从同一份导出里取,免得再引一次
const { Search } = ElementPlusIconsVue

const props = defineProps({
  title: { type: String, required: true },
  form: { type: Object, required: true },
  menuTree: { type: Array, required: true },
  visible: { type: Boolean, default: false },
})

const emit = defineEmits(['update:visible', 'save'])

const formData = ref({ ...props.form })
const formRef = ref(null)

const rules = {
  name: [{ required: true, message: '请输入权限名称', trigger: 'blur' }],
  code: [
    {
      validator: (rule, value, callback) => {
        if (formData.value.type === 1 && (!value || value.trim() === '')) {
          callback(new Error('按钮权限必须输入权限编码'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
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

const handleTypeChange = (type) => {
  if (type === 1) {
    formData.value.url = ''
    formData.value.icon = ''
  } else if (type === 0) {
    formData.value.code = ''
  }
  formData.value.parentId = null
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

// 图标选择:直接取 @element-plus/icons-vue 的导出名,它就是唯一权威来源,不用后端再维护一份
const iconDialogVisible = ref(false)
const keyword = ref('')
const icons = Object.keys(ElementPlusIconsVue)
  .filter((name) => /^[A-Z]/.test(name))
  .sort()

const filteredIcons = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return kw ? icons.filter((name) => name.toLowerCase().includes(kw)) : icons
})

const selectIcon = (name) => {
  formData.value.icon = name
  iconDialogVisible.value = false
}
</script>

<style scoped>
.icon-field {
  display: flex;
  gap: 8px;
  width: 100%;
}

/* 搜索框与数量提示一行摆开 */
.icon-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
}

.icon-search {
  flex: 1;
  min-width: 0;
}

.icon-count {
  flex: none;
  font-size: 13px;
  color: var(--text-3);
}

.icon-empty {
  margin: 40px 0;
  text-align: center;
  font-size: 13px;
  color: var(--text-3);
}

.icon-input {
  flex: 1;
}

/* 只读输入框整块可点,点哪里都弹图标选择 */
.icon-input,
.icon-input :deep(.el-input__wrapper),
.icon-input :deep(.el-input__inner) {
  cursor: pointer;
}

/* 图标网格:固定宽度下自动排列,只允许纵向滚动 */
.icon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
  gap: 8px;
  max-height: 460px;
  margin-top: 12px;
  padding-right: 4px;
  overflow-x: hidden;
  overflow-y: auto;
}

.icon-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  height: 56px;
  padding: 4px;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 8px;
  cursor: pointer;
  transition:
    border-color 0.2s,
    background-color 0.2s;
}

.icon-cell:hover {
  border-color: var(--brand-border);
  background: var(--brand-soft);
}

.icon-cell.active {
  border-color: var(--brand);
  background: var(--brand-soft);
}

.icon-name {
  max-width: 100%;
  overflow: hidden;
  font-size: 11px;
  line-height: 14px;
  color: var(--text-3);
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
