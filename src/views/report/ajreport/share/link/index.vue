<!-- 报表分享访问页 -->
<script lang="ts" setup>
import type { AjShareInfoRespVO, AjShareVerifyRespVO } from '@/api/report/ajreport/share/access'

import {
  NETWORK_ERROR_CODE,
  getShareAccessInfo,
  getShareDashboard,
  getShareDocument,
  getSharePrint,
  verifyShareAccess
} from '@/api/report/ajreport/share/access'
import { AJ_REPORT_TYPE } from '@/utils/constants'
import {
  AJ_SHARE_TOKEN_MAX_RETRY,
  getShareTokenRefreshDelay,
  getShareTokenRetryDelay
} from '@/views/report/ajreport/utils'

import {
  setShareAccessToken,
  setShareAccessRejectedHandler
} from '../../dashboard/components/core/data/share-access'

defineOptions({ name: 'ReportAjShareLink' })

// 各查看器体积大，只在通过校验后按类型加载
const DashboardViewer = defineAsyncComponent(() => import('../../dashboard/viewer/index.vue'))
const ExcelViewer = defineAsyncComponent(() => import('../../document/excel/viewer/index.vue'))
const WordViewer = defineAsyncComponent(() => import('../../document/word/viewer/index.vue'))
const PdfViewer = defineAsyncComponent(() => import('../../document/pdf/viewer/index.vue'))
const PrintViewer = defineAsyncComponent(() => import('../../print/viewer/index.vue'))

const route = useRoute()
const message = useMessage()

const STORAGE_KEY_PREFIX = 'ajreport:share-access:' // 访问令牌的 sessionStorage 键前缀；只存短时令牌和到期时刻，不存分享码
const state = ref<'loading' | 'invalid' | 'password' | 'ready'>('loading') // 页面状态：加载中、失效、输分享码、展示报表
const errorMessage = ref('分享链接已失效') // 失效页的说明
const passwordNotice = ref('') // 回到输码页时的说明，例如「访问时间已到」
const info = ref<AjShareInfoRespVO>() // 分享信息：报表名称、类型、是否需要分享码
const password = ref('') // 只保存在内存里，用于令牌到期前续期；刷新页面后不保留
const verifying = ref(false)
const accessToken = ref('') // 当前访问令牌，传给查看器
const viewerKey = ref(0) // 大屏查看器的 key：重新校验后重建
let tokenExpiresAt = 0 // 当前访问令牌的到期时刻（毫秒）
let refreshTimer: ReturnType<typeof setTimeout> | undefined // 续期定时器
let retryCount = 0 // 本次续期遇到临时错误后已重试的次数，换到新令牌后清零
let disposed = false // 页面已离开：之后返回的请求不再替换令牌、安排续期

const shareCode = computed(() => String(route.params.shareCode || '')) // 分享编码，取自路由
const isDashboard = computed(() => info.value?.reportType === AJ_REPORT_TYPE.DASHBOARD)
const canRenew = computed(() => !info.value?.passwordRequired || !!password.value) // 能自动续期：没有分享码的分享，或页面内存里还有本次输入的分享码

// ========== 令牌的 sessionStorage 暂存（刷新页面时在令牌有效期内免输分享码） ==========

/** 当前分享在 sessionStorage 里的键 */
function storageKey() {
  return STORAGE_KEY_PREFIX + shareCode.value
}

/** 暂存当前访问令牌和到期时刻 */
function saveStoredToken() {
  try {
    sessionStorage.setItem(
      storageKey(),
      JSON.stringify({ accessToken: accessToken.value, expiresAt: tokenExpiresAt })
    )
  } catch {
    // 存储不可用（隐私模式等）时只是刷新后要重新输入分享码
  }
}

/** 读取暂存的访问令牌；没有或内容损坏时返回 undefined */
function loadStoredToken(): { accessToken: string; expiresAt: number } | undefined {
  try {
    const stored = JSON.parse(sessionStorage.getItem(storageKey()) || 'null')
    if (stored && typeof stored.accessToken === 'string' && Number(stored.expiresAt) > 0) {
      return {
        accessToken: stored.accessToken,
        expiresAt: Number(stored.expiresAt)
      }
    }
  } catch {
    // 内容损坏按没有处理
  }
  return undefined
}

/** 清除暂存的访问令牌 */
function clearStoredToken() {
  try {
    sessionStorage.removeItem(storageKey())
  } catch {
    // ignore
  }
}

// ========== 状态切换 ==========

/** 取消续期定时器 */
function clearRefreshTimer() {
  if (refreshTimer) {
    clearTimeout(refreshTimer)
    refreshTimer = undefined
  }
}

/** 切到失效页并弹出提示（形式同原版的「分享链接已失效」提示，另有常驻页面和「重新访问」入口） */
function showInvalid(msg?: string, silent = false) {
  clearRefreshTimer()
  clearStoredToken()
  errorMessage.value = msg || '分享链接已失效'
  state.value = 'invalid'
  if (!silent) {
    message.error(errorMessage.value)
  }
}

