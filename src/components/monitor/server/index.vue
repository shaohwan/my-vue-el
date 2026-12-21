<template>
  <div class="monitor-server" v-loading="loading">
    <!-- 三项占用率先给结论,明细跟在后面 -->
    <div class="gauge-grid">
      <section v-for="item in gauges" :key="item.key" class="panel gauge-card">
        <header class="panel-head">
          <el-icon class="panel-icon"><component :is="item.icon" /></el-icon>
          <span class="panel-title">{{ item.title }}</span>
          <el-button
            class="panel-refresh"
            :icon="Refresh"
            size="small"
            circle
            @click="item.refresh"
            v-auth="'monitor:server:all'"
          />
        </header>
        <div class="gauge-body">
          <div class="ring" :class="levelClass(item.pct)" :style="{ '--pct': item.pct }">
            <div class="ring-hole">
              <span class="ring-value">{{ item.pct }}%</span>
              <span class="ring-label">{{ item.ringLabel }}</span>
            </div>
          </div>
          <ul class="mini-list">
            <li v-for="row in item.rows" :key="row.label">
              <span>{{ row.label }}</span>
              <b>{{ row.value }}</b>
            </li>
          </ul>
        </div>
        <p v-if="item.note" class="gauge-note">{{ item.note }}</p>
      </section>
    </div>

    <section class="panel">
      <header class="panel-head">
        <el-icon class="panel-icon"><Coffee /></el-icon>
        <span class="panel-title">JVM 信息</span>
        <span class="panel-note">{{ server.jvm.version }}</span>
      </header>
      <el-descriptions :column="3" border size="small">
        <el-descriptions-item label="名称">{{ server.jvm.name }}</el-descriptions-item>
        <el-descriptions-item label="版本">{{ server.jvm.version }}</el-descriptions-item>
        <el-descriptions-item label="厂商">{{ server.jvm.vendor }}</el-descriptions-item>
        <el-descriptions-item label="启动时间">{{ server.jvm.startTime }}</el-descriptions-item>
        <el-descriptions-item label="运行时间">{{ server.jvm.runTime }}</el-descriptions-item>
        <el-descriptions-item label="JDK 路径" :span="3">{{
          server.jvm.home
        }}</el-descriptions-item>
        <el-descriptions-item label="Jar 路径" :span="3">{{
          server.jvm.userDir
        }}</el-descriptions-item>
        <el-descriptions-item label="运行参数" :span="3">
          <span class="args">{{ (server.jvm.inputArguments || []).join(' ') }}</span>
        </el-descriptions-item>
      </el-descriptions>
    </section>

    <div class="server-grid">
      <section class="panel">
        <header class="panel-head">
          <el-icon class="panel-icon"><Platform /></el-icon>
          <span class="panel-title">系统信息</span>
          <el-button
            class="panel-refresh"
            :icon="Refresh"
            size="small"
            circle
            @click="refreshSysInfo"
            v-auth="'monitor:server:all'"
          />
        </header>
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="操作系统">{{ server.sys.osName }}</el-descriptions-item>
          <el-descriptions-item label="系统架构">{{ server.sys.osArch }}</el-descriptions-item>
          <el-descriptions-item label="系统版本">{{ server.sys.osVersion }}</el-descriptions-item>
          <el-descriptions-item label="系统名称">{{
            server.sys.computerName
          }}</el-descriptions-item>
          <el-descriptions-item label="系统 IP" :span="2">{{
            server.sys.computerIp
          }}</el-descriptions-item>
        </el-descriptions>
      </section>

      <section class="panel">
        <header class="panel-head">
          <el-icon class="panel-icon"><Files /></el-icon>
          <span class="panel-title">磁盘信息</span>
          <span class="panel-note">{{ server.disks.length }} 个分区</span>
          <el-button
            class="panel-refresh"
            :icon="Refresh"
            size="small"
            circle
            @click="refreshDiskInfo"
            v-auth="'monitor:server:all'"
          />
        </header>
        <el-table :data="server.disks" size="small" style="width: 100%" empty-text="暂无磁盘信息">
          <el-table-column
            align="center"
            prop="diskName"
            label="磁盘名称"
            min-width="110"
            show-overflow-tooltip
          />
          <el-table-column align="center" prop="diskType" label="类型" width="90" />
          <el-table-column align="center" prop="dirName" label="路径" width="80" />
          <el-table-column align="center" prop="total" label="总容量" width="100" />
          <el-table-column align="center" prop="used" label="已用" width="100" />
          <el-table-column align="center" prop="free" label="可用" width="100" />
          <el-table-column align="center" label="使用率" min-width="150">
            <template #default="{ row }">
              <div class="disk-usage">
                <div class="disk-track">
                  <div
                    class="disk-fill"
                    :class="levelClass(row.usage)"
                    :style="{ width: clip(row.usage) + '%' }"
                  ></div>
                </div>
                <span class="disk-value">{{ round(row.usage) }}%</span>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { Coffee, Cpu, Files, Odometer, Platform, Refresh } from '@element-plus/icons-vue'
import service from '@/utils/request'

const loading = ref(false)

const server = reactive({
  cpu: { cpuModel: '', cpuNum: 0, total: 0, sys: 0, used: 0, wait: 0, free: 0 },
  mem: { total: 0, used: 0, free: 0, usage: 0 },
  jvm: {
    name: '',
    version: '',
    vendor: '',
    max: 0,
    total: 0,
    used: 0,
    free: 0,
    usage: 0,
    home: '',
    userDir: '',
    startTime: '',
    runTime: '',
    inputArguments: [],
  },
  sys: { osName: '', osArch: '', osVersion: '', computerName: '', computerIp: '' },
  disks: [],
})

