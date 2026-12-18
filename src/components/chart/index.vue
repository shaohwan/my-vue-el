<template>
  <div class="dashboard-container">
    <div class="chart-grid">
      <section v-for="(chart, index) in charts" :key="chart.id" class="chart-card">
        <header class="chart-head">
          <el-icon class="chart-icon"><Histogram /></el-icon>
          <span class="chart-title">{{ chartData[index]?.title || chart.title }}</span>
        </header>
        <div v-if="hasData(index)" class="chart-body">
          <v-chart :option="chartOptions[index]" autoresize />
        </div>
        <!-- 加载中和没数据要分开,不然接口挂了也一直转圈 -->
        <div v-else class="chart-empty">
          <span>{{ loading[index] ? '加载中...' : '暂无数据' }}</span>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.dashboard-container {
  /* 字号跟随主题档位,与首页卡片保持同一套推算 */
  --fs-lg: calc(var(--font-size-base, 14px) + 1px);
  padding: 8px;
  min-height: 100%;
}

/* 两列自适应,窄屏自动折成单列 */
.chart-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(420px, 1fr));
  gap: 16px;
}

.chart-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  padding: 16px 18px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--bg-card);
  box-shadow: var(--shadow-sm);
}

.chart-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.chart-icon {
  color: var(--brand);
  font-size: calc(var(--font-size-base, 14px) + 4px);
}

.chart-title {
  font-size: var(--fs-lg);
  font-weight: 700;
  color: var(--text-1);
}

.chart-body {
  height: 320px;
  width: 100%;
}

.chart-body :deep(.echarts) {
  width: 100% !important;
  height: 100% !important;
}

.chart-empty {
  height: 320px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-2);
  font-size: 14px;
}
</style>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { ElIcon } from 'element-plus'
import { Histogram } from '@element-plus/icons-vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, GaugeChart, LineChart, PieChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import service from '@/utils/request'
import { useSettingStore } from '@/stores/setting'

use([
  CanvasRenderer,
  BarChart,
  GaugeChart,
  LineChart,
  PieChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
])

// 编号与后端 ChartController 的 switch 对应,顺序即卡片顺序
const charts = [
  { id: 1, title: '每日系统操作类型统计', stack: true },
  { id: 2, title: '每日用户登录统计' },
  { id: 3, title: '模块操作次数 TOP10' },
  { id: 4, title: '模块耗时 TOP10' },
  { id: 5, title: '登录来源地区 TOP10' },
  { id: 6, title: '登录时段分布' },
  { id: 7, title: '机构人员分布' },
  { id: 8, title: '近 12 个月新增用户' },
  { id: 9, title: '存储平台文件数量与体积' },
  { id: 10, title: '定时任务执行成功率' },
  { id: 11, title: '近 14 天任务执行结果', stack: true },
  { id: 12, title: '用户性别构成' },
]

const chartData = ref(charts.map(() => null))
const chartOptions = ref(charts.map(() => ({})))
const loading = ref(charts.map(() => true))
const settingStore = useSettingStore()

// ECharts 画布不认 CSS 变量,需在运行时把语义色解析成具体色值
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

// 主题色之外的补充色,饼图分片多时按顺序取
const PALETTE = [
  '#66BB6A',
  '#FFA726',
  '#EF5350',
  '#AB47BC',
  '#26C6DA',
  '#5C6BC0',
  '#FFB74D',
  '#4DB6AC',
  '#E57373',
]

let mediaQuery = null

// 主题变化后重算配色,否则画布仍用旧色值
const refreshOptions = () => {
  chartData.value.forEach((item, index) => {
    if (item) updateChart(index)
  })
}

const handleSystemTheme = () => {
  if (settingStore.themeMode === 'auto') refreshOptions()
}

watch(() => [settingStore.themeMode, settingStore.primaryColor], refreshOptions)

const fetchChartData = async (index) => {
  loading.value[index] = true
  try {
    const response = await service.get('/api/chart', { params: { chartId: charts[index].id } })
    chartData.value[index] = {
      title: response.title || '',
      chartType: response.chartType || response.type || 'bar',
      labels: response.labels || [],
      series: response.series || [],
    }
    updateChart(index)
  } catch {
    // 卡片各自失败就各自空着,别影响其它图
    chartData.value[index] = null
  } finally {
    loading.value[index] = false
  }
}

const hasData = (index) => {
  const data = chartData.value[index]
  return !!data?.labels?.length && !!data.series?.some((item) => item.data?.length)
}

const updateChart = (index) => {
  if (!hasData(index)) {
    chartOptions.value[index] = {}
    return
  }
  chartOptions.value[index] = buildOption(chartData.value[index], charts[index])
}

const buildOption = (data, chart) => {
  const textColor = cssVar('--text-1') || '#1f2329'
  const lineColor = cssVar('--border-strong') || '#e3e7ef'
  // 首位用主题色,换主题色后柱线会跟着走
  const palette = [cssVar('--brand') || '#42a5f5', ...PALETTE]
  const { chartType, labels, series } = data

  if (chartType === 'gauge') return gaugeOption(series, palette, textColor, lineColor)
  if (chartType === 'pie' || chartType === 'rose') {
    return pieOption(labels, series, chartType, palette, textColor)
  }
  return axisOption(labels, series, chartType, chart, palette, textColor, lineColor)
}

