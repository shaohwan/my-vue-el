import { defineStore } from 'pinia'
import service from '@/utils/request'

// 未读轮询间隔,和铃铛原来保持一致
const POLL_INTERVAL = 60 * 1000

// 未读数放 store 共享,看完公告能立刻让铃铛上的数字变小
export const useNoticeStore = defineStore('notice', {
  state: () => ({
    unread: 0,
    timer: null,
  }),
  actions: {
    async fetchUnread() {
      try {
        this.unread = await service.get('/api/notice/my/unread-count')
      } catch {
        // 拉取失败不打扰用户,下一轮再试
      }
    },
    startPoll() {
      this.fetchUnread()
      if (this.timer) return
      this.timer = setInterval(() => this.fetchUnread(), POLL_INTERVAL)
    },
    stopPoll() {
      if (!this.timer) return
      clearInterval(this.timer)
      this.timer = null
    },
    // 读过、删过、全部已读之后调一下
    refresh() {
      return this.fetchUnread()
    },
  },
})