const round = (val) => Math.round(Number(val) || 0)
const clip = (val) => Math.min(100, Math.max(0, round(val)))
const levelClass = (pct) => (pct >= 85 ? 'is-danger' : pct >= 70 ? 'is-warning' : '')

const refreshCpuInfo = async () => {
  server.cpu = await service.get('/api/monitor/server/cpu')
}

const refreshMemInfo = async () => {
  server.mem = await service.get('/api/monitor/server/mem')
}

const refreshJvmInfo = async () => {
  server.jvm = await service.get('/api/monitor/server/jvm')
}

const refreshSysInfo = async () => {
  server.sys = await service.get('/api/monitor/server/sys')
}

const refreshDiskInfo = async () => {
  server.disks = (await service.get('/api/monitor/server/disk')) || []
}

// 环上放综合占用率,剩下的字段挂在右侧小指标里
const gauges = computed(() => [
  {
    key: 'cpu',
    icon: Cpu,
    title: 'CPU',
    ringLabel: '总使用率',
    pct: clip(server.cpu.total),
    refresh: refreshCpuInfo,
    note: server.cpu.cpuModel,
    rows: [
      { label: '核心数', value: server.cpu.cpuNum },
      { label: '用户使用率', value: `${round(server.cpu.used)}%` },
      { label: '系统使用率', value: `${round(server.cpu.sys)}%` },
      { label: '当前等待率', value: `${round(server.cpu.wait)}%` },
      { label: '当前空闲率', value: `${round(server.cpu.free)}%` },
    ],
  },
  {
    key: 'mem',
    icon: Odometer,
    title: '系统内存',
    ringLabel: '使用率',
    pct: clip(server.mem.usage),
    refresh: refreshMemInfo,
    note: `已用 ${server.mem.used} GB / 共 ${server.mem.total} GB`,
    rows: [
      { label: '内存总量', value: `${server.mem.total} GB` },
      { label: '已用内存', value: `${server.mem.used} GB` },
      { label: '剩余内存', value: `${server.mem.free} GB` },
    ],
  },
  {
    key: 'jvm',
    icon: Coffee,
    title: 'JVM 内存',
    ringLabel: '使用率',
    pct: clip(server.jvm.usage),
    refresh: refreshJvmInfo,
    note: `已用 ${server.jvm.used} GB / 峰值 ${server.jvm.max} GB`,
    rows: [
      { label: '最大可用内存', value: `${server.jvm.max} GB` },
      { label: '总内存', value: `${server.jvm.total} GB` },
      { label: '已用内存', value: `${server.jvm.used} GB` },
      { label: '空闲内存', value: `${server.jvm.free} GB` },
    ],
  },
])

const getServerInfo = async () => {
  loading.value = true
  try {
    const res = await service.get('/api/monitor/server/info')
    Object.assign(server, res)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  getServerInfo()
})
</script>

<style scoped>
.monitor-server {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 8px;
  min-height: 100%;
}

.gauge-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 16px;
}

/* 系统信息与磁盘信息一列一份,窄屏自动折行 */
.server-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(460px, 1fr));
  gap: 16px;
  align-items: start;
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

/* 有 note 时刷新按钮不能再靠 auto margin 顶到最右 */
.panel-refresh {
  margin-left: 8px;
}

.gauge-body {
  display: flex;
  align-items: center;
  gap: 18px;
}

/* 环用 conic-gradient 画,颜色走变量,免得写死色值丢暗色模式 */
.ring {
  --pct: 0;
  --ring-color: var(--brand);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 110px;
  height: 110px;
  flex: none;
  border-radius: 50%;
  background: conic-gradient(var(--ring-color) calc(var(--pct) * 1%), var(--bg-soft) 0);
}

.ring.is-warning {
  --ring-color: var(--el-color-warning);
}

.ring.is-danger {
  --ring-color: var(--el-color-danger);
}

.ring-hole {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 86px;
  height: 86px;
  border-radius: 50%;
  background: var(--bg-card);
}

.ring-value {
  font-size: calc(var(--font-size-base, 14px) + 8px);
  font-weight: 700;
  line-height: 1.1;
  color: var(--text-1);
}

.ring-label {
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-3);
}

.mini-list {
  flex: 1;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.mini-list li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  padding: 5px 0;
  font-size: 13px;
  border-bottom: 1px dashed var(--border);
}

.mini-list li:last-child {
  border-bottom: none;
}

.mini-list span {
  color: var(--text-2);
  white-space: nowrap;
}

.mini-list b {
  color: var(--text-1);
  font-weight: 600;
}

.gauge-note {
  margin: 0;
  font-size: 12px;
  color: var(--text-3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.args {
  font-family: Consolas, Monaco, monospace;
  font-size: 12px;
  color: var(--text-2);
  word-break: break-all;
}

.disk-usage {
  display: flex;
  align-items: center;
  gap: 8px;
}

.disk-track {
  flex: 1;
  min-width: 0;
  height: 8px;
  border-radius: 999px;
  background: var(--bg-soft);
  overflow: hidden;
}

.disk-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--brand);
  transition: width 0.4s;
}

.disk-fill.is-warning {
  background: var(--el-color-warning);
}

.disk-fill.is-danger {
  background: var(--el-color-danger);
}

.disk-value {
  min-width: 40px;
  text-align: right;
  font-size: 13px;
  color: var(--text-2);
}

:deep(.el-descriptions__label) {
  width: 110px;
  font-size: 13px;
  color: var(--text-2);
}

:deep(.el-descriptions__content) {
  font-size: 13px;
  color: var(--text-1);
}
</style>
