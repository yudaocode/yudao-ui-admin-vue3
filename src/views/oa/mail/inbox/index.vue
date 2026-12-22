<!-- 收件箱页 -->
<script setup lang="ts">
import type { OaMailAccountRespVO } from '@/api/oa/mail/account'
import type { MailMessageVO } from '@/api/oa/mail/message'
import type { OaMailFolderRespVO } from '@/api/oa/mail/folder'

import { getMailAccountList } from '@/api/oa/mail/account'
import {
  deleteMailMessage,
  getMailMessage,
  getMailMessageCompose,
  getMailMessagePage,
  restoreMailMessage,
  syncMailMessageList,
  updateMailMessageRead
} from '@/api/oa/mail/message'
import { getMailFolderList } from '@/api/oa/mail/folder'
import { CommonStatusEnum, OA_MAIL_COMPOSE_MODE, OA_MAIL_FOLDER_KEY } from '@/utils/constants'

import MailMessageForm from './modules/mail-message-form.vue'
import MailFolderList from './modules/mail-folder-list.vue'
import MailMessageList from './modules/mail-message-list.vue'
import MailMessageDetail from './modules/mail-message-detail.vue'

defineOptions({ name: 'OaMailInbox' })

const router = useRouter()
const message = useMessage()
const { t } = useI18n()
const loading = ref(false)
const detailLoading = ref(false)
const syncing = ref(false)
const operating = ref(false) // 远端操作中
const accounts = ref<OaMailAccountRespVO[]>([]) // 本人邮箱账号
const folders = ref<OaMailFolderRespVO[]>([]) // 已同步的文件夹
const list = ref<MailMessageVO[]>([]) // 当前页索引
const total = ref(0)
const detail = ref<MailMessageVO>()
const composeData = ref<MailMessageVO>()
const composeKey = ref(0) // 表单重新初始化标识
const listError = ref('')
const detailError = ref('')
const filter = ref('all')
const queryParams = reactive({
  accountId: undefined as number | undefined,
  folderKey: OA_MAIL_FOLDER_KEY.INBOX as string,
  keyword: '',
  pageNo: 1,
  pageSize: 20
})
const emptyText = computed(() => {
  if (!accounts.value.length) {
    return '请先添加并启用邮箱账号'
  }
  if (!folders.value.length) {
    return '请点击同步，获取邮箱邮件'
  }
  return folders.value.some((folder) => folder.key === queryParams.folderKey)
    ? '暂无邮件'
    : '未识别到此文件夹，请同步后重试'
})

