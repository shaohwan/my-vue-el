// 菜单 index 与路由路径的换算。侧栏渲染、一键展开收起、菜单搜索都要用,
// 集中一份,避免同一个菜单算出两个 index 导致 el-menu 的 open/close 对不上
export const getMenuPath = (url) =>
  url?.trim() ? (url.startsWith('/') ? url : `/${url}`) : '/home'

// 分组菜单没有 url,用 id 兜底,保证 index 唯一
export const getMenuIndex = (menu) =>
  menu.url?.trim() ? getMenuPath(menu.url) : `group-${menu.id || menu.name || 'unknown'}`

// 收集所有带子菜单的节点 index,深度优先,给一键展开/收起用
export const collectSubMenuIndexes = (menus = []) =>
  menus.flatMap((menu) => {
    if (menu.type !== 0 || !menu.children?.length) return []
    return [getMenuIndex(menu), ...collectSubMenuIndexes(menu.children)]
  })
