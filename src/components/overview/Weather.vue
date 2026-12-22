<template>
  <el-popover v-model:visible="panelVisible" placement="bottom-end" trigger="click" :width="290">
    <template #reference>
      <div class="weather-chip" title="点击查看明细与切换城市">
        <el-icon class="weather-icon">
          <component :is="weather ? weather.icon : Cloudy" />
        </el-icon>
        <span class="weather-temp">{{ chipTemp }}</span>
        <span class="weather-text">
          <span class="weather-desc">{{ chipDesc }}</span>
          <span class="weather-city">{{ weather ? weather.city : '' }}</span>
        </span>
      </div>
    </template>

    <div v-if="weather" class="panel-detail">
      <div class="detail-main">
        <el-icon class="detail-icon">
          <component :is="weather.icon" />
        </el-icon>
        <span class="detail-temp">{{ weather.temp }}°C</span>
        <span class="detail-meta">
          <span>{{ weather.desc }}</span>
          <span>{{ weather.city }}</span>
        </span>
      </div>
      <ul class="detail-list">
        <li>
          <span>体感</span>
          <b>{{ weather.feels }}°C</b>
        </li>
        <li>
          <span>湿度</span>
          <b>{{ weather.humidity }}%</b>
        </li>
        <li>
          <span>风速</span>
          <b>{{ weather.wind }} km/h</b>
        </li>
      </ul>
    </div>
    <p v-else class="panel-error">
      {{ loading ? '正在获取天气…' : '天气获取失败,请重试或换城市' }}
    </p>

    <div class="panel-actions">
      <el-button size="small" :loading="loading" @click="fetchNow">
        <el-icon><Refresh /></el-icon>刷新
      </el-button>
      <el-button size="small" @click="relocate">
        <el-icon><Aim /></el-icon>重新定位
      </el-button>
    </div>

    <el-input
      v-model="keyword"
      size="small"
      class="city-input"
      placeholder="输入城市名,如 杭州"
      clearable
    >
      <template #prefix>
        <el-icon><Search /></el-icon>
      </template>
    </el-input>
    <div v-if="cities.length" class="city-list">
      <button v-for="item in cities" :key="item.id" class="city-item" @click="choose(item)">
        <span class="city-name">{{ item.name }}</span>
        <span class="city-region">{{ item.region }}</span>
      </button>
    </div>
  </el-popover>
</template>

<style scoped>
/* 首页 hero 是品牌渐变底,这块跟 Dashboard 徽章同一套半透明写法 */
.weather-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 16px;
  border-radius: var(--radius-lg);
  background: rgba(255, 255, 255, 0.18);
  color: #fff;
  cursor: pointer;
  backdrop-filter: blur(6px);
  transition: background-color 0.2s;
}

.weather-chip:hover {
  background: rgba(255, 255, 255, 0.28);
}

.weather-icon {
  font-size: 26px;
}

.weather-temp {
  font-size: 22px;
  font-weight: 800;
  line-height: 1;
}

.weather-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
  line-height: 1.3;
  opacity: 0.92;
}

.weather-city {
  opacity: 0.8;
}

.panel-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-main {
  display: flex;
  align-items: center;
  gap: 10px;
}

.detail-icon {
  font-size: 34px;
  color: var(--brand);
}

.detail-temp {
  font-size: 26px;
  font-weight: 800;
  color: var(--text-1);
}

.detail-meta {
  display: flex;
  flex-direction: column;
  margin-left: auto;
  font-size: 12px;
  color: var(--text-3);
  text-align: right;
}

.detail-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.detail-list li {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  background: var(--bg-soft);
}

.detail-list span {
  font-size: 12px;
  color: var(--text-3);
}

.detail-list b {
  font-size: 13px;
  color: var(--text-1);
  font-weight: 600;
}

.panel-error {
  padding: 8px 0;
  font-size: 13px;
  color: var(--text-3);
}

.panel-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.city-input {
  margin-top: 10px;
}

.city-list {
  margin-top: 6px;
  max-height: 180px;
  overflow-y: auto;
}

.city-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 6px 10px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-1);
  font-family: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.city-item:hover {
  background: var(--brand-soft);
  color: var(--brand);
}

.city-region {
  font-size: 12px;
  color: var(--text-3);
}

html.compact .weather-chip {
  padding: 6px 12px;
}

html.compact .weather-temp {
  font-size: 18px;
}
</style>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Aim,
  Cloudy,
  Lightning,
  MostlyCloudy,
  PartlyCloudy,
  Refresh,
  Search,
  Sunny,
  Umbrella,
} from '@element-plus/icons-vue'

// 天气全部走免密钥的公开接口,用原生 fetch,不套 service(拦截器会按业务码解包)
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const REVERSE_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client'
const CITY_KEY = 'weather-city'
const REFRESH_MS = 30 * 60 * 1000
const LOCATE_MS = 5000
// 没拿到定位和城市缓存时的兜底
const DEFAULT_CITY = { name: '北京', latitude: 39.9042, longitude: 116.4074 }

