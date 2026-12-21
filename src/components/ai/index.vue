<template>
  <div class="chat-container">
    <aside class="sidebar">
      <div class="sidebar-actions">
        <div class="action-row">
          <button class="new-session-btn" @click="createNewSession">
            <el-icon>
              <Plus />
            </el-icon>
            新建会话
          </button>
          <button
            class="manage-btn"
            :class="{ active: manageMode }"
            :disabled="!sessions.length"
            @click="toggleManageMode"
          >
            <el-icon>
              <Operation />
            </el-icon>
            {{ manageMode ? '完成' : '管理' }}
          </button>
        </div>
        <transition name="batch">
          <div v-if="manageMode && sessions.length" class="batch-bar">
            <el-checkbox
              class="batch-all"
              :class="{ 'is-active': allSelected }"
              :model-value="allSelected"
              :indeterminate="selectedIds.length > 0 && !allSelected"
              @change="toggleSelectAll"
            >
              {{ allSelected ? '取消全选' : '全选' }}
            </el-checkbox>
            <el-button
              class="batch-delete"
              type="danger"
              size="small"
              round
              :disabled="!selectedIds.length"
              @click="deleteSessions(selectedIds)"
            >
              <el-icon>
                <Delete />
              </el-icon>
              删除
            </el-button>
          </div>
        </transition>
      </div>

      <div class="session-list">
        <div
          v-for="s in sessions"
          :key="s.id"
          :class="[
            'session-item',
            { active: s.id === currentSessionId, selected: selectedIds.includes(s.id) },
          ]"
          @click="onSessionClick(s.id)"
        >
          <el-checkbox
            v-if="manageMode"
            class="session-check"
            :model-value="selectedIds.includes(s.id)"
            @click.stop
            @change="toggleSelect(s.id)"
          />
          <el-icon class="session-icon">
            <ChatDotRound />
          </el-icon>
          <div class="session-info">
            <div class="session-title">{{ s.title || '新会话' }}</div>
            <div class="session-preview">{{ s.lastMessage || '暂无消息' }}</div>
          </div>
          <el-icon v-if="!manageMode" class="delete-icon" @click.stop="deleteSession(s.id)">
            <Delete />
          </el-icon>
        </div>
        <div v-if="!sessions.length" class="session-empty">暂无会话，点击上方新建</div>
      </div>

      <div class="sidebar-footer">
        <span>{{ sessions.length }} 个会话</span>
        <span class="footer-tip">记录仅保存在本机</span>
      </div>
    </aside>

    <main class="chat-main">
      <header class="chat-header">
        <div class="header-left">
          <div class="header-avatar">AI</div>
          <div>
            <div class="header-title">{{ currentSessionTitle }}</div>
            <div class="header-status">
              <span class="status-dot"></span>
              {{ MODEL_NAME }} · 在线
            </div>
          </div>
        </div>
        <div v-if="messages.length" class="header-actions">
          <el-button text size="small" @click="clearCurrentSession">
            <el-icon>
              <Delete />
            </el-icon>
            清空对话
          </el-button>
        </div>
      </header>

      <div ref="messagesRef" class="chat-messages" @click="onContentClick">
        <div v-if="!messages.length" class="empty-state">
          <div class="empty-logo">AI</div>
          <div class="empty-title">你好，有什么可以帮你？</div>
          <div class="empty-sub">基于 AgentScope + {{ MODEL_NAME }}，支持多轮上下文对话</div>
          <div class="quick-asks">
            <button v-for="q in quickAsks" :key="q" class="quick-ask" @click="sendMessage(q)">
              {{ q }}
            </button>
          </div>
        </div>

        <div v-for="msg in messages" :key="msg.id" :class="['message', msg.role]">
          <div class="avatar" :class="msg.role">
            {{ msg.role === 'user' ? userInitial : 'AI' }}
          </div>
          <div class="bubble-wrap">
            <div class="bubble">
              <!-- AI 回复走 Markdown 渲染;用户消息用纯文本,避免块间换行多出空行 -->
              <div
                v-if="msg.role === 'ai'"
                class="message-content markdown-body"
                v-html="renderMarkdown(msg.content)"
              ></div>
              <div v-else class="message-content">{{ msg.content }}</div>
            </div>
            <div v-if="msg.time" class="message-time">{{ msg.time }}</div>
          </div>
        </div>

        <div v-if="streaming && !aiResponded" class="message ai">
          <div class="avatar ai">AI</div>
          <div class="bubble-wrap">
            <div class="bubble">
              <div class="thinking"><span></span><span></span><span></span></div>
            </div>
          </div>
        </div>
      </div>

      <div class="chat-input">
        <div class="input-box">
          <el-input
            ref="inputRef"
            v-model="inputMessage"
            type="textarea"
            :rows="1"
            :autosize="{ minRows: 1, maxRows: 6 }"
            resize="none"
            placeholder="输入消息，Enter 发送，Shift + Enter 换行"
            @keydown.enter.exact.prevent="sendMessage()"
          />
          <el-button
            v-if="!streaming"
            class="send-btn"
            type="primary"
            circle
            :disabled="!inputMessage.trim()"
            @click="sendMessage()"
          >
            <el-icon>
              <Promotion />
            </el-icon>
          </el-button>
          <el-button v-else class="send-btn stop" circle @click="stopStreaming">
            <el-icon>
              <VideoPause />
            </el-icon>
          </el-button>
        </div>
        <div class="input-tips">内容由 AI 生成，请注意甄别准确性</div>
      </div>
    </main>
  </div>
