<template>
  <!-- 这页装在任务抽屉里,不挂到 body 会被层叠上下文压住 -->
  <el-dialog
    title="任务日志详情"
    v-model="dialogVisible"
    width="760px"
    append-to-body
    :before-close="handleClose"
  >
    <el-descriptions v-if="log" :column="2" border class="detail-desc">
      <el-descriptions-item label="日志ID">{{ log.id }}</el-descriptions-item>
      <el-descriptions-item label="任务ID">{{ log.jobId }}</el-descriptions-item>
      <el-descriptions-item label="任务名称">{{ log.jobName || '/' }}</el-descriptions-item>
      <el-descriptions-item label="任务组名">
        {{
          (log.jobGroup || '').toLowerCase() === 'default'
            ? '默认'
            : (log.jobGroup || '').toLowerCase() === 'system'
              ? '系统'
              : log.jobGroup || '/'
        }}
      </el-descriptions-item>
      <el-descriptions-item label="Bean名称">{{ log.beanName || '/' }}</el-descriptions-item>
      <el-descriptions-item label="方法名称">{{ log.method || '/' }}</el-descriptions-item>
      <el-descriptions-item label="执行时长">{{ log.times }}ms</el-descriptions-item>
      <el-descriptions-item label="执行时间">{{ log.createTime }}</el-descriptions-item>
      <el-descriptions-item label="任务状态">
        <el-tag :type="log.status === 1 ? 'success' : 'danger'" size="small" effect="light" round>
          {{ log.status === 1 ? '成功' : '失败' }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="方法参数" :span="2">
        <el-input
          type="textarea"
          :value="log.params"
          :rows="3"
          readonly
          placeholder="无参数"
          class="params-textarea"
        />
      </el-descriptions-item>
      <el-descriptions-item label="错误信息" :span="2">
        <el-input
          type="textarea"
          :value="log.error"
          :rows="5"
          readonly
          placeholder="无错误信息"
          class="params-textarea"
        />
      </el-descriptions-item>
    </el-descriptions>
    <div v-else class="loading">加载中...</div>
    <template #footer>
      <span class="dialog-footer">
        <el-button @click="dialogVisible = false">关闭</el-button>
      </span>
    </template>
  </el-dialog>
</template>

<style scoped>
.loading {
  text-align: center;
  padding: 20px;
  color: var(--text-3);
}

/* 左侧标签固定宽度,免得一长一短看着跳 */
.detail-desc :deep(.el-descriptions__label) {
  width: 90px;
  color: var(--text-2);
}

.params-textarea {
  width: 100%;
}

:deep(.params-textarea .el-textarea__inner) {
  background-color: var(--bg-soft);
  color: var(--text-2);
  font-family: Consolas, Monaco, monospace;
  font-size: 13px;
  cursor: default;
}

:deep(.el-descriptions__cell) {
  vertical-align: top;
}
</style>

<script setup>
import { ref, watch } from 'vue'
import service from '@/utils/request'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  logId: {
    type: [Number, String],
    required: true,
  },
})

const emit = defineEmits(['update:visible'])

const dialogVisible = ref(props.visible)
const log = ref(null)

// 序号防止过期响应覆盖新数据
let requestSeq = 0

const fetchLogDetail = async (logId) => {
  const seq = ++requestSeq
  log.value = null // 清空数据，显示加载中
  const response = await service.get(`/api/schedule/log/${logId}`)
  if (seq === requestSeq) log.value = response
}

// 弹窗懒渲染,首次挂载时 visible 已是 true,必须 immediate 否则首次打开不加载
watch(
  () => [props.visible, props.logId],
  ([visible, logId]) => {
    dialogVisible.value = visible
    if (visible && logId != null) fetchLogDetail(logId)
  },
  { immediate: true },
)

watch(dialogVisible, (newVal) => {
  emit('update:visible', newVal)
})

const handleClose = () => {
  dialogVisible.value = false
}
</script>
