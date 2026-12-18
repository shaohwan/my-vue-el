<template>
  <div class="monitor-cache" v-loading="loading">
    <!-- 四个关键指标先给结论,细节留在下面的面板 -->
    <div class="metric-grid">
      <div v-for="item in metrics" :key="item.label" class="metric-card">
        <div class="metric-icon">
          <el-icon><component :is="item.icon" /></el-icon>
        </div>
        <div class="metric-text">
          <span class="metric-value">{{ item.value }}</span>
          <span class="metric-label">{{ item.label }}</span>
          <span v-if="item.sub" class="metric-sub">{{ item.sub }}</span>
        </div>
      </div>
    </div>

    <div class="cache-grid">
      <section class="panel">
        <header class="panel-head">
          <el-icon class="panel-icon"><Monitor /></el-icon>
          <span class="panel-title">基本信息</span>
          <span class="panel-note">{{ info.redis_version || '-' }} · {{ modeText }}</span>
        </header>
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="Redis 版本">{{
            info.redis_version || '/'
          }}</el-descriptions-item>
          <el-descriptions-item label="运行模式">{{ modeText }}</el-descriptions-item>
          <el-descriptions-item label="端口">{{ info.tcp_port || '/' }}</el-descriptions-item>
          <el-descriptions-item label="最大内存配置">{{
            info.maxmemory_human || '未设置'
          }}</el-descriptions-item>
          <el-descriptions-item label="使用 CPU"
            >{{ toFixed(info.used_cpu_user_children) }}%</el-descriptions-item
          >
          <el-descriptions-item label="网络入口/出口">
            {{ toFixed(info.instantaneous_input_kbps) }} /
            {{ toFixed(info.instantaneous_output_kbps) }} kps
          </el-descriptions-item>
          <el-descriptions-item label="AOF 是否开启">
            <el-tag
              :type="info.aof_enabled === '0' ? 'info' : 'success'"
              size="small"
              effect="light"
            >
              {{ info.aof_enabled === '0' ? '否' : '是' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="RDB 是否成功">
            <el-tag
              :type="info.rdb_last_bgsave_status === 'ok' ? 'success' : 'danger'"
              size="small"
              effect="light"
            >
              {{ info.rdb_last_bgsave_status === 'ok' ? '成功' : '失败' }}
            </el-tag>
          </el-descriptions-item>
        </el-descriptions>

        <!-- maxmemory 为 0 表示没设上限,这时候没法算占比 -->
        <div v-if="memoryPct !== null" class="memory-usage">
          <div class="usage-line">
            <span>内存占用</span>
            <span class="usage-value"
              >{{ info.used_memory_human }} / {{ info.maxmemory_human }}</span
            >
          </div>
          <div class="usage-track">
            <div
              class="usage-fill"
              :class="levelClass(memoryPct)"
              :style="{ width: memoryPct + '%' }"
            ></div>
          </div>
        </div>
      </section>

      <section class="panel">
        <header class="panel-head">
          <el-icon class="panel-icon"><TrendCharts /></el-icon>
          <span class="panel-title">命令统计</span>
          <span class="panel-note">共 {{ commandCount }} 个命令</span>
        </header>
        <div v-if="topCommands.length" class="cmd-list">
          <div v-for="cmd in topCommands" :key="cmd.name" class="cmd-row">
            <span class="cmd-name">{{ cmd.name }}</span>
            <div class="cmd-track">
              <div class="cmd-fill" :style="{ width: cmd.pct + '%' }"></div>
            </div>
            <span class="cmd-value">{{ formatNumber(cmd.value) }}</span>
          </div>
        </div>
        <div v-else class="panel-empty">暂无数据</div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { Coin, Connection, Monitor, PieChart, Timer, TrendCharts } from '@element-plus/icons-vue'
import service from '@/utils/request'

const loading = ref(false)
const cache = ref({ info: {}, keyCount: 0, commandStats: [] })

const info = computed(() => cache.value.info || {})
const modeText = computed(() => (info.value.redis_mode === 'standalone' ? '单机' : '集群'))

const toFixed = (val) => {
  const num = Number(val)
  return Number.isFinite(num) ? num.toFixed(2) : '0.00'
}

const formatNumber = (val) => {
  const num = Number(val)
  return Number.isFinite(num) ? num.toLocaleString('zh-CN') : '/'
}

// used_memory / maxmemory 是字节数,可以直接算占比
const memoryPct = computed(() => {
  const used = Number(info.value.used_memory) || 0
  const max = Number(info.value.maxmemory) || 0
  if (!max) return null
  return Math.min(100, Math.round((used / max) * 100))
})

const levelClass = (pct) => (pct >= 85 ? 'is-danger' : pct >= 70 ? 'is-warning' : '')

const metrics = computed(() => [
  {
    icon: Coin,
    label: 'Key 数量',
    value: formatNumber(cache.value.keyCount),
    sub: modeText.value,
  },
  {
    icon: Connection,
    label: '客户端连接',
    value: formatNumber(info.value.connected_clients),
    sub: `端口 ${info.value.tcp_port || '/'}`,
  },
  {
    icon: Timer,
    label: '运行时长',
    value: `${info.value.uptime_in_days || '0'} 天`,
    sub: `CPU ${toFixed(info.value.used_cpu_user_children)}%`,
  },
  {
    icon: PieChart,
    label: '已用内存',
    value: info.value.used_memory_human || '/',
    sub: info.value.maxmemory ? `上限 ${info.value.maxmemory_human}` : '未设置上限',
  },
])

const commandList = computed(() =>
  (cache.value.commandStats || [])
    .map((item) => ({ name: item.name, value: Number(item.value) || 0 }))
    .filter((item) => item.name && item.value > 0)
    .sort((a, b) => b.value - a.value),
)

const commandCount = computed(() => commandList.value.length)

// 全量列上百条没法看,取调用次数前十,长度按最大值折算
const topCommands = computed(() => {
  const max = commandList.value[0]?.value || 1
  return commandList.value.slice(0, 10).map((item) => ({
    ...item,
    pct: Math.max(2, Math.round((item.value / max) * 100)),
  }))
})

const getCacheInfo = async () => {
  loading.value = true
  try {
    const res = await service.get('/api/monitor/cache/info')
    cache.value = res || {}
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  getCacheInfo()
})
</script>

<style scoped>
.monitor-cache {
  padding: 8px;
  min-height: 100%;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.metric-card {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  padding: 16px 18px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--bg-card);
  box-shadow: var(--shadow-sm);
}

/* 图标底用主题色淡染,换主题色和暗色模式都能跟上 */
.metric-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  flex: none;
  border-radius: 12px;
  font-size: 24px;
  color: var(--brand);
  background: color-mix(in srgb, var(--brand) 12%, transparent);
}

.metric-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.metric-value {
  font-size: calc(var(--font-size-base, 14px) + 10px);
  font-weight: 700;
  line-height: 1.2;
  color: var(--text-1);
}

.metric-label {
  margin-top: 2px;
  font-size: 13px;
  color: var(--text-2);
}

.metric-sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-3);
}

