<!-- 自动回复列表页 -->
<script lang="ts" setup>
import type { TabPaneName } from 'element-plus'

import type {
  MpAutoReplyCreateReqVO,
  MpAutoReplyPageReqVO,
  MpAutoReplyRespVO,
  MpAutoReplyUpdateReqVO
} from '@/api/mp/auto-reply'
import type { Reply } from '@/views/mp/components/wx-reply'

import {
  createAutoReply,
  deleteAutoReply,
  getAutoReply,
  getAutoReplyPage,
  updateAutoReply
} from '@/api/mp/auto-reply'
import { ContentWrap } from '@/components/content-wrap'
import { AutoReplyMsgType, ReplyType } from '@/utils/constants'
import { MpAccountSelect } from '@/views/mp/account/components'

import ReplyForm from './modules/reply-form.vue'
import ReplyTable from './modules/reply-table.vue'

defineOptions({ name: 'MpAutoReply' })

const message = useMessage()
const { t } = useI18n()

const msgType = ref<AutoReplyMsgType>(AutoReplyMsgType.Keyword) // 当前回复类型，即选中的 tab
const loading = ref(true)
const total = ref(0)
const list = ref<MpAutoReplyRespVO[]>([])
const formRef = ref<InstanceType<typeof ReplyForm>>()
const queryParams = reactive<MpAutoReplyPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  accountId: -1
})

const isCreating = ref(false) // 是否新增（否则编辑）
const showDialog = ref(false)
const replyForm = ref<Partial<MpAutoReplyCreateReqVO & MpAutoReplyUpdateReqVO>>({})
const reply = ref<Reply>({
  type: ReplyType.Text,
  accountId: -1
})

/** 切换公众号 */
function onAccountChanged(id: number) {
  queryParams.accountId = id
  reply.value.accountId = id
  queryParams.pageNo = 1
  handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAutoReplyPage({
      ...queryParams,
      type: msgType.value
    })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  if (queryParams.accountId === -1) {
    return // 未选中公众号时不查询
  }
  queryParams.pageNo = 1
  handleRefresh()
}

/** 切换回复类型 */
function onTabChange(tabName: TabPaneName) {
  msgType.value = tabName as AutoReplyMsgType
  handleQuery()
}

/** 新增自动回复 */
function handleCreate() {
  resetForm()
  // 打开表单，并设置初始化
  reply.value = {
    type: ReplyType.Text,
    accountId: queryParams.accountId
  }

  isCreating.value = true
  showDialog.value = true
}

/** 编辑自动回复 */
async function handleUpdate(id: number) {
  resetForm()

  const data = await getAutoReply(id)
  // 设置属性
  replyForm.value = { ...data }
  delete replyForm.value['responseMessageType']
  delete replyForm.value['responseContent']
  delete replyForm.value['responseMediaId']
  delete replyForm.value['responseMediaUrl']
  delete replyForm.value['responseDescription']
  delete replyForm.value['responseArticles']
  reply.value = {
    type: data.responseMessageType as ReplyType,
    accountId: queryParams.accountId,
    content: data.responseContent,
    mediaId: data.responseMediaId,
    url: data.responseMediaUrl,
    title: data.responseTitle,
    description: data.responseDescription,
    thumbMediaId: data.responseThumbMediaId,
    thumbMediaUrl: data.responseThumbMediaUrl,
    articles: data.responseArticles,
    musicUrl: data.responseMusicUrl,
    hqMusicUrl: data.responseHqMusicUrl
  }

  // 打开表单
  isCreating.value = false
  showDialog.value = true
}

/** 删除自动回复 */
async function handleDelete(id: number) {
  try {
    await message.confirm('是否确认删除此数据?')
  } catch {
    return
  }
  await deleteAutoReply(id)
  await handleRefresh()
  message.success(t('common.delSuccess'))
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!(await formRef.value?.validate())) {
    return
  }

  // 处理回复消息
  const data: any = { ...replyForm.value }
  data.responseMessageType = reply.value.type
  data.responseContent = reply.value.content
  data.responseMediaId = reply.value.mediaId
  data.responseMediaUrl = reply.value.url
  data.responseTitle = reply.value.title
  data.responseDescription = reply.value.description
  data.responseThumbMediaId = reply.value.thumbMediaId
  data.responseThumbMediaUrl = reply.value.thumbMediaUrl
  data.responseArticles = reply.value.articles
  data.responseMusicUrl = reply.value.musicUrl
  data.responseHqMusicUrl = reply.value.hqMusicUrl

  if (replyForm.value.id !== undefined) {
    await updateAutoReply(data)
    message.success(t('common.updateSuccess'))
  } else {
    await createAutoReply(data)
    message.success(t('common.createSuccess'))
  }

  showDialog.value = false
  await handleRefresh()
}

/** 重置表单 */
function resetForm() {
  replyForm.value = {
    id: undefined,
    accountId: queryParams.accountId,
    type: msgType.value,
    requestKeyword: undefined,
    requestMatch: msgType.value === AutoReplyMsgType.Keyword ? 1 : undefined,
    requestMessageType: undefined
  }
  formRef.value?.resetFields()
}

/** 取消编辑 */
function handleCancel() {
  showDialog.value = false
  resetForm()
}
</script>

<template>
  <DocAlert title="自动回复" url="https://doc.iocoder.cn/mp/auto-reply/" />

  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm class="-mb-15px" :model="queryParams" :inline="true" label-width="68px">
      <ElFormItem label="公众号" prop="accountId">
        <MpAccountSelect auto-select @change="onAccountChanged" />
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- tab 切换 -->
  <ContentWrap>
    <ElTabs v-model="msgType" @tab-change="onTabChange">
      <!-- 操作工具栏 -->
      <ElRow :gutter="10" class="mb8">
        <ElCol :span="1.5">
          <ElButton
            type="primary"
            plain
            @click="handleCreate"
            v-hasPermi="['mp:auto-reply:create']"
            :disabled="queryParams.accountId === -1"
            v-if="msgType !== AutoReplyMsgType.Follow || list.length <= 0"
          >
            <Icon icon="ep:plus" />新增
          </ElButton>
        </ElCol>
      </ElRow>
      <!-- tab 项 -->
      <ElTabPane :name="AutoReplyMsgType.Follow">
        <template #label>
          <ElRow align="middle"><Icon icon="ep:star" class="mr-2px" /> 关注时回复</ElRow>
        </template>
      </ElTabPane>
      <ElTabPane :name="AutoReplyMsgType.Message">
        <template #label>
          <ElRow align="middle"><Icon icon="ep:chat-line-round" class="mr-2px" /> 消息回复</ElRow>
        </template>
      </ElTabPane>
      <ElTabPane :name="AutoReplyMsgType.Keyword">
        <template #label>
          <ElRow align="middle"><Icon icon="fa:newspaper-o" class="mr-2px" /> 关键词回复</ElRow>
        </template>
      </ElTabPane>
    </ElTabs>
    <!-- 列表 -->
    <ReplyTable
      :loading="loading"
      :list="list"
      :msg-type="msgType"
      @on-update="handleUpdate"
      @on-delete="handleDelete"
    />
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />

    <ElDialog
      :title="isCreating ? '新增自动回复' : '编辑自动回复'"
      v-model="showDialog"
      width="800px"
      destroy-on-close
    >
      <ReplyForm v-model="replyForm" v-model:reply="reply" :msg-type="msgType" ref="formRef" />
      <template #footer>
        <ElButton @click="handleCancel">取 消</ElButton>
        <ElButton type="primary" @click="submitForm">确 定</ElButton>
      </template>
    </ElDialog>
  </ContentWrap>
</template>
