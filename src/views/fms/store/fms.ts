import type { FmsAccountSetRespVO } from '@/api/fms/config/account-set'

import { defineStore } from 'pinia'

import { getCurrentMonth } from '@/api/fms/closing/period'
import { getAccountSetList } from '@/api/fms/config/account-set'
import { FmsAccountUserLevelEnum } from '@/utils/constants'
import { useCache } from '@/hooks/web/useCache'
import { store } from '@/store'
import { useUserStoreWithOut } from '@/store/modules/user'

const FMS_ACCOUNT_SET_CACHE_KEY = 'fmsAccountSet' // 当前账套缓存 Key，仅在 FMS 模块内部使用
const { wsCache } = useCache()

/** FMS 当前账套上下文 */
export interface FmsAccountSetContext {
  id: number // 账套编号
  companyName: string // 公司名称
  level: number // 当前用户的成员权限级别
}

/** FMS 状态 */
interface FmsState {
  accountSet?: FmsAccountSetContext // 当前账套
  currentMonth?: string // 当前会计期间，格式为 YYYY-MM
  accountSetList: FmsAccountSetRespVO[] // 当前用户可访问的账套
  accountSetListLoaded: boolean // 是否已加载账套列表
}

/** FMS 账套上下文 */
export const useFmsStore = defineStore('fms', {
  state: (): FmsState => ({
    accountSet: wsCache.get(FMS_ACCOUNT_SET_CACHE_KEY),
    currentMonth: undefined,
    accountSetList: [],
    accountSetListLoaded: false
  }),
  getters: {
    getAccountSet(): FmsAccountSetContext | undefined {
      return this.accountSet
    },
    getAccountSetId(): number | undefined {
      return this.accountSet?.id
    },
    getCurrentMonth(): string | undefined {
      return this.currentMonth
    },
    isAccountSetWritable(): boolean {
      return (
        this.accountSetListLoaded &&
        (this.accountSet?.level === FmsAccountUserLevelEnum.OWNER ||
          this.accountSet?.level === FmsAccountUserLevelEnum.WRITE)
      )
    },
    getAccountSetList(): FmsAccountSetRespVO[] {
      return this.accountSetList
    }
  },
  actions: {
    /**
     * 加载当前用户可访问的账套，并恢复一个可用账套
     *
     * 优先使用缓存账套，其次使用默认账套，最后使用第一条已初始化账套
     */
    async loadAccountSetList(force = false): Promise<FmsAccountSetRespVO[]> {
      if (this.accountSetListLoaded && !force) {
        return this.accountSetList
      }
      this.accountSetList = await getAccountSetList()
      this.accountSetListLoaded = true
      const accountSet =
        this.accountSetList.find((item) => item.id === this.accountSet?.id && item.initialized) ||
        this.accountSetList.find((item) => item.defaultStatus && item.initialized) ||
        this.accountSetList.find((item) => item.initialized)
      if (accountSet) {
        this.setAccountSet({
          id: accountSet.id,
          companyName: accountSet.companyName,
          level: accountSet.level
        })
      } else {
        this.clearAccountSet()
      }
      return this.accountSetList
    },
    /** 设置当前账套，并写入本地缓存 */
    setAccountSet(accountSet: FmsAccountSetContext) {
      if (this.accountSet?.id !== accountSet.id) {
        this.currentMonth = undefined
      }
      this.accountSet = accountSet
      wsCache.set(FMS_ACCOUNT_SET_CACHE_KEY, accountSet)
    },
    /** 加载当前账套的会计期间 */
    async loadCurrentMonth(): Promise<string | undefined> {
      const accountSetId = this.accountSet?.id
      if (!accountSetId) {
        return undefined
      }
      const currentMonth = await getCurrentMonth(accountSetId)
      if (this.accountSet?.id !== accountSetId) {
        return undefined
      }
      this.currentMonth = currentMonth
      return currentMonth
    },
    /** 清空当前账套及会计期间 */
    clearAccountSet() {
      this.accountSet = undefined
      this.currentMonth = undefined
      wsCache.delete(FMS_ACCOUNT_SET_CACHE_KEY)
    },
    /** 清空当前账套和账套列表，下次进入 FMS 时重新加载 */
    resetAccountSetContext() {
      this.clearAccountSet()
      this.accountSetList = []
      this.accountSetListLoaded = false
    }
  }
})

/** 在组件外使用 FMS Store */
export const useFmsStoreWithOut = () => useFmsStore(store)

// 账套和成员权限级别属于登录用户：登出后清空，避免重新登录后沿用上一账号的账套
useUserStoreWithOut().$onAction(({ name, after }) => {
  if (name === 'clearSession') {
    after(() => useFmsStoreWithOut().resetAccountSetContext())
  }
})
