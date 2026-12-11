import { defineStore } from 'pinia'
import { applyTheme } from '@/utils/theme'
import service from '@/utils/request'

const STORAGE_KEY = 'app-settings'
const DEFAULTS = {
  themeMode: 'light',
  primaryColor: '#6366f1',
  radius: 'md',
  fontSize: 'md',
  compact: false,
  asideCollapsed: false,
  showTabs: true,
  showBreadcrumb: true,
  showFooter: true,
}
const THEME_MODES = ['light', 'dark', 'auto']
const SIZES = ['sm', 'md', 'lg']
const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const isBoolean = (value) => typeof value === 'boolean'

const VALIDATORS = {
  themeMode: (value) => THEME_MODES.includes(value),
  primaryColor: (value) => HEX_COLOR.test(value),
  radius: (value) => SIZES.includes(value),
  fontSize: (value) => SIZES.includes(value),
  compact: isBoolean,
  asideCollapsed: isBoolean,
  showTabs: isBoolean,
  showBreadcrumb: isBoolean,
  showFooter: isBoolean,
}

export const loadSettings = () => {
  const settings = { ...DEFAULTS }
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}
    Object.keys(VALIDATORS).forEach((key) => {
      if (VALIDATORS[key](parsed[key])) settings[key] = parsed[key]
    })
  } catch {
    // 解析失败时整体回退默认值
  }
  return settings
}

const saveSettings = (settings) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // 存储不可用时只影响持久化,不影响本次生效
  }
}

const snapshot = (state) =>
  Object.fromEntries(Object.keys(DEFAULTS).map((key) => [key, state[key]]))

const SAVE_DELAY = 500
let saveTimer = null

const hasToken = () =>
  !!(localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken'))

// 防抖写后端;未登录或失败时静默,本地值仍然生效
const scheduleServerSave = (settings) => {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    if (!hasToken()) return
    service.put('/api/user/settings', { settings: JSON.stringify(settings) }).catch(() => {})
  }, SAVE_DELAY)
}

// 供 main.js 在 mount 前同步调用,避免暗色首屏白闪
export const initSettings = () => {
  const settings = loadSettings()
  applyTheme(settings)
  return settings
}

export const useSettingStore = defineStore('setting', {
  state: () => loadSettings(),
  actions: {
    // 统一入口:只接受通过校验的字段,改完立即落盘并生效
    update(patch) {
      Object.entries(patch).forEach(([key, value]) => {
        if (VALIDATORS[key]?.(value)) this[key] = value
      })
      this.persist()
    },
    reset() {
      Object.assign(this, DEFAULTS)
      this.persist()
    },
    // 后端为准:登录后拉一次覆盖本地,后端没有记录时把本地值推上去
    async syncFromServer() {
      try {
        const raw = await service.get('/api/user/settings')
        if (!raw) {
          this.persist()
          return
        }
        const parsed = JSON.parse(raw)
        Object.keys(VALIDATORS).forEach((key) => {
          if (VALIDATORS[key](parsed?.[key])) this[key] = parsed[key]
        })
        this.persist({ toServer: false })
      } catch {
        // 拉取失败保留本地设置
      }
    },
    persist({ toServer = true } = {}) {
      const settings = snapshot(this)
      saveSettings(settings)
      applyTheme(settings)
      if (toServer) scheduleServerSave(settings)
    },
  },
})