// Open-Meteo 的 weather_code 用的是 WMO 编码
const CODE_TEXT = {
  0: '晴',
  1: '基本晴',
  2: '局部多云',
  3: '阴',
  45: '雾',
  48: '雾凇',
  51: '毛毛雨',
  53: '毛毛雨',
  55: '毛毛雨',
  56: '冻毛毛雨',
  57: '冻毛毛雨',
  61: '小雨',
  63: '中雨',
  65: '大雨',
  66: '冻雨',
  67: '冻雨',
  71: '小雪',
  73: '中雪',
  75: '大雪',
  77: '雪粒',
  80: '阵雨',
  81: '阵雨',
  82: '强阵雨',
  85: '阵雪',
  86: '阵雪',
  95: '雷阵雨',
  96: '雷阵雨伴冰雹',
  99: '雷阵雨伴冰雹',
}
const RAIN_CODES = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]
const SNOW_CODES = [71, 73, 75, 77, 85, 86]
// 图标库里没有雪花,雪用多云凑一下,靠文字区分
const iconOf = (code) => {
  if (code === 0 || code === 1) return Sunny
  if (code === 2) return PartlyCloudy
  if (code === 3 || code === 45 || code === 48 || SNOW_CODES.includes(code)) return Cloudy
  if ([95, 96, 99].includes(code)) return Lightning
  if (RAIN_CODES.includes(code)) return Umbrella
  return MostlyCloudy
}

const weather = ref(null)
const loading = ref(false)
const panelVisible = ref(false)
const keyword = ref('')
const cities = ref([])
const city = ref(null)

const chipTemp = computed(() => {
  if (loading.value && !weather.value) return '--°'
  return weather.value ? `${weather.value.temp}°` : '不可用'
})
const chipDesc = computed(() => {
  if (weather.value) return weather.value.desc
  return loading.value ? '正在获取天气' : '点击重试'
})

const readCity = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(CITY_KEY) || 'null')
    if (
      typeof saved?.name === 'string' &&
      Number.isFinite(saved.latitude) &&
      Number.isFinite(saved.longitude)
    ) {
      return saved
    }
  } catch {
    // 缓存不可用就退回定位流程
  }
  return null
}

const fetchWeather = async (target) => {
  if (!target) return
  loading.value = true
  try {
    const params = new URLSearchParams({
      latitude: target.latitude,
      longitude: target.longitude,
      current:
        'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m',
      timezone: 'auto',
    })
    const response = await fetch(`${FORECAST_URL}?${params}`)
    if (!response.ok) throw new Error(`天气接口 ${response.status}`)
    const current = (await response.json()).current
    weather.value = {
      city: target.name,
      temp: Math.round(current.temperature_2m),
      feels: Math.round(current.apparent_temperature),
      humidity: current.relative_humidity_2m,
      wind: Math.round(current.wind_speed_10m),
      desc: CODE_TEXT[current.weather_code] ?? '未知',
      icon: iconOf(current.weather_code),
    }
    city.value = target
  } catch (error) {
    weather.value = null
    console.error('天气获取失败:', error)
  } finally {
    loading.value = false
  }
}

const locate = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('浏览器不支持定位'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      reject,
      { timeout: LOCATE_MS, maximumAge: REFRESH_MS },
    )
  })

// 定位只给经纬度,城市名要另外反查;拿不到就退到时区名,再不行显示当前地区,别把经纬度摊给用户看
const resolveName = async (point) => {
  try {
    const params = new URLSearchParams({
      latitude: point.latitude,
      longitude: point.longitude,
      localityLanguage: 'zh',
    })
    const data = await (await fetch(`${REVERSE_URL}?${params}`)).json()
    if (data.city || data.locality || data.principalSubdivision) {
      return data.city || data.locality || data.principalSubdivision
    }
  } catch {
    // 反查失败继续走时区兜底
  }
  try {
    const params = new URLSearchParams({
      latitude: point.latitude,
      longitude: point.longitude,
      timezone: 'auto',
    })
    const data = await (await fetch(`${FORECAST_URL}?${params}&current=temperature_2m`)).json()
    return (
      String(data.timezone ?? '')
        .split('/')
        .pop()
        ?.replace(/_/g, ' ') || ''
    )
  } catch {
    return ''
  }
}

const locateAndFetch = async () => {
  const point = await locate().catch(() => null)
  if (!point) return false
  await fetchWeather({ ...point, name: (await resolveName(point)) || '当前地区' })
  return true
}

const relocate = async () => {
  // 手动定位优先于已存城市,否则点了没反应
  localStorage.removeItem(CITY_KEY)
  if (!(await locateAndFetch())) ElMessage.warning('定位失败或被拒绝,可以直接搜索城市')
}

const fetchNow = () => fetchWeather(city.value || readCity() || DEFAULT_CITY)

const searchCity = async () => {
  const name = keyword.value.trim()
  if (!name) {
    cities.value = []
    return
  }
  try {
    const params = new URLSearchParams({ name, count: '8', language: 'zh', format: 'json' })
    const data = await (await fetch(`${GEOCODING_URL}?${params}`)).json()
    cities.value = (data.results || []).map((item) => ({
      id: item.id,
      name: item.name,
      latitude: item.latitude,
      longitude: item.longitude,
      region: [item.admin1, item.country].filter(Boolean).join(' · '),
    }))
  } catch {
    cities.value = []
  }
}

const choose = async (target) => {
  const { name, latitude, longitude } = target
  try {
    localStorage.setItem(CITY_KEY, JSON.stringify({ name, latitude, longitude }))
  } catch {
    // 存不下只影响下次进来还要重选
  }
  keyword.value = ''
  cities.value = []
  panelVisible.value = false
  await fetchWeather({ name, latitude, longitude })
}

let searchTimer = null
let refreshTimer = null

watch(keyword, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(searchCity, 300)
})

onMounted(async () => {
  // 已选过的城市优先,免得每次都弹定位授权
  if (!readCity()) await locateAndFetch()
  if (!weather.value) await fetchWeather(readCity() || DEFAULT_CITY)
  refreshTimer = setInterval(() => fetchWeather(city.value), REFRESH_MS)
})

onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  clearInterval(refreshTimer)
})
</script>