const gaugeOption = (series, palette, textColor, lineColor) => ({
  series: [
    {
      type: 'gauge',
      min: 0,
      max: 100,
      radius: '86%',
      center: ['50%', '54%'],
      startAngle: 220,
      endAngle: -40,
      // 卡片不宽,指针和刻度省掉,只留进度环和中心数值
      progress: { show: true, width: 16, roundCap: true, itemStyle: { color: palette[0] } },
      axisLine: { lineStyle: { width: 16, color: [[1, lineColor]] } },
      pointer: { show: false },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      anchor: { show: false },
      title: { show: false },
      detail: {
        valueAnimation: true,
        formatter: '{value}%',
        offsetCenter: [0, 0],
        fontSize: 30,
        fontWeight: 700,
        color: textColor,
      },
      data: [{ value: series[0]?.data?.[0] ?? 0 }],
    },
  ],
})

const pieOption = (labels, series, chartType, palette, textColor) => {
  const isRose = chartType === 'rose'
  const data = (series[0]?.data || []).map((value, i) => ({
    value,
    name: labels[i],
    itemStyle: { color: palette[i % palette.length] },
  }))

  return {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: {
      bottom: 0,
      type: 'scroll',
      textStyle: { color: textColor, fontSize: 12 },
    },
    series: [
      {
        type: 'pie',
        // 玫瑰图内圈要留小,不然面积差异看不出来
        radius: isRose ? ['16%', '74%'] : ['42%', '68%'],
        center: ['50%', '45%'],
        roseType: isRose ? 'area' : undefined,
        avoidLabelOverlap: true,
        itemStyle: { borderWidth: 0, borderRadius: 6 },
        // 分片标签容易压字,名称统一交给图例和 tooltip
        label: { show: false },
        labelLine: { show: false },
        emphasis: { scale: true, scaleSize: 6 },
        data,
      },
    ],
  }
}

const axisOption = (labels, series, chartType, chart, palette, textColor, lineColor) => {
  const horizontal = chartType === 'barH'
  const combo = chartType === 'combo'
  const defaultType = horizontal || combo ? 'bar' : chartType
  const dense = !horizontal && labels.length > 15
  const stacked = !!chart.stack && !combo

  const categoryAxis = {
    type: 'category',
    data: labels,
    boundaryGap: defaultType === 'bar',
    // 排行榜取反后第一名才在最上面
    ...(horizontal ? { inverse: true } : {}),
    axisTick: { show: false },
    axisLine: { lineStyle: { color: lineColor } },
    axisLabel: {
      color: textColor,
      fontSize: 11,
      rotate: dense ? 30 : 0,
      hideOverlap: true,
      interval: dense ? 'auto' : 0,
    },
  }

  const valueAxis = {
    type: 'value',
    axisTick: { show: false },
    axisLine: { show: false },
    axisLabel: { color: textColor, fontSize: 11 },
    splitLine: { lineStyle: { type: 'dashed', color: lineColor } },
  }

  const seriesOption = series.map((item, i) => {
    const type = item.type || defaultType
    const color = palette[i % palette.length]
    return {
      name: item.name,
      type,
      data: item.data,
      ...(combo ? { yAxisIndex: item.yAxisIndex ?? 0 } : {}),
      ...(stacked ? { stack: 'total' } : {}),
      ...(type === 'bar'
        ? {
            barMaxWidth: 26,
            // 堆叠段之间再圆角会断开,只有独立柱才倒角
            itemStyle: { color, borderWidth: 0, borderRadius: stacked || combo ? 0 : 4 },
          }
        : {
            smooth: true,
            symbol: 'circle',
            symbolSize: 6,
            lineStyle: { width: 2, color },
            itemStyle: { color, borderWidth: 0 },
            // 组合图的线压在柱上,铺面积会挡住柱子
            ...(chartType === 'line' ? { areaStyle: { color, opacity: 0.14 } } : {}),
          }),
    }
  })

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: defaultType === 'line' ? 'line' : 'shadow' },
    },
    legend: {
      show: series.length > 1,
      top: 6,
      textStyle: { color: textColor, fontSize: 12 },
    },
    grid: {
      top: series.length > 1 ? 46 : 22,
      bottom: horizontal ? 12 : 24,
      left: 12,
      right: 20,
      containLabel: true,
    },
    series: seriesOption,
    // 横向条形图的类目轴挂在 Y 轴上
    ...(horizontal
      ? { xAxis: valueAxis, yAxis: categoryAxis }
      : {
          xAxis: categoryAxis,
          yAxis: combo ? [valueAxis, { ...valueAxis, splitLine: { show: false } }] : valueAxis,
        }),
  }
}

onMounted(() => {
  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  mediaQuery.addEventListener('change', handleSystemTheme)
  charts.forEach((chart, index) => fetchChartData(index))
})

onBeforeUnmount(() => mediaQuery?.removeEventListener('change', handleSystemTheme))
</script>
