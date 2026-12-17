<template>
  <!-- 未读数常驻,没未读时灰色 -->
  <el-badge
    :value="noticeStore.unread"
    :max="99"
    :type="noticeStore.unread ? 'danger' : 'info'"
    class="notice-badge"
  >
    <el-icon class="icon-btn" title="站内消息" @click="goMessage"><Bell /></el-icon>
  </el-badge>
</template>

<style scoped>
.icon-btn {
  font-size: 30px;
  padding: 6px;
  border-radius: 8px;
  color: var(--text-2);
  cursor: pointer;
  transition:
    background-color 0.2s,
    color 0.2s;
}

.icon-btn:hover {
  background: var(--bg-soft);
  color: var(--brand);
}

.notice-badge {
  display: flex;
  align-items: center;
}
</style>

<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Bell } from '@element-plus/icons-vue'
import { useNoticeStore } from '@/stores/notice'

const router = useRouter()
const noticeStore = useNoticeStore()

// 铃铛只做入口,列表挪到站内消息页
const goMessage = () => router.push('/message/index')

onMounted(noticeStore.startPoll)
onBeforeUnmount(noticeStore.stopPoll)
</script>