</template>

<script>
// 模块级会话缓冲:切到其它菜单时组件会销毁重建,写在 setup 里缓冲会丢
const sessionBuffers = {}
</script>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import service from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Delete,
  Plus,
  ChatDotRound,
  Promotion,
  VideoPause,
  Operation,
} from '@element-plus/icons-vue'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import hljs from 'highlight.js'
import 'highlight.js/styles/atom-one-dark.css'
import { useAuthStore } from '@/stores/auth'

const MODEL_NAME = 'GLM-4.5-Flash'
// 本地消息缓存条数上限:控制 localStorage 占用
const LOCAL_CACHE_LIMIT = 40

const quickAsks = [
  '帮我写一段 Java 单测',
  '解释一下什么是 Redis 持久化',
  '用 Vue 3 组合式 API 的注意事项',
  '给我讲个冷笑话',
]

const messages = ref([])
const inputMessage = ref('')
const streaming = ref(false)
const aiResponded = ref(false)
const currentSessionId = ref('')
const sessions = ref([])
const selectedIds = ref([])
const manageMode = ref(false)
const messagesRef = ref(null)
const inputRef = ref(null)

const authStore = useAuthStore()
const userInitial = computed(() => (authStore.username || 'U').charAt(0).toUpperCase())

// 每个会话独立的缓冲与流状态:切会话/切菜单都不中断后台流,切回时直接展示缓冲
const getSessionBuffer = (sessionId) => {
  if (!sessionBuffers[sessionId]) {
    sessionBuffers[sessionId] = {
      messages: ref(loadLocalMessages(sessionId)),
      aiMessage: null,
      closeStream: null,
      streaming: false,
      responded: false,
      lastUserMessage: '',
    }
  }
  return sessionBuffers[sessionId]
}

const bindSession = (sessionId) => {
  const buf = getSessionBuffer(sessionId)
  messages.value = buf.messages.value
  streaming.value = buf.streaming
  aiResponded.value = buf.responded
}

const abortStream = (buf) => {
  if (buf.closeStream) {
    buf.closeStream()
    buf.closeStream = null
  }
}

const finishSessionStream = (sessionId) => {
  const buf = sessionBuffers[sessionId]
  if (!buf) return
  buf.streaming = false
  buf.closeStream = null
  buf.aiMessage = null
  buf.responded = false
  if (sessionId === currentSessionId.value) {
    streaming.value = false
    aiResponded.value = false
  }
}

const currentSessionTitle = computed(() => {
  const session = sessions.value.find((s) => s.id === currentSessionId.value)
  return session?.title || '新会话'
})

const allSelected = computed(
  () => sessions.value.length > 0 && selectedIds.value.length === sessions.value.length,
)

const toggleSelectAll = (checked) => {
  selectedIds.value = checked ? sessions.value.map((s) => s.id) : []
}

const toggleSelect = (id) => {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter((selected) => selected !== id)
    : [...selectedIds.value, id]
}

// 管理模式下整行点选,平时整行切会话
const onSessionClick = (id) => (manageMode.value ? toggleSelect(id) : switchSession(id))

