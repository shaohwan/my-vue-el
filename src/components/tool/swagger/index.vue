<template>
  <div class="api-docs">
    <!-- 顶栏:标题 + 搜索 + 入口 -->
    <div class="docs-head">
      <div class="head-left">
        <h2 class="head-title">接口文档</h2>
        <span class="head-sub">
          {{ meta.title || 'OpenAPI' }}
          <em v-if="meta.version">· {{ meta.version }}</em>
          <em v-if="total">· {{ total }} 个接口</em>
        </span>
      </div>
      <div class="head-right">
        <el-input
          v-model="keyword"
          placeholder="搜索路径 / 方法名"
          clearable
          :prefix-icon="Search"
          class="head-search"
        />
        <el-button :icon="Refresh" :loading="loading" circle @click="loadSpec" />
        <el-button :icon="TopRight" @click="openNative">原生 Swagger UI</el-button>
      </div>
    </div>

    <!-- 方法统计,点击即筛选 -->
    <div class="method-bar">
      <button
        v-for="item in methodStats"
        :key="item.method"
        class="method-chip"
        :class="[item.method.toLowerCase(), { active: methodFilter === item.method }]"
        @click="toggleMethod(item.method)"
      >
        <span class="chip-num">{{ item.count }}</span>
        <span class="chip-name">{{ item.method }}</span>
      </button>
      <span class="method-tip" v-if="methodFilter">已筛选,再点一次取消</span>
    </div>

    <div v-loading="loading" class="docs-body">
      <!-- 左侧:按路径首段分组 -->
      <aside class="docs-nav">
        <div v-for="group in groups" :key="group.name" class="nav-group">
          <div class="group-head">
            <span class="group-name">{{ group.name }}</span>
            <span class="group-count">{{ group.items.length }}</span>
          </div>
          <button
            v-for="op in group.items"
            :key="op.key"
            class="nav-item"
            :class="{ active: selected?.key === op.key }"
            @click="pick(op)"
          >
            <span class="tag-method" :class="op.method.toLowerCase()">{{ op.method }}</span>
            <span class="nav-text">
              <span class="nav-op">{{ op.title }}</span>
              <span class="nav-path">{{ op.shortPath }}</span>
            </span>
          </button>
        </div>
        <el-empty v-if="!groups.length && !loading" description="没有匹配的接口" :image-size="70" />
      </aside>

      <!-- 右侧:接口详情与调试 -->
      <section class="docs-detail">
        <div v-if="!selected" class="detail-empty">
          <el-icon class="empty-icon"><Document /></el-icon>
          <p>从左侧选择一个接口查看参数与调试</p>
        </div>

        <template v-else>
          <div class="detail-title">
            <span class="tag-method lg" :class="selected.method.toLowerCase()">{{
              selected.method
            }}</span>
            <code class="detail-path">{{ selected.path }}</code>
            <span class="detail-op">{{ selected.operationId }}</span>
          </div>
          <p v-if="selected.summary" class="detail-desc">{{ selected.summary }}</p>

          <!-- 请求参数 -->
          <div v-if="selected.params.length" class="block">
            <div class="block-title">请求参数</div>
            <table class="api-table">
              <thead>
                <tr>
                  <th>名称</th>
                  <th>位置</th>
                  <th>类型</th>
                  <th>必填</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in selected.params" :key="row.name">
                  <td>
                    <code>{{ row.name }}</code>
                  </td>
                  <td>{{ positionText(row.in) }}</td>
                  <td>{{ row.type }}</td>
                  <td>
                    <span :class="row.required ? 'req-yes' : 'req-no'">
                      {{ row.required ? '是' : '否' }}
                    </span>
                  </td>
                  <td class="cell-desc">{{ row.description || '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- 请求体 -->
          <div v-if="selected.bodyFields.length" class="block">
            <div class="block-title">
              请求体
              <span class="block-sub">{{ selected.bodyType }}</span>
            </div>
            <table class="api-table">
              <thead>
                <tr>
                  <th>字段</th>
                  <th>类型</th>
                  <th>必填</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in selected.bodyFields" :key="row.fullName">
                  <td>
                    <code :style="{ paddingLeft: row.depth * 14 + 'px' }">{{ row.name }}</code>
                  </td>
                  <td>{{ row.type }}</td>
                  <td>
                    <span :class="row.required ? 'req-yes' : 'req-no'">
                      {{ row.required ? '是' : '否' }}
                    </span>
                  </td>
                  <td class="cell-desc">{{ row.description || '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- 响应 -->
          <div v-if="selected.responses.length" class="block">
            <div class="block-title">响应</div>
            <div v-for="res in selected.responses" :key="res.status" class="resp-item">
              <div class="resp-head">
                <span class="status-code" :class="res.status[0] === '2' ? 'ok' : 'bad'">{{
                  res.status
                }}</span>
                <span class="resp-desc">{{ res.description }}</span>
              </div>
              <table v-if="res.fields.length" class="api-table">
                <thead>
                  <tr>
                    <th>字段</th>
                    <th>类型</th>
                    <th>说明</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in res.fields" :key="row.fullName">
                    <td>
                      <code :style="{ paddingLeft: row.depth * 14 + 'px' }">{{ row.name }}</code>
                    </td>
                    <td>{{ row.type }}</td>
                    <td class="cell-desc">{{ row.description || '-' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- 在线调试 -->
          <div class="block debug-block">
            <div class="block-title">
              在线调试
              <span class="block-sub">自动携带当前登录 Token</span>
            </div>

            <div v-if="selected.params.length" class="field-grid">
              <div v-for="param in selected.params" :key="param.name" class="field">
                <label>
                  {{ param.name }}
                  <em v-if="param.required">*</em>
                  <small>{{ positionText(param.in) }} · {{ param.type }}</small>
                </label>
                <el-input
                  v-model="form[param.name]"
                  :placeholder="param.description || '留空则不传'"
                  clearable
                />
              </div>
            </div>

            <div v-if="selected.hasBody" class="field">
              <label>请求体 JSON</label>
              <el-input v-model="form.__body" type="textarea" :rows="8" spellcheck="false" />
            </div>

            <div class="debug-actions">
              <el-button type="primary" :loading="sending" :icon="Promotion" @click="send">
                发送请求
              </el-button>
              <el-button :icon="RefreshLeft" @click="resetForm">重置</el-button>
              <span v-if="result" class="result-meta">
                <span class="status-code" :class="result.ok ? 'ok' : 'bad'">{{
                  result.status
                }}</span>
                <span class="cost">{{ result.cost }} ms</span>
              </span>
            </div>

            <pre v-if="result" class="result-box">{{ result.text }}</pre>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Document,
  Refresh,
  RefreshLeft,
  Promotion,
  Search,
  TopRight,
} from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

const apiBase = import.meta.env.VITE_API_BASE_URL || ''
const METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS']

// controller 上没写 @Tag 时的兜底:按 URL 首段归组并映射中文
const GROUP_NAMES = {
  user: '用户管理',
  auth: '登录认证',
  role: '角色管理',
  post: '岗位管理',
  menu: '菜单权限',
  permission: '菜单权限',
  schedule: '定时任务',
  file: '文件管理',
  attachment: '文件管理',
  log: '日志管理',
  cache: '缓存监控',
  server: '服务监控',
  chart: '数据图表',
  assistant: 'AI 助手',
  ai: 'AI 助手',
}

const authStore = useAuthStore()
const spec = ref(null)
const meta = reactive({ title: '', version: '' })
const keyword = ref('')
const methodFilter = ref('')
const loading = ref(false)
const selected = ref(null)
const form = reactive({})
const sending = ref(false)
const result = ref(null)

// $ref 名称带 «» 等字符时是 URL 编码的,取值前必须解码
const refName = (ref_) =>
  decodeURIComponent(
    String(ref_ || '')
      .split('/')
      .pop(),
  )

const typeOf = (schema) => {
  if (!schema) return '-'
  if (schema.$ref) return refName(schema.$ref)
  if (schema.type === 'array') return `${typeOf(schema.items)}[]`
  if (schema.enum) return schema.enum.join(' | ')
  if (schema.type) return schema.format ? `${schema.type}(${schema.format})` : schema.type
  if (schema.oneOf) return schema.oneOf.map(typeOf).join(' | ')
  if (schema.anyOf) return schema.anyOf.map(typeOf).join(' | ')
  return '-'
}

// 把 schema 摊平成表格行,$ref 最多展开两层,防止自引用死循环
const flatten = (schema, depth = 0, parentRequired = false, prefix = '', seen = new Set()) => {
  if (!schema || depth > 2) return []
  let target = schema
  if (target.$ref) {
    const name = refName(target.$ref)
    if (seen.has(name))
      return [
        {
          name: `${name} …`,
          type: name,
          required: false,
          description: '已省略(循环引用)',
          fullName: prefix + name,
          depth,
        },
      ]
    target = spec.value?.components?.schemas?.[name]
    if (!target) return []
    seen = new Set(seen).add(name)
  }
  if (target.type === 'array' || target.items)
    return flatten(target.items, depth, parentRequired, prefix, seen)

  const props = target.properties || {}
  const required = new Set(target.required || [])
  const rows = []
  for (const [name, sub] of Object.entries(props)) {
    const isReq = required.has(name)
    rows.push({
      name,
      type: typeOf(sub),
      required: isReq,
      description: sub.description || '',
      fullName: prefix + name,
      depth,
    })
    // 对象/数组元素继续下钻
    if (sub.$ref || sub.type === 'object' || sub.items) {
      rows.push(...flatten(sub, depth + 1, isReq, `${prefix}${name}.`, seen))
    }
  }
  return rows
}

const positionText = (where) =>
  ({ path: '路径', query: '查询', header: '请求头', cookie: 'Cookie' })[where] || where

const parseOperation = (path, method, op) => {
  const params = (op.parameters || []).map((p) => ({
    name: p.name,
    in: p.in,
    type: typeOf(p.schema),
    required: !!p.required,
    description: p.description || '',
  }))

  const content = op.requestBody?.content || {}
  const bodyType = Object.keys(content)[0] || ''
  const bodySchema = bodyType ? content[bodyType]?.schema : null
  const bodyFields = flatten(bodySchema)

  const responses = Object.entries(op.responses || {}).map(([status, res]) => {
    const resContent = res.content || {}
    const media = Object.keys(resContent)[0]
    return {
      status,
      description: res.description || '',
      fields: media ? flatten(resContent[media].schema) : [],
    }
  })

  const segments = path.split('/').filter(Boolean)
  const bucket = segments[1] || segments[0] || 'other'
  const summary = op.summary || ''
  const operationId = op.operationId || `${method.toLowerCase()}Path`
  return {
    key: `${method} ${path}`,
    path,
    method,
    operationId,
    summary,
    // 列表标题优先用 @Operation 的中文摘要,没有再退回 operationId
    title: summary || operationId,
    shortPath: path.replace(/^\/api/, ''),
    // 后端已补 @Tag,直接用它分组;旧接口或漏标的仍按 URL 兜底
    group: op.tags?.[0] || GROUP_NAMES[bucket] || bucket,
    params,
    hasBody: !!op.requestBody,
    bodyType,
    bodyFields,
    responses,
  }
}

const operations = computed(() => {
  const paths = spec.value?.paths || {}
  const list = []
  for (const [path, item] of Object.entries(paths)) {
    for (const method of METHODS) {
      if (item[method.toLowerCase()])
        list.push(parseOperation(path, method, item[method.toLowerCase()]))
    }
  }
  return list
})

const total = computed(() => operations.value.length)

const methodStats = computed(() =>
  METHODS.map((method) => ({
    method,
    count: operations.value.filter((o) => o.method === method).length,
  })).filter((item) => item.count > 0),
)

const groups = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  const filtered = operations.value.filter((op) => {
    if (methodFilter.value && op.method !== methodFilter.value) return false
    if (!kw) return true
    return (
      op.path.toLowerCase().includes(kw) ||
      op.operationId.toLowerCase().includes(kw) ||
      op.summary.toLowerCase().includes(kw) ||
      op.group.toLowerCase().includes(kw)
    )
  })
  const map = new Map()
  for (const op of filtered) {
    if (!map.has(op.group)) map.set(op.group, [])
    map.get(op.group).push(op)
  }
  return [...map.entries()].map(([name, items]) => ({ name, items }))
})

const toggleMethod = (method) => {
  methodFilter.value = methodFilter.value === method ? '' : method
}

// 生成调试表单初值,路径参数留空由用户填写
const buildForm = (op) => {
  Object.keys(form).forEach((key) => delete form[key])
  for (const param of op.params) form[param.name] = ''
  if (op.hasBody) {
    form.__body = JSON.stringify(sampleOf(op.bodyFields), null, 2)
  }
  result.value = null
}

// 造一份最小请求体样例:本项目 DTO 普遍没标 required,没必填项时退化为展开全部顶层字段
const sampleOf = (fields) => {
  const top = fields.filter((f) => f.depth === 0)
  const picked = top.filter((f) => f.required)
  const rows = picked.length ? picked : top
  const obj = {}
  for (const field of rows) {
    const type = field.type
    if (type.endsWith('[]')) obj[field.name] = []
    else if (type.startsWith('integer') || type.startsWith('number')) obj[field.name] = 0
    else if (type === 'boolean') obj[field.name] = true
    else if (type === 'object') obj[field.name] = {}
    else obj[field.name] = ''
  }
  return obj
}

const pick = (op) => {
  selected.value = op
  buildForm(op)
}

const resetForm = () => selected.value && buildForm(selected.value)

const loadSpec = async () => {
  loading.value = true
  try {
    // 文档接口返回的是 OpenAPI 原文,不能走 axios 实例(拦截器会按 ApiResponse 结构判错)
    const response = await fetch(`${apiBase}/v3/api-docs`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    spec.value = await response.json()
    meta.title = spec.value?.info?.title || ''
    meta.version = spec.value?.info?.version || ''
    // 默认选中第一个接口,避免进来一片空白
    if (!selected.value && operations.value.length) pick(operations.value[0])
  } catch (error) {
    ElMessage.error(`接口文档加载失败：${error.message}`)
  } finally {
    loading.value = false
  }
}

const openNative = () => window.open(`${apiBase}/swagger-ui/index.html`, '_blank', 'noopener')

const send = async () => {
  const op = selected.value
  if (!op) return
  // 填路径参数
  let url = op.path
  let missing = ''
  for (const param of op.params.filter((p) => p.in === 'path')) {
    if (!form[param.name]) missing = param.name
    url = url.replace(`{${param.name}}`, encodeURIComponent(form[param.name] ?? ''))
  }
  if (missing) {
    ElMessage.warning(`请先填写路径参数 ${missing}`)
    return
  }

  const query = op.params
    .filter((p) => p.in === 'query' && String(form[p.name] ?? '') !== '')
    .map((p) => `${encodeURIComponent(p.name)}=${encodeURIComponent(form[p.name])}`)
    .join('&')

  const headers = { 'Content-Type': op.bodyType || 'application/json' }
  if (authStore.accessToken) headers.Authorization = `Bearer ${authStore.accessToken}`
  for (const param of op.params.filter((p) => p.in === 'header' && form[p.name])) {
    headers[param.name] = form[param.name]
  }

  const options = { method: op.method, headers }
  if (op.hasBody && !['GET', 'HEAD'].includes(op.method)) {
    const body = form.__body || '{}'
    try {
      JSON.parse(body)
    } catch {
      ElMessage.error('请求体不是合法 JSON')
      return
    }
    options.body = body
  }

  sending.value = true
  const started = Date.now()
  try {
    const response = await fetch(`${apiBase}${url}${query ? `?${query}` : ''}`, options)
    const text = await response.text()
    let pretty = text
    try {
      pretty = JSON.stringify(JSON.parse(text), null, 2)
    } catch {
      // 非 JSON 响应原样展示
    }
    result.value = {
      status: response.status,
      ok: response.ok,
      cost: Date.now() - started,
      text: pretty || '(空响应体)',
    }
  } catch (error) {
    result.value = { status: 'ERR', ok: false, cost: Date.now() - started, text: error.message }
  } finally {
    sending.value = false
  }
}

onMounted(loadSpec)
</script>

<style scoped>
.api-docs {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 100%;
}

/* 顶栏 */
.docs-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding: 14px 16px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.head-title {
  margin: 0;
  font-size: calc(var(--font-size-base, 14px) + 4px);
  color: var(--text-1);
}

.head-sub {
  display: block;
  margin-top: 2px;
  font-size: var(--font-size-base, 14px);
  color: var(--text-3);
}

.head-sub em {
  font-style: normal;
}

.head-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.head-search {
  width: 220px;
}

/* 方法统计 */
.method-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.method-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  background: var(--bg-card);
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  color: var(--text-2);
  font-size: var(--font-size-base, 14px);
  cursor: pointer;
  transition: all 0.18s;
}

.method-chip:hover {
  border-color: var(--brand-border);
}

.method-chip.active {
  border-color: var(--brand);
  background: var(--brand-soft);
  color: var(--brand-strong);
}

.chip-num {
  font-weight: 600;
}

/* 统计条沿用方法色,与左侧徽标同色系;走变量是为了暗色下能自动提亮 */
.method-chip.get .chip-num {
  color: var(--m-get);
}

.method-chip.post .chip-num {
  color: var(--m-post);
}

.method-chip.put .chip-num {
  color: var(--m-put);
}

.method-chip.delete .chip-num {
  color: var(--m-delete);
}

.method-chip.patch .chip-num {
  color: var(--m-patch);
}

.method-tip {
  font-size: var(--font-size-base, 14px);
  color: var(--text-3);
}

/* 主体两栏 */
.docs-body {
  display: flex;
  gap: 12px;
  align-items: stretch;
  min-height: 520px;
}

.docs-nav {
  flex: 0 0 288px;
  max-height: calc(100vh - 250px);
  overflow: auto;
  padding: 8px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.nav-group + .nav-group {
  margin-top: 10px;
}

.group-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  font-weight: 600;
  color: var(--text-2);
}

.group-count {
  padding: 0 6px;
  border-radius: 999px;
  background: var(--bg-soft);
  color: var(--text-3);
  font-size: 12px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-2);
  text-align: left;
  cursor: pointer;
  transition: background 0.16s;
}

.nav-item:hover {
  background: var(--bg-soft);
}

.nav-item.active {
  background: var(--brand-soft);
  color: var(--brand-strong);
}

.nav-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.35;
}

.nav-op {
  font-size: var(--font-size-base, 14px);
  font-weight: 500;
}

.nav-path {
  font-size: 12px;
  color: var(--text-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 详情 */
.docs-detail {
  flex: 1;
  min-width: 0;
  max-height: calc(100vh - 250px);
  overflow: auto;
  padding: 16px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.detail-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  height: 100%;
  color: var(--text-3);
}

.empty-icon {
  font-size: 42px;
}

.detail-title {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.detail-path {
  padding: 3px 8px;
  background: var(--bg-soft);
  border-radius: var(--radius-sm);
  color: var(--text-1);
  font-family: 'JetBrains Mono', Consolas, monospace;
  word-break: break-all;
}

.detail-op {
  color: var(--text-3);
  font-size: var(--font-size-base, 14px);
}

.detail-desc {
  margin: 8px 0 0;
  color: var(--text-2);
}

.block {
  margin-top: 18px;
}

.block-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-weight: 600;
  color: var(--text-1);
}

.block-sub {
  font-weight: 400;
  font-size: 12px;
  color: var(--text-3);
}

/* 参数表 */
.api-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-base, 14px);
}

.api-table th,
.api-table td {
  padding: 7px 10px;
  border-bottom: 1px solid var(--border);
  text-align: left;
  vertical-align: top;
}

.api-table th {
  background: var(--bg-soft);
  color: var(--text-2);
  font-weight: 500;
}

.api-table td code {
  color: var(--brand-strong);
  font-family: 'JetBrains Mono', Consolas, monospace;
}

.cell-desc {
  color: var(--text-3);
  word-break: break-word;
}

.req-yes {
  color: var(--el-color-danger);
}

.req-no {
  color: var(--text-3);
}

/* 响应 */
.resp-item + .resp-item {
  margin-top: 12px;
}

.resp-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.status-code {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 999px;
  font-weight: 600;
  font-size: 12px;
}

.status-code.ok {
  background: color-mix(in srgb, var(--el-color-success) 16%, transparent);
  color: var(--el-color-success);
}

.status-code.bad {
  background: color-mix(in srgb, var(--el-color-danger) 16%, transparent);
  color: var(--el-color-danger);
}

.resp-desc {
  color: var(--text-3);
  font-size: var(--font-size-base, 14px);
}

/* 方法徽标 */
.tag-method {
  flex: 0 0 auto;
  min-width: 54px;
  padding: 1px 6px;
  border-radius: var(--radius-sm);
  background: var(--text-3);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  text-align: center;
  letter-spacing: 0.4px;
}

.tag-method.lg {
  min-width: 66px;
  padding: 3px 10px;
  font-size: 13px;
}

.tag-method.get {
  background: #2f7ded;
}

.tag-method.post {
  background: #12a06a;
}

.tag-method.put {
  background: #e08a1e;
}

.tag-method.delete {
  background: #d94a4a;
}

.tag-method.patch {
  background: #8b5cf6;
}

.tag-method.head,
.tag-method.options {
  background: #6b7280;
}

/* 调试 */
.debug-block {
  padding: 14px;
  background: var(--bg-soft);
  border-radius: var(--radius);
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 12px;
  margin-bottom: 12px;
}

.field {
  margin-bottom: 12px;
}

.field label {
  display: block;
  margin-bottom: 4px;
  color: var(--text-2);
  font-size: var(--font-size-base, 14px);
}

.field label em {
  color: var(--el-color-danger);
  font-style: normal;
}

.field label small {
  margin-left: 6px;
  color: var(--text-3);
}

.debug-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 4px;
}

.result-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cost {
  color: var(--text-3);
  font-size: 12px;
}

.result-box {
  max-height: 320px;
  margin: 12px 0 0;
  padding: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-1);
  font-family: 'JetBrains Mono', Consolas, monospace;
  font-size: 13px;
  line-height: 1.6;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-all;
}

/* 紧凑模式收紧留白 */
html.compact .docs-head,
html.compact .docs-detail {
  padding: 10px 12px;
}

html.compact .api-table th,
html.compact .api-table td {
  padding: 5px 8px;
}
</style>
