<template>
  <el-drawer
    title="布局设置"
    :model-value="visible"
    size="320"
    direction="rtl"
    @update:model-value="emit('update:visible', $event)"
  >
    <div class="setting-group">
      <div class="group-title">外观</div>

      <div class="setting-item column">
        <span class="item-label">主题模式</span>
        <el-segmented v-model="themeMode" :options="themeOptions" block />
      </div>

      <div class="setting-item">
        <span class="item-label">主题色</span>
        <el-color-picker v-model="primaryColor" />
      </div>

      <div class="color-swatches">
        <span
          v-for="color in presetColors"
          :key="color"
          class="swatch"
          :class="{ active: color === primaryColor }"
          :style="{ background: color }"
          @click="primaryColor = color"
        ></span>
      </div>

      <div class="setting-item column">
        <span class="item-label">圆角</span>
        <el-segmented v-model="radius" :options="sizeOptions" block />
      </div>

      <div class="setting-item column">
        <span class="item-label">字号</span>
        <el-segmented v-model="fontSize" :options="sizeOptions" block />
      </div>

      <div class="setting-item">
        <span class="item-label">紧凑模式</span>
        <el-switch v-model="compact" />
      </div>
    </div>

    <div class="setting-group">
      <div class="group-title">布局</div>

      <div class="setting-item">
        <span class="item-label">折叠侧栏</span>
        <el-switch v-model="asideCollapsed" />
      </div>

      <div class="setting-item">
        <span class="item-label">显示标签栏</span>
        <el-switch v-model="showTabs" />
      </div>

      <div class="setting-item">
        <span class="item-label">显示面包屑</span>
        <el-switch v-model="showBreadcrumb" />
      </div>

      <div class="setting-item">
        <span class="item-label">显示页脚</span>
        <el-switch v-model="showFooter" />
      </div>
    </div>

    <template #footer>
      <el-button @click="settingStore.reset()">
        <el-icon class="icon"><RefreshLeft /></el-icon>
        恢复默认
      </el-button>
      <el-button type="primary" @click="copyConfig">
        <el-icon class="icon"><DocumentCopy /></el-icon>
        复制配置
      </el-button>
    </template>
  </el-drawer>
</template>

<style scoped>
.setting-group + .setting-group {
  margin-top: 24px;
}

.group-title {
  margin-bottom: 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-3);
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.setting-item.column {
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
}

.item-label {
  font-size: 14px;
  color: var(--text-2);
}

.color-swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.swatch {
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 2px solid transparent;
  border-radius: 6px;
  cursor: pointer;
  transition: transform 0.2s;
}

.swatch:hover {
  transform: scale(1.1);
}

.swatch.active {
  border-color: var(--text-1);
}

/* 单靠边框看不出选中,补个小对勾 */
.swatch.active::after {
  content: '';
  width: 9px;
  height: 4px;
  border: 2px solid #fff;
  border-top: none;
  border-right: none;
  transform: rotate(-45deg) translateY(-1px);
}

.icon {
  margin-right: 4px;
}
</style>

<script setup>
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useSettingStore } from '@/stores/setting'

defineProps({
  visible: { type: Boolean, default: false },
})
const emit = defineEmits(['update:visible'])

const settingStore = useSettingStore()

const themeOptions = [
  { label: '明亮', value: 'light' },
  { label: '暗黑', value: 'dark' },
  { label: '跟随系统', value: 'auto' },
]

const sizeOptions = [
  { label: '小', value: 'sm' },
  { label: '中', value: 'md' },
  { label: '大', value: 'lg' },
]

const presetColors = ['#6366f1', '#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#8b5cf6']

// 改一项立即生效,直接写 store
const useSetting = (key, normalize = (value) => value) =>
  computed({
    get: () => settingStore[key],
    set: (value) => settingStore.update({ [key]: normalize(value) }),
  })

const themeMode = useSetting('themeMode')
const primaryColor = useSetting('primaryColor', (value) => value?.toLowerCase())
const radius = useSetting('radius')
const fontSize = useSetting('fontSize')
const compact = useSetting('compact')
const asideCollapsed = useSetting('asideCollapsed')
const showTabs = useSetting('showTabs')
const showBreadcrumb = useSetting('showBreadcrumb')
const showFooter = useSetting('showFooter')

const copyConfig = async () => {
  const config = JSON.stringify({ ...settingStore.$state }, null, 2)
  try {
    await navigator.clipboard.writeText(config)
    ElMessage.success('配置已复制')
  } catch {
    ElMessage.info(config)
  }
}
</script>