const toggleManageMode = () => {
  manageMode.value = !manageMode.value
  selectedIds.value = []
}

const getUsername = () => authStore.username || 'guest'

const storageKey = () => `chat_sessions_${getUsername()}`

const currentSessionKey = () => `chat_session_id_${getUsername()}`

const messageKey = (sessionId) => `chat_messages_${getUsername()}_${sessionId}`

// 服务端上下文可能被压缩或清空,本地再存一份消息体,切回历史会话时不至于空白
const loadLocalMessages = (sessionId) => {
  try {
    const raw = localStorage.getItem(messageKey(sessionId))
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

const saveLocalMessages = (sessionId, list) => {
  try {
    localStorage.setItem(messageKey(sessionId), JSON.stringify(list.slice(-LOCAL_CACHE_LIMIT)))
  } catch {
    // 超出配额时放弃缓存,不影响当前会话展示
  }
}

const clearLocalMessages = (sessionId) => localStorage.removeItem(messageKey(sessionId))

const nowTime = () => new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })

const generateSessionId = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`

const isNearBottom = () => {
  const el = messagesRef.value
  if (!el) return true
  return el.scrollHeight - el.scrollTop - el.clientHeight < 120
}

const scrollToBottom = (force = false) => {
  nextTick(() => {
    const el = messagesRef.value
    if (el && (force || isNearBottom())) {
      el.scrollTop = el.scrollHeight
    }
  })
}

onMounted(async () => {
  loadSessions()
  const saved = localStorage.getItem(currentSessionKey())
  const target = sessions.value.find((s) => s.id === saved) || sessions.value[0]
  if (!target) {
    createNewSession()
    return
  }
  currentSessionId.value = target.id
  bindSession(target.id)
  await loadHistory()
})

const loadSessions = () => {
  try {
    const list = localStorage.getItem(storageKey())
    sessions.value = list ? JSON.parse(list) : []
  } catch (error) {
    console.error('加载会话失败:', error)
    sessions.value = []
  }
}

const saveSessions = () => {
  localStorage.setItem(storageKey(), JSON.stringify(sessions.value))
}

const createNewSession = () => {
  const newId = generateSessionId()
  currentSessionId.value = newId
  bindSession(newId)
  localStorage.setItem(currentSessionKey(), newId)

  sessions.value.unshift({
    id: newId,
    title: '新会话',
    lastMessage: '',
    timestamp: Date.now(),
  })
  saveSessions()
  inputRef.value?.focus?.()
}

// 不中断后台流,切回时直接展示缓冲
const switchSession = async (id) => {
  currentSessionId.value = id
  localStorage.setItem(currentSessionKey(), id)
  bindSession(id)
  await loadHistory()
}

const removeSessionsLocal = (ids) => {
  ids.forEach((id) => {
    const buf = sessionBuffers[id]
    if (buf) abortStream(buf)
    delete sessionBuffers[id]
    clearLocalMessages(id)
  })
  sessions.value = sessions.value.filter((s) => !ids.includes(s.id))
  selectedIds.value = selectedIds.value.filter((id) => !ids.includes(id))
  if (!sessions.value.length) manageMode.value = false
  saveSessions()
  if (ids.includes(currentSessionId.value)) {
    if (sessions.value.length) {
      switchSession(sessions.value[0].id)
    } else {
      createNewSession()
    }
  }
}

const deleteServerSession = async (sessionIds) => {
  try {
    await service.delete('/api/ai/session', {
      params: { username: getUsername(), sessionId: sessionIds.join(',') },
    })
  } catch (error) {
    console.warn('清除服务端会话失败:', error)
  }
}

const deleteSessions = (ids) => {
  if (!ids.length) return
  ElMessageBox.confirm(
    `删除后这些会话的服务端记忆也会清除，确定删除 ${ids.length} 个会话？`,
    '删除会话',
    {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    },
  )
    .then(async () => {
      await deleteServerSession(ids)
      removeSessionsLocal(ids)
      manageMode.value = false
      ElMessage.success('删除成功')
    })
    .catch(() => {})
}

const deleteSession = (id) => deleteSessions([id])

const updateSessionPreview = (content, sessionId = currentSessionId.value) => {
  const session = sessions.value.find((s) => s.id === sessionId)
  if (session) {
    session.lastMessage = content.slice(0, 50) + (content.length > 50 ? '...' : '')
    session.timestamp = Date.now()
    if (!session.title || session.title === '新会话') {
      session.title = content.slice(0, 20) + (content.length > 20 ? '...' : '')
    }
    saveSessions()
  }
}

// 服务端补写中断回复时会追加一段给模型看的续写提示,展示时还原成简短标记
const cleanHistoryContent = (content) =>
  content
    .replace(/^【系统提示:[\s\S]*?】\n/, '')
    // 早期版本模型会把联网检索当正文标签打出来,后端已过滤,这里清理存量脏数据
    .replace(/\s*<(web_search|tool_call)>[\s\S]*?<\/\1>/g, '')
    .replace(/\n*（该回答因用户点击停止生成而中断[\s\S]*$/, '\n（已停止生成）')

const loadHistory = async () => {
  const sessionId = currentSessionId.value
  if (!sessionId) return
  try {
    const data = await service.get('/api/ai/history', {
      params: { username: getUsername(), sessionId },
    })
    // 防止切换会话竞态
    if (sessionId !== currentSessionId.value) return
    const buf = getSessionBuffer(sessionId)
    const list = data || []
    // 缓冲里有正在进行的流或比服务端更多的消息(如手动停止的半截回复)时保留缓冲,
    // 否则用服务端历史原地替换(保持数组引用,避免打断后台流和模板绑定)
    if (!buf.streaming && buf.messages.value.length <= list.length) {
      buf.messages.value.splice(
        0,
        buf.messages.value.length,
        ...list.map((m, i) => ({
          id: `${sessionId}-${i}`,
          role: m.role === 'user' ? 'user' : 'ai',
          content: cleanHistoryContent(m.content || ''),
          time: '',
        })),
      )
      saveLocalMessages(sessionId, buf.messages.value)
    }
    scrollToBottom(true)
  } catch (error) {
    console.warn('加载历史消息失败:', error)
    ElMessage.warning('加载历史消息失败，请重试')
  }
}

const clearCurrentSession = () => {
  ElMessageBox.confirm('确定清空当前会话的所有对话？', '清空对话', {
    type: 'warning',
    confirmButtonText: '清空',
    cancelButtonText: '取消',
  })
    .then(async () => {
      const sid = currentSessionId.value
      await deleteServerSession([sid])
      const buf = getSessionBuffer(sid)
      abortStream(buf)
      buf.messages.value.splice(0, buf.messages.value.length)
      finishSessionStream(sid)
      clearLocalMessages(sid)
      const session = sessions.value.find((s) => s.id === sid)
      if (session) {
        session.title = '新会话'
        session.lastMessage = ''
        saveSessions()
      }
      ElMessage.success('已清空')
    })
    .catch(() => {})
}

// Markdown 渲染:代码块专用显示框(语言标签 + 复制按钮 + 语法高亮)
const mdRenderer = new marked.Renderer()
mdRenderer.code = (token) => {
  const code = typeof token === 'string' ? token : token.text || ''
  const lang = (typeof token === 'object' && token.lang) || ''
  let highlighted
  try {
    highlighted =
      lang && hljs.getLanguage(lang)
        ? hljs.highlight(code, { language: lang }).value
        : hljs.highlightAuto(code).value
  } catch {
    highlighted = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  }
  const label = lang || 'text'
  return `<div class="code-block"><div class="code-block-header"><span class="code-lang">${label}</span><button type="button" class="code-copy-btn">复制</button></div><pre><code class="hljs">${highlighted}</code></pre></div>`
}
marked.setOptions({ gfm: true, breaks: true, renderer: mdRenderer })

// 模型常输出 "###1. 标题" 这种井号后不带空格的写法,CommonMark 不认,会原样把 ### 显示出来;
// 这里按行补齐空格并去掉标题尾部多写的 ###,代码块内部一律不动(否则会破坏 #include / # 注释)
const normalizeMarkdown = (text) => {
  let inFence = false
  return text
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence
        return line
      }
      if (inFence) return line
      return (
        line
          .replace(/^( {0,3})(#{1,6})(?!#)(\S.*)$/, '$1$2 $3')
          // 去掉标题尾部多写的 ###;前面是字母/数字时不动,避免误删 "C#" 这类标题
          .replace(/^( {0,3}#{1,6} .*?)(?<![A-Za-z0-9])#+$/, '$1')
      )
    })
    .join('\n')
}

const renderMarkdown = (content) => {
  if (!content) return ''
  return DOMPurify.sanitize(marked.parse(normalizeMarkdown(content)))
}

const onContentClick = (e) => {
  const btn = e.target.closest?.('.code-copy-btn')
  if (!btn) return
  const codeEl = btn.closest('.code-block')?.querySelector('code')
  if (!codeEl || !navigator.clipboard?.writeText) return
  navigator.clipboard.writeText(codeEl.innerText).then(() => {
    btn.textContent = '已复制'
    setTimeout(() => {
      btn.textContent = '复制'
    }, 1500)
  })
}

const ensureAiMessage = (buf, sid) => {
  if (buf.aiMessage) return
  buf.messages.value.push({ id: Date.now() + 1, role: 'ai', content: '', time: '' })
  // 必须取响应式代理引用:直接修改 push 前的原始对象不会触发视图更新(打字机效果)
  buf.aiMessage = buf.messages.value[buf.messages.value.length - 1]
  buf.responded = true
  if (sid === currentSessionId.value) aiResponded.value = true
}

const sendMessage = async (preset) => {
  const messageText = (preset ?? inputMessage.value).trim()
  const sid = currentSessionId.value
  const buf = getSessionBuffer(sid)
  if (!messageText || buf.streaming) return

  buf.messages.value.push({ id: Date.now(), role: 'user', content: messageText, time: nowTime() })

  buf.streaming = true
  buf.responded = false
  buf.aiMessage = null
  buf.lastUserMessage = messageText
  streaming.value = true
  aiResponded.value = false
  inputMessage.value = ''
  scrollToBottom(true)
  updateSessionPreview(messageText, sid)

  const request = {
    username: getUsername(),
    sessionId: sid,
    message: messageText,
  }

  // 流只属于该会话:切换会话不会 abort,后台继续接收分块,
  // 完成后由 AgentScope 把完整上下文落库 Redis
  buf.closeStream = service.stream('/api/ai/stream', request, {
    onMessage: (text) => {
      // 收到首个分块才创建 AI 气泡,避免"空气泡+思考指示"双重显示
      ensureAiMessage(buf, sid)
      buf.aiMessage.content += text
      if (sid === currentSessionId.value) scrollToBottom()
    },
    onError: (err) => {
      // 流异常中断时服务端同样不落库,这一轮必须补写回 Redis,否则切回会话只剩空白
      syncInterruptedTurn(sid, buf.lastUserMessage, buf.aiMessage?.content || '')
      ensureAiMessage(buf, sid)
      if (!buf.aiMessage.content) {
        buf.aiMessage.content = `抱歉，出现了错误: ${err.message || err}`
        buf.aiMessage.time = nowTime()
      }
      finishSessionStream(sid)
      saveLocalMessages(sid, buf.messages.value)
      if (sid === currentSessionId.value) scrollToBottom()
    },
    onDone: () => {
      if (buf.aiMessage?.content) {
        buf.aiMessage.time = nowTime()
        updateSessionPreview(buf.aiMessage.content, sid)
      }
      finishSessionStream(sid)
      saveLocalMessages(sid, buf.messages.value)
      if (sid === currentSessionId.value) scrollToBottom()
    },
  })
}

// 把被中断的一轮(用户问题 + 已输出的半截回复)补写回服务端 Redis 上下文:
// 流被中止时 AgentScope 直接取消运行,这一轮不会落库,不补写后续追问就接不上
const syncInterruptedTurn = async (sessionId, userMessage, assistantMessage) => {
  if (!sessionId || (!assistantMessage && !userMessage)) return
  try {
    await service.post('/api/ai/append', {
      username: getUsername(),
      sessionId,
      userMessage: userMessage || '',
      assistantMessage,
    })
  } catch (error) {
    console.warn('补写中断上下文失败:', error)
  }
}

// 手动停止当前会话的生成(用户主动点击才会中断后台流)
const stopStreaming = () => {
  const sid = currentSessionId.value
  const buf = sessionBuffers[sid]
  if (!buf?.streaming) return
  abortStream(buf)
  if (buf.aiMessage?.content) {
    // 先把半截内容同步到服务端,再追加本地停止标记
    syncInterruptedTurn(sid, buf.lastUserMessage, buf.aiMessage.content)
    buf.aiMessage.content += '\n（已停止生成）'
    buf.aiMessage.time = nowTime()
    updateSessionPreview(buf.aiMessage.content, sid)
  } else {
    // 一个字都没输出就停止:只补用户问题,保证下一轮上下文里有这一问
    syncInterruptedTurn(sid, buf.lastUserMessage, '')
  }
  finishSessionStream(sid)
  saveLocalMessages(sid, buf.messages.value)
}
</script>

<style scoped>
.chat-container {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  font-family:
    -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'PingFang SC', 'Microsoft YaHei',
    sans-serif;
  background: var(--bg-page);
}

/* ============ 侧边栏 ============ */
.sidebar {
  width: 280px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: var(--bg-card);
  border-right: 1px solid var(--border);
}

.sidebar-actions {
  padding: 16px 16px 12px;
}

.action-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.manage-btn {
  height: 38px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 12px;
  border: 1px solid var(--border-strong);
  border-radius: 10px;
  background: var(--bg-card);
  font-size: 13px;
  color: var(--text-2);
  cursor: pointer;
  transition:
    border-color 0.2s,
    color 0.2s,
    background-color 0.2s;
}

.manage-btn:hover:not(:disabled) {
  border-color: var(--brand-border);
  color: var(--brand);
  background: var(--brand-soft);
}

.manage-btn.active {
  border-color: var(--brand);
  color: var(--brand);
  background: var(--brand-soft);
}

.manage-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.batch-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding: 6px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: linear-gradient(135deg, var(--brand-soft), var(--bg-card));
}

.batch-all {
  height: 28px;
  margin-right: 0;
  padding: 0 10px 0 8px;
  border: 1px solid var(--border-strong);
  border-radius: 14px;
  background: var(--bg-card);
  font-size: 13px;
  color: var(--text-2);
  transition:
    border-color 0.2s,
    color 0.2s,
    background-color 0.2s;
}

.batch-all:hover {
  border-color: var(--brand-border);
  color: var(--brand);
}

.batch-all.is-active {
  border-color: var(--brand);
  background: var(--brand-soft);
  color: var(--brand);
}

.batch-all :deep(.el-checkbox__label) {
  padding-left: 6px;
  font-size: 13px;
  color: inherit;
}

.batch-all :deep(.el-checkbox__inner),
.session-check :deep(.el-checkbox__inner) {
  width: 16px;
  height: 16px;
  border-radius: 5px;
  border-color: var(--border-strong);
  transition:
    background-color 0.18s,
    border-color 0.18s;
}

.batch-all :deep(.el-checkbox__inner::after),
.session-check :deep(.el-checkbox__inner::after) {
  left: 5px;
  top: 2px;
}

.batch-all:hover :deep(.el-checkbox__inner),
.session-check:hover :deep(.el-checkbox__inner) {
  border-color: var(--brand);
}

.batch-all :deep(.el-checkbox__input.is-checked .el-checkbox__inner),
.batch-all :deep(.el-checkbox__input.is-indeterminate .el-checkbox__inner),
.session-check :deep(.el-checkbox__input.is-checked .el-checkbox__inner) {
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
  border-color: transparent;
}

.batch-delete {
  flex-shrink: 0;
  height: 28px;
  padding: 0 12px;
  font-size: 12px;
  font-weight: 600;
}

.batch-delete.is-disabled {
  background: var(--bg-card);
  border-color: var(--border-strong);
  color: var(--text-3);
}

.batch-enter-active,
.batch-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.batch-enter-from,
.batch-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.session-check {
  flex-shrink: 0;
  margin-right: 0;
  height: 18px;
}

.new-session-btn {
  flex: 1;
  min-width: 0;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  cursor: pointer;
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
  transition:
    filter 0.2s,
    transform 0.1s;
}

.new-session-btn:hover {
  filter: brightness(1.08);
}

.new-session-btn:active {
  transform: scale(0.98);
}

/* 会话列表按内容撑高,不一路铺到侧栏底部;会话很多时在可用空间内滚动 */
.session-list {
  flex: 0 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 4px 10px 8px;
}

/* 侧栏页脚:把列表和底部隔开,同时给侧栏一个收尾 */
.sidebar-footer {
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px 12px;
  border-top: 1px solid var(--border);
  font-size: 12px;
  color: var(--text-3);
}

.sidebar-footer .footer-tip {
  font-size: 11px;
  color: var(--text-3);
}

.session-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  cursor: pointer;
  position: relative;
  transition: background-color 0.2s;
}

.session-item:hover {
  background: var(--bg-soft);
}

.session-item.active {
  background: var(--brand-soft);
}

.session-item.selected {
  background: var(--brand-soft);
  box-shadow: inset 0 0 0 1px var(--brand-border);
}

.session-item.selected:hover {
  background: color-mix(in srgb, var(--brand) 16%, var(--bg-card));
}

.session-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 10px;
  bottom: 10px;
  width: 3px;
  border-radius: 3px;
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
}

.session-icon {
  color: var(--brand);
  font-size: 16px;
  flex-shrink: 0;
}

.session-info {
  flex: 1;
  min-width: 0;
}

.session-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-1);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.session-preview {
  font-size: 12px;
  color: var(--text-2);
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.delete-icon {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 14px;
  color: var(--el-color-danger);
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s;
  background: var(--bg-card);
  border-radius: 50%;
  padding: 3px;
}

.session-item:hover .delete-icon {
  opacity: 1;
}

.session-empty {
  text-align: center;
  color: var(--text-3);
  font-size: 12px;
  padding: 24px 0;
}

/* ============ 主区 ============ */
.chat-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--bg-page);
}

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  background: color-mix(in srgb, var(--bg-card) 90%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 14px;
  color: #fff;
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
}

.header-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-1);
}

.header-status {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--text-2);
  margin-top: 2px;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--el-color-success);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--el-color-success) 15%, transparent);
}

/* ============ 消息区 ============ */
.chat-messages {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 20px 24px;
  scroll-behavior: smooth;
}

.chat-messages::-webkit-scrollbar {
  width: 6px;
}

.chat-messages::-webkit-scrollbar-thumb {
  background: var(--border-strong);
  border-radius: 6px;
}

.chat-messages::-webkit-scrollbar-thumb:hover {
  background: var(--text-3);
}

/* 空状态 */
.empty-state {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.empty-logo {
  width: 72px;
  height: 72px;
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  font-weight: 800;
  color: #fff;
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
  box-shadow: 0 12px 30px color-mix(in srgb, var(--brand) 35%, transparent);
  animation: float 3s ease-in-out infinite;
}

.empty-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-1);
  margin-top: 8px;
}

.empty-sub {
  font-size: 13px;
  color: var(--text-2);
}

.quick-asks {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 16px;
  max-width: 520px;
}

.quick-ask {
  padding: 8px 14px;
  border: 1px solid var(--border-strong);
  border-radius: 18px;
  background: var(--bg-card);
  color: var(--text-2);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.quick-ask:hover {
  border-color: var(--brand);
  color: var(--brand);
  background: var(--brand-soft);
}

@keyframes float {
  0%,
  100% {
    transform: translateY(0);
  }

  50% {
    transform: translateY(-6px);
  }
}

/* 消息气泡 */
.message {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;
  animation: fadeIn 0.25s ease-out;
}

.message.user {
  flex-direction: row-reverse;
}

.avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: #fff;
}

.avatar.ai {
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
}

.avatar.user {
  background: linear-gradient(135deg, #10b981, #059669);
}

.bubble-wrap {
  max-width: 72%;
  display: flex;
  flex-direction: column;
}

.bubble {
  padding: 10px 14px;
  border-radius: 14px;
  line-height: 1.6;
  word-break: break-word;
  box-shadow: var(--shadow-sm);
}

.message.user .bubble {
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
  color: #fff;
  border-bottom-right-radius: 4px;
}

.message.ai .bubble {
  background: var(--bg-card);
  color: var(--text-1);
  border-bottom-left-radius: 4px;
}

.message-content {
  white-space: pre-wrap;
  font-size: 14px;
}

/* ============ Markdown 渲染 ============ */
.markdown-body {
  white-space: normal;
  word-break: break-word;
  line-height: 1.7;
}

.markdown-body :deep(p) {
  margin: 0 0 8px;
}

.markdown-body :deep(p:last-child) {
  margin-bottom: 0;
}

.markdown-body :deep(h1),
.markdown-body :deep(h2),
.markdown-body :deep(h3),
.markdown-body :deep(h4) {
  margin: 12px 0 8px;
  font-size: 15px;
  font-weight: 600;
}

.markdown-body :deep(h1) {
  font-size: 17px;
}

.markdown-body :deep(h2) {
  font-size: 16px;
}

.markdown-body :deep(ul),
.markdown-body :deep(ol) {
  margin: 4px 0 8px;
  padding-left: 22px;
}

.markdown-body :deep(li) {
  margin: 2px 0;
}

.markdown-body :deep(table) {
  border-collapse: collapse;
  margin: 8px 0;
  font-size: 13px;
}

.markdown-body :deep(th),
.markdown-body :deep(td) {
  border: 1px solid var(--border-strong);
  padding: 5px 10px;
}

.markdown-body :deep(blockquote) {
  margin: 8px 0;
  padding: 4px 12px;
  border-left: 3px solid var(--brand-border);
  color: var(--text-2);
  background: var(--bg-soft);
  border-radius: 0 6px 6px 0;
}

.markdown-body :deep(:not(pre) > code) {
  background: var(--bg-soft);
  color: var(--code-inline);
  padding: 1px 6px;
  border-radius: 5px;
  font-size: 13px;
  font-family: 'JetBrains Mono', Consolas, 'Courier New', monospace;
}

/* 代码块专用显示框:深色背景 + 语言标签 + 复制按钮 */
.markdown-body :deep(.code-block) {
  margin: 10px 0;
  border-radius: 10px;
  overflow: hidden;
  background: #282c34;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.15);
}

.markdown-body :deep(.code-block-header) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 14px;
  background: #21252b;
  font-size: 12px;
}

.markdown-body :deep(.code-lang) {
  color: #9aa4b2;
  font-family: Consolas, monospace;
}

.markdown-body :deep(.code-copy-btn) {
  border: none;
  background: transparent;
  color: #9aa4b2;
  font-size: 12px;
  cursor: pointer;
  padding: 2px 8px;
  border-radius: 5px;
  transition: all 0.2s;
}

.markdown-body :deep(.code-copy-btn:hover) {
  color: #e5e7eb;
  background: rgba(255, 255, 255, 0.08);
}

.markdown-body :deep(pre) {
  margin: 0;
  padding: 14px 16px;
  overflow-x: auto;
}

.markdown-body :deep(pre code) {
  background: transparent;
  padding: 0;
  color: #abb2bf;
  font-size: 13px;
  line-height: 1.6;
  font-family: 'JetBrains Mono', Consolas, 'Courier New', monospace;
  white-space: pre;
}

.markdown-body :deep(.hljs) {
  background: transparent;
  padding: 0;
}

.message-time {
  font-size: 11px;
  color: var(--text-3);
  margin-top: 4px;
}

.message.user .message-time {
  text-align: right;
}

/* 思考中动画 */
.thinking {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 3px 0;
}

.thinking span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--brand) 60%, var(--bg-card));
  animation: thinking 1.4s infinite ease-in-out;
}

.thinking span:nth-child(1) {
  animation-delay: 0s;
}

.thinking span:nth-child(2) {
  animation-delay: 0.2s;
}

.thinking span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes thinking {
  0%,
  60%,
  100% {
    transform: translateY(0);
    opacity: 0.4;
  }

  30% {
    transform: translateY(-6px);
    opacity: 1;
  }
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ============ 输入区 ============ */
.chat-input {
  padding: 14px 20px 10px;
  background: var(--bg-card);
  border-top: 1px solid var(--border);
}

.input-box {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  padding: 8px 8px 8px 14px;
  border: 1px solid var(--border-strong);
  border-radius: 16px;
  background: var(--bg-soft);
  transition:
    border-color 0.2s,
    box-shadow 0.2s;
}

.input-box:focus-within {
  border-color: var(--brand);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--brand) 12%, transparent);
  background: var(--bg-card);
}

.input-box :deep(.el-textarea__inner) {
  box-shadow: none !important;
  padding: 6px 0;
  font-size: 14px;
  background: transparent;
}

.send-btn {
  flex-shrink: 0;
  margin-bottom: 2px;
}

.send-btn.stop {
  background: var(--el-color-danger);
  border-color: var(--el-color-danger);
}

.input-tips {
  text-align: center;
  font-size: 11px;
  color: var(--text-3);
  margin-top: 8px;
}
</style>