/** 查询本地索引分页 */
async function handleRefresh(keepDetail = false) {
  if (!keepDetail) {
    detail.value = undefined
    detailLoading.value = false
    detailError.value = ''
  }
  listError.value = ''
  if (!queryParams.accountId) {
    return
  }
  loading.value = true
  try {
    const data = await getMailMessagePage({
      ...queryParams,
      readStatus: filter.value === 'unread' ? false : undefined,
      hasAttach: filter.value === 'attach' ? true : undefined
    })
    total.value = data.total
    list.value = data.list
  } catch {
    list.value = []
    total.value = 0
    listError.value = '邮件列表加载失败'
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 切换文件夹 */
function handleFolderChange(folder: string) {
  queryParams.folderKey = folder
  filter.value = 'all'
  handleQuery()
}

/** 切换邮箱账号 */
async function handleAccountChange() {
  detail.value = undefined
  list.value = []
  total.value = 0
  folders.value = []
  queryParams.folderKey = OA_MAIL_FOLDER_KEY.INBOX
  queryParams.keyword = ''
  filter.value = 'all'
  const accountId = queryParams.accountId
  if (accountId) {
    folders.value = await getMailFolderList(accountId)
  }
  handleQuery()
}

/** 手动全量同步索引，不受当前列表页码影响，不创建后台 Job */
async function handleSync() {
  if (!queryParams.accountId) {
    return
  }
  syncing.value = true
  try {
    const count = await syncMailMessageList(queryParams.accountId)
    folders.value = await getMailFolderList(queryParams.accountId)
    message.success(`同步成功，共 ${count} 封邮件`)
    // 同步后保留当前页；只有搜索、筛选和切换文件夹时回到第一页
    await handleRefresh()
  } finally {
    syncing.value = false
  }
}

/** 点击邮件读取正文，成功后同步已读状态 */
async function handleDetail(row: MailMessageVO) {
  if (queryParams.folderKey === OA_MAIL_FOLDER_KEY.DRAFTS) {
    detail.value = row
    await openForm(OA_MAIL_COMPOSE_MODE.DRAFT)
    return
  }
  detailLoading.value = true
  detailError.value = ''
  detail.value = undefined
  try {
    const data = await getMailMessage(row.id!)
    detail.value = data
    // 正文读取成功才标记已读，远端更新失败时保留正文和原状态
    if (!data.readStatus) {
      try {
        await updateMailMessageRead(data.id!, true)
        data.readStatus = true
        row.readStatus = true
        folders.value = await getMailFolderList(data.accountId)
        // 未读列表移除已读邮件，但保留正在阅读的正文
        if (queryParams.folderKey === OA_MAIL_FOLDER_KEY.UNREAD || filter.value === 'unread') {
          await handleRefresh(true)
        }
      } catch {
        // 已读状态更新失败时保留已加载的正文
      }
    }
  } catch {
    detailError.value = '邮件读取失败，请先同步后重试'
  } finally {
    detailLoading.value = false
  }
}

/** 打开写信、回复、转发或草稿 */
async function openForm(mode: string) {
  if (!queryParams.accountId) {
    return
  }
  if (mode === OA_MAIL_COMPOSE_MODE.NEW) {
    composeData.value = {
      accountId: queryParams.accountId,
      recipients: [],
      ccs: [],
      subject: '',
      content: '',
      mode
    }
  } else if (detail.value) {
    detailLoading.value = true
    try {
      composeData.value = await getMailMessageCompose(detail.value.id!, mode)
    } finally {
      detailLoading.value = false
    }
  }
  composeKey.value++
}

/** 修改已读或未读状态 */
async function handleRead() {
  if (!detail.value) {
    return
  }
  const current = detail.value
  operating.value = true
  try {
    await updateMailMessageRead(current.id!, !current.readStatus)
    current.readStatus = !current.readStatus
    const row = list.value.find((mail) => mail.id === current.id)
    if (row) {
      row.readStatus = current.readStatus
    }
    message.success(t('common.updateSuccess'))
    folders.value = await getMailFolderList(current.accountId)
    if (queryParams.folderKey === OA_MAIL_FOLDER_KEY.UNREAD || filter.value === 'unread') {
      await handleRefresh()
    }
  } finally {
    operating.value = false
  }
}

/** 删除当前邮件，彻底删除需要明确确认 */
async function handleDelete() {
  if (!detail.value) {
    return
  }
  const id = detail.value.id!
  try {
    await message.confirm(
      queryParams.folderKey === OA_MAIL_FOLDER_KEY.TRASH
        ? '确认彻底删除这封邮件？此操作无法恢复。'
        : '确认将这封邮件移至已删除？'
    )
  } catch {
    return
  }
  operating.value = true
  try {
    await deleteMailMessage(id)
    message.success(t('common.delSuccess'))
    await handleSync()
  } finally {
    operating.value = false
  }
}

/** 将垃圾箱中的邮件恢复到收件箱 */
async function handleRestore() {
  if (!detail.value) {
    return
  }
  operating.value = true
  try {
    await restoreMailMessage(detail.value.id!)
    message.success('已恢复到收件箱')
    await handleSync()
  } finally {
    operating.value = false
  }
}

/** 写信成功后退出编辑 */
function handleComposeSuccess() {
  composeData.value = undefined
  handleRefresh()
}

/** 初始化 */
onMounted(async () => {
  accounts.value = await getMailAccountList(CommonStatusEnum.ENABLE)
  queryParams.accountId = (
    accounts.value.find((account) => account.defaultStatus) || accounts.value[0]
  )?.id
  await handleAccountChange()
})
</script>

<template>
  <DocAlert title="【办公】企业邮箱" url="https://doc.iocoder.cn/oa/mail/" />
  <div
    class="h-[calc(100vh-150px)] min-h-580px overflow-x-auto rounded border border-solid border-[var(--el-border-color-light)] bg-[var(--el-bg-color)]"
  >
    <div class="flex h-full min-w-1080px">
      <!-- 左栏：账号及文件夹 -->
      <MailFolderList
        v-model:account-id="queryParams.accountId"
        :accounts="accounts"
        :folders="folders"
        :folder-key="queryParams.folderKey"
        :syncing="syncing"
        :composing="!!composeData"
        :operating="operating || detailLoading"
        @account-change="handleAccountChange"
        @folder-change="handleFolderChange"
        @compose="openForm(OA_MAIL_COMPOSE_MODE.NEW)"
        @sync="handleSync"
        @settings="router.push('/oa/mail/account')"
      />
      <!-- 中栏：查询、邮件列表及分页 -->
      <MailMessageList
        v-model:keyword="queryParams.keyword"
        v-model:filter="filter"
        v-model:page-no="queryParams.pageNo"
        :list="list"
        :loading="loading"
        :list-error="listError"
        :empty-text="emptyText"
        :selected-id="detail?.id"
        :disabled="!!composeData || operating || detailLoading"
        :total="total"
        v-model:page-size="queryParams.pageSize"
        @query="handleQuery"
        @page-change="handleRefresh"
        @select="handleDetail"
      />
      <!-- 右栏：详情操作及安全正文，写信在当前区域展开 -->
      <section v-loading="detailLoading" class="min-w-0 flex-1">
        <MailMessageForm
          v-if="composeData"
          :key="composeKey"
          :data="composeData"
          @close="composeData = undefined"
          @success="handleComposeSuccess"
        />
        <MailMessageDetail
          v-else
          :detail="detail"
          :detail-error="detailError"
          :folder-key="queryParams.folderKey"
          :operating="operating"
          @compose="openForm"
          @read="handleRead"
          @delete="handleDelete"
          @restore="handleRestore"
        />
      </section>
    </div>
  </div>
</template>