/** 回到输分享码页：令牌到期且页面内没有分享码可用于续期时 */
function backToPassword(notice: string) {
  clearRefreshTimer()
  clearStoredToken()
  accessToken.value = ''
  password.value = ''
  passwordNotice.value = notice
  state.value = 'password'
}

/** 是否临时错误（网络错误、5xx）：令牌未到期时稍后重试，不切失效页 */
function isTransientError(error: any) {
  const code = error?.code
  return code === NETWORK_ERROR_CODE || (typeof code === 'number' && code >= 500 && code < 600)
}

// ========== 令牌与续期 ==========

/** 使用新的访问令牌：暂存、交给大屏查看器，并安排下次续期 */
function applyToken(token: AjShareVerifyRespVO) {
  if (disposed) {
    return
  }
  retryCount = 0
  accessToken.value = token.accessToken
  tokenExpiresAt = Date.now() + token.expiresIn * 1000
  saveStoredToken()
  // 大屏查看器通过 dashboard/components/core/api 持有令牌，直接替换，不重建组件
  if (isDashboard.value) {
    setShareAccessToken(token.accessToken)
  }
  scheduleRefresh()
}

/**
 * 重新校验并换取新的访问令牌；分享被撤销、过期或被锁定时切到失效页并抛出错误
 *
 * @param silent 为 true 时不弹提示：由 Excel 查看器调用，它会把抛出的错误自己提示出来，避免弹两次
 */
async function renewAccessToken(silent: boolean) {
  if (!canRenew.value) {
    // 刷新页面后恢复的令牌没有分享码可用于续期：到期就回到输码页
    const notice = '访问时间已到，请重新输入分享码'
    backToPassword(notice)
    throw new Error(notice)
  }
  try {
    const token = await verifyShareAccess(shareCode.value, password.value)
    applyToken(token)
    return token.accessToken
  } catch (error: any) {
    if (disposed) {
      throw error
    }
    if (isTransientError(error) && scheduleRetry()) {
      // 网络抖动：令牌还没到期，过一会儿再试（有次数上限），不切失效页
      throw error
    }
    showInvalid(error?.message, silent)
    throw error
  }
}

/** 传给 Excel、Word、PDF、打印模板查看器：请求遇「链接已失效」时先静默换令牌 */
function refreshAccessToken() {
  return renewAccessToken(true)
}

let rejectedHandling: Promise<void> | undefined // 正在处理的「取数被拒」，同一时刻只处理一次

/**
 * 大屏查看器的取数被服务端拒绝（令牌失效、分享撤销或过期）：立即重新校验，不等下一次续期。
 * 分享仍可用则换新令牌继续；已撤销、已过期则切到失效页。同一时刻多个组件被拒只处理一次。
 */
function handleViewerRejected() {
  if (state.value !== 'ready' || rejectedHandling) {
    return
  }
  rejectedHandling = (async () => {
    if (canRenew.value) {
      await renewAccessToken(false)
      return
    }
    // 刷新页面后恢复的令牌没有分享码可用于续期：先确认分享本身是否还有效
    try {
      await getShareAccessInfo(shareCode.value)
    } catch (error: any) {
      if (!isTransientError(error)) {
        showInvalid(error?.message)
      }
      return
    }
    backToPassword('访问已失效，请重新输入分享码')
  })()
    .catch(() => {})
    .finally(() => {
      rejectedHandling = undefined
    })
}

/**
 * 续期遇到临时错误：令牌到期前隔一会儿重试，最多 AJ_SHARE_TOKEN_MAX_RETRY 次
 *
 * @return 是否安排了重试；令牌已到期或次数用完时返回 false，由调用方切失效页
 */
function scheduleRetry() {
  const delay = getShareTokenRetryDelay(tokenExpiresAt - Date.now())
  if (disposed || delay < 0 || retryCount >= AJ_SHARE_TOKEN_MAX_RETRY) {
    return false
  }
  retryCount++
  clearRefreshTimer()
  refreshTimer = setTimeout(() => {
    renewAccessToken(false).catch(() => {})
  }, delay)
  return true
}

/** 令牌到期前续期：访问令牌有效期短，长时间停留的大屏需要换新令牌；按实际剩余时间安排，剩余再短也在到期前续期 */
function scheduleRefresh() {
  clearRefreshTimer()
  if (disposed) {
    return
  }
  const remainMs = tokenExpiresAt - Date.now()
  // 没有分享码可用于续期：到期时回到输码页
  const delay = canRenew.value ? getShareTokenRefreshDelay(remainMs) : Math.max(0, remainMs)
  refreshTimer = setTimeout(() => {
    renewAccessToken(false).catch(() => {})
  }, delay)
}

/** 校验分享码（没有设置分享码的分享传空）并进入查看器 */
async function verify() {
  const token = await verifyShareAccess(shareCode.value, password.value)
  viewerKey.value++
  state.value = 'ready'
  applyToken(token)
}