/* 两列自适应,窄屏自动折成单列 */
.cache-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(460px, 1fr));
  gap: 16px;
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: 16px 18px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--bg-card);
  box-shadow: var(--shadow-sm);
}

.panel-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.panel-icon {
  font-size: calc(var(--font-size-base, 14px) + 4px);
  color: var(--brand);
}

.panel-title {
  font-size: calc(var(--font-size-base, 14px) + 1px);
  font-weight: 700;
  color: var(--text-1);
}

.panel-note {
  margin-left: auto;
  font-size: 12px;
  color: var(--text-3);
}

.memory-usage {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13px;
  color: var(--text-2);
}

.usage-line {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.usage-value {
  color: var(--text-1);
  font-weight: 600;
}

.usage-track,
.cmd-track {
  height: 8px;
  border-radius: 999px;
  background: var(--bg-soft);
  overflow: hidden;
}

.usage-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--brand);
  transition: width 0.4s;
}

.usage-fill.is-warning {
  background: var(--el-color-warning);
}

.usage-fill.is-danger {
  background: var(--el-color-danger);
}

.cmd-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cmd-row {
  display: grid;
  grid-template-columns: 120px 1fr auto;
  align-items: center;
  gap: 12px;
}

.cmd-name {
  font-size: 13px;
  color: var(--text-1);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cmd-fill {
  height: 100%;
  border-radius: 999px;
  background: color-mix(in srgb, var(--brand) 70%, transparent);
  transition: width 0.4s;
}

.cmd-value {
  min-width: 68px;
  text-align: right;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-2);
}

.panel-empty {
  padding: 40px 0;
  text-align: center;
  font-size: 13px;
  color: var(--text-3);
}

/* 描述表原来用 width !important 硬撑,换成变量后交给列宽自适应 */
:deep(.el-descriptions__label) {
  width: 130px;
  font-size: 13px;
  color: var(--text-2);
}

:deep(.el-descriptions__content) {
  font-size: 13px;
  color: var(--text-1);
}
</style>
