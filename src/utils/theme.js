const DARK_MEDIA = '(prefers-color-scheme: dark)'
// 暗色下的混色基色,对齐 Element Plus 的暗色背景
const DARK_BASE = '#141414'
// 圆角三档,md 为默认
const RADIUS = {
  sm: {
    '--radius-sm': '4px',
    '--radius': '6px',
    '--radius-lg': '10px',
    '--el-border-radius-base': '6px',
    '--el-border-radius-small': '4px',
    '--el-border-radius-round': '12px',
  },
  md: {
    '--radius-sm': '6px',
    '--radius': '10px',
    '--radius-lg': '14px',
    '--el-border-radius-base': '8px',
    '--el-border-radius-small': '6px',
    '--el-border-radius-round': '16px',
  },
  lg: {
    '--radius-sm': '8px',
    '--radius': '14px',
    '--radius-lg': '20px',
    '--el-border-radius-base': '12px',
    '--el-border-radius-small': '10px',
    '--el-border-radius-round': '20px',
  },
}
const FONT_SIZE = { sm: '13px', md: '14px', lg: '16px' }

const setVars = (vars) => {
  const root = document.documentElement
  Object.entries(vars).forEach(([name, value]) => root.style.setProperty(name, value))
}

export const isSystemDark = () => window.matchMedia(DARK_MEDIA).matches

// 品牌色写进 html 的 inline style,优先级高于 :root 与 html.dark 规则,亮暗共用一套逻辑
export const setBrand = (color, isDark = false) => {
  const root = document.documentElement
  const tint = isDark ? DARK_BASE : '#fff'

  root.style.setProperty('--brand', color)
  root.style.setProperty('--brand-strong', `color-mix(in srgb, ${color} 80%, black)`)
  root.style.setProperty(
    '--brand-soft',
    `color-mix(in srgb, ${color} ${isDark ? 20 : 10}%, ${tint})`,
  )
  root.style.setProperty(
    '--brand-border',
    `color-mix(in srgb, ${color} ${isDark ? 45 : 35}%, ${tint})`,
  )

  root.style.setProperty('--el-color-primary', color)
  ;[3, 5, 7, 8, 9].forEach((level) => {
    root.style.setProperty(
      `--el-color-primary-light-${level}`,
      `color-mix(in srgb, ${color} ${100 - level * 10}%, ${tint})`,
    )
  })
  root.style.setProperty('--el-color-primary-dark-2', `color-mix(in srgb, ${color} 80%, black)`)
}

export const applyTheme = (settings) => {
  const { themeMode, primaryColor, radius, fontSize, compact } = settings
  const root = document.documentElement
  const isDark = themeMode === 'dark' || (themeMode === 'auto' && isSystemDark())
  const size = FONT_SIZE[fontSize] ?? FONT_SIZE.md

  root.classList.toggle('dark', isDark)
  root.classList.toggle('compact', !!compact)
  setBrand(primaryColor, isDark)
  setVars(RADIUS[radius] ?? RADIUS.md)
  root.style.setProperty('--font-size-base', size)
  root.style.setProperty('--el-font-size-base', size)
  return isDark
}

// 系统主题变化时回调,由调用方决定是否重算(仅 auto 模式需要)
export const watchSystemTheme = (onChange) => {
  const media = window.matchMedia(DARK_MEDIA)
  const handler = () => onChange()
  media.addEventListener('change', handler)
  return () => media.removeEventListener('change', handler)
}