/** 刷新页面后：sessionStorage 里的令牌仍有效时直接进入查看器；服务端不认（已撤销、已失效）则丢弃 */
async function tryRestore(): Promise<boolean> {
  const stored = loadStoredToken()
  if (!stored) {
    return false
  }
  const remainMs = stored.expiresAt - Date.now()
  if (remainMs < 5000) {
    clearStoredToken()
    return false
  }
  try {
    // 先用令牌取一次报表，确认服务端仍认可，再渲染查看器
    if (isDashboard.value) {
      await getShareDashboard(stored.accessToken)
    } else if (info.value?.reportType === AJ_REPORT_TYPE.PRINT) {
      await getSharePrint(stored.accessToken)
    } else {
      // Excel、Word、PDF 报表共用数据报表的匿名接口
      await getShareDocument(stored.accessToken)
    }
  } catch {
    clearStoredToken()
    return false
  }
  if (disposed) {
    return true
  }
  accessToken.value = stored.accessToken
  tokenExpiresAt = stored.expiresAt
  if (isDashboard.value) {
    setShareAccessToken(stored.accessToken)
  }
  viewerKey.value++
  state.value = 'ready'
  scheduleRefresh()
  return true
}

/** 输分享码页点「查看报表」 */
async function handleVerify() {
  // 按回车时表单提交会触发一次，防止重复提交（每次输错都会计入锁定次数）
  if (verifying.value) {
    return
  }
  if (!password.value) {
    message.warning('请输入分享码')
    return
  }
  verifying.value = true
  try {
    await verify()
    passwordNotice.value = ''
  } catch (error: any) {
    message.error(error?.message || '分享码输入不正确')
  } finally {
    verifying.value = false
  }
}

/** 进入分享：取分享信息，按需恢复令牌、输分享码或直接校验 */
async function init() {
  if (!shareCode.value) {
    state.value = 'invalid'
    return
  }
  state.value = 'loading'
  try {
    info.value = await getShareAccessInfo(shareCode.value)
    if (info.value.reportName) {
      document.title = info.value.reportName
    }
    if (info.value.passwordRequired) {
      if (await tryRestore()) {
        return
      }
      if (password.value) {
        // 失效页点「重新访问」：页面内存里还有本次输入的分享码，不必重输
        await verify()
        return
      }
      state.value = 'password'
      return
    }
    await verify()
  } catch (error: any) {
    showInvalid(error?.message)
  }
}

/** 初始化 */
onMounted(() => {
  setShareAccessRejectedHandler(handleViewerRejected)
  init()
})

/** 离开页面：停止续期（进行中的续期返回后也不再安排），解除大屏取数被拒的回调 */
onBeforeUnmount(() => {
  disposed = true
  clearRefreshTimer()
  setShareAccessRejectedHandler(null)
})
</script>

<template>
  <div class="h-100vh w-100vw overflow-hidden bg-[var(--el-bg-color-page)]">
    <!-- 加载中 -->
    <div
      v-if="state === 'loading'"
      class="flex wh-full items-center justify-center"
      v-loading="true"
    ></div>

    <!-- 链接失效或出错 -->
    <div v-else-if="state === 'invalid'" class="flex wh-full items-center justify-center">
      <el-result icon="warning" title="链接无法访问" :sub-title="errorMessage">
        <template #extra>
          <el-button type="primary" @click="init">重新访问</el-button>
        </template>
      </el-result>
    </div>

    <!-- 输入分享码 -->
    <div v-else-if="state === 'password'" class="flex wh-full items-center justify-center">
      <el-card class="w-360px" shadow="never">
        <div class="mb-20px text-center text-18px font-600 text-[var(--el-text-color-primary)]">
          {{ info?.reportName || '报表分享' }}
        </div>
        <el-alert
          v-if="passwordNotice"
          class="mb-12px"
          type="warning"
          :closable="false"
          show-icon
          :title="passwordNotice"
        />
        <el-form @submit.prevent="handleVerify">
          <el-form-item label="分享码">
            <el-input v-model="password" maxlength="10" placeholder="请输入分享码" clearable />
          </el-form-item>
          <el-button type="primary" class="w-full" :loading="verifying" @click="handleVerify">
            查看报表
          </el-button>
        </el-form>
      </el-card>
    </div>

    <!-- 报表内容：按报表类型渲染大屏、Word、PDF 报表、打印模板或 Excel 查看器 -->
    <template v-else-if="state === 'ready'">
      <DashboardViewer
        v-if="info?.reportType === AJ_REPORT_TYPE.DASHBOARD"
        :key="viewerKey"
        :share-token="accessToken"
      />
      <WordViewer
        v-else-if="info?.reportType === AJ_REPORT_TYPE.WORD"
        :share-token="accessToken"
        :file-name="info?.reportName"
        :refresh-token="refreshAccessToken"
      />
      <PdfViewer
        v-else-if="info?.reportType === AJ_REPORT_TYPE.PDF"
        :share-token="accessToken"
        :file-name="info?.reportName"
        :refresh-token="refreshAccessToken"
      />
      <PrintViewer
        v-else-if="info?.reportType === AJ_REPORT_TYPE.PRINT"
        :share-token="accessToken"
        :file-name="info?.reportName"
        :refresh-token="refreshAccessToken"
      />
      <ExcelViewer
        v-else
        :share-token="accessToken"
        :file-name="info?.reportName"
        :refresh-token="refreshAccessToken"
      />
    </template>
  </div>
</template>
