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
// 登录页固定用这套默认值,不跟随任何用户的偏好
export const DEFAULT_SETTINGS = DEFAULTS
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

// 偏好按登录人分开缓存:共用一份设备级缓存会让下一个人先被套上前一个人的主题
const currentUsername = () =>
  localStorage.getItem('username') || sessionStorage.getItem('username') || ''
const storageKey = (username) => `${STORAGE_KEY}:${username || 'guest'}`

export const loadSettings = (username = currentUsername()) => {
  const settings = { ...DEFAULTS }
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(username)) || '{}') || {}
    Object.keys(VALIDATORS).forEach((key) => {
      if (VALIDATORS[key](parsed[key])) settings[key] = parsed[key]
    })
  } catch {
    // 解析失败时整体回退默认值
  }
  return settings
}

const saveSettings = (settings, username = currentUsername()) => {
  try {
    localStorage.setItem(storageKey(username), JSON.stringify(settings))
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
  // synced 不属于 DEFAULTS,snapshot 不会把它落盘或推给后端
  state: () => ({ ...loadSettings(), synced: false }),
  actions: {
    // 换人登录时先把这个人在本机的缓存就位,进系统时就不会再跳一次主题
    switchUser(username) {
      Object.assign(this, loadSettings(username))
      saveSettings(snapshot(this), username)
    },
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
      if (this.synced) return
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
      } finally {
        this.synced = true
      }
    },
    // 只负责存数据,配色由 App.vue 按路由统一应用,避免登录页被个人偏好刷一下
    persist({ toServer = true } = {}) {
      const settings = snapshot(this)
      saveSettings(settings)
      if (toServer) scheduleServerSave(settings)
    },
  },
})
