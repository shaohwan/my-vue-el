<template>
  <el-dialog :title="title" v-model="visible" width="680px" draggable @close="handleClose">
    <el-form :model="formData" label-width="90px" :rules="rules" ref="formRef" class="form-grid">
      <el-form-item label="用户名" prop="username">
        <el-input
          v-model="formData.username"
          placeholder="请输入用户名"
          :disabled="!!formData.id"
        />
      </el-form-item>
      <el-form-item label="密码" prop="password" v-if="!formData.id">
        <el-input
          v-model="formData.password"
          type="password"
          show-password
          placeholder="请输入密码"
        />
      </el-form-item>
      <el-form-item label="真实姓名" prop="realName">
        <el-input v-model="formData.realName" placeholder="请输入真实姓名" />
      </el-form-item>
      <el-form-item label="性别" prop="gender">
        <el-radio-group v-model="formData.gender">
          <el-radio :value="0">男</el-radio>
          <el-radio :value="1">女</el-radio>
          <el-radio :value="2">未知</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="邮箱" prop="email">
        <el-input v-model="formData.email" placeholder="请输入邮箱" />
      </el-form-item>
      <el-form-item label="电话" prop="phone">
        <el-input v-model="formData.phone" placeholder="请输入手机号" />
      </el-form-item>
      <el-form-item label="启用状态" prop="enabled">
        <el-switch v-model="formData.enabled" />
      </el-form-item>
      <el-form-item label="所属机构" prop="orgId" class="full">
        <el-tree-select
          v-model="formData.orgId"
          :data="orgs"
          :props="{ label: 'name', children: 'children', value: 'id' }"
          placeholder="请选择所属机构"
          clearable
          check-strictly
          default-expand-all
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="岗位分配" prop="positionIds" class="full">
        <el-select
          v-model="formData.positionIds"
          multiple
          collapse-tags
          collapse-tags-tooltip
          placeholder="请选择岗位"
          style="width: 100%"
        >
          <el-option
            v-for="position in positions"
            :key="position.id"
            :label="position.name"
            :value="position.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="角色分配" prop="roleIds" class="full">
        <el-select
          v-model="formData.roleIds"
          multiple
          collapse-tags
          collapse-tags-tooltip
          placeholder="请选择角色"
          style="width: 100%"
        >
          <el-option v-for="role in roles" :key="role.id" :label="role.name" :value="role.id" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="save">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  title: { type: String, required: true },
  form: { type: Object, required: true },
  roles: { type: Array, required: true },
  positions: { type: Array, required: true },
  orgs: { type: Array, default: () => [] },
  visible: { type: Boolean, default: false },
})

const emit = defineEmits(['update:visible', 'save'])

const formData = ref({ ...props.form })
const formRef = ref(null)

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  realName: [{ required: true, message: '请输入真实姓名', trigger: 'blur' }],
  email: [{ type: 'email', message: '请输入正确的邮箱地址', trigger: ['blur', 'change'] }],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的手机号', trigger: 'blur' },
  ],
  orgId: [{ required: true, message: '请选择所属机构', trigger: 'change' }],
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
/* 字段多,双列排开避免弹窗拉得过长 */
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 12px;
}

/* 机构与多选框占满整行,否则选中的标签挤不下 */
.form-grid :deep(.el-form-item.full) {
  grid-column: 1 / -1;
}

@media (max-width: 768px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
