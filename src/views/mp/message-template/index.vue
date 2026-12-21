<!-- 模版消息列表页 -->
<script lang="ts" setup>
import type { MpMessageTemplateListReqVO, MpMessageTemplateRespVO } from '@/api/mp/message-template'

import {
  deleteMessageTemplate,
  getMessageTemplateList,
  syncMessageTemplate
} from '@/api/mp/message-template'
import { dateTimeColumnFormatter } from '@/utils/date'
import { MpAccountSelect } from '@/views/mp/account/components'

import MessageTemplateSendForm from './modules/send-form.vue'

defineOptions({ name: 'MpMessageTemplate' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MpMessageTemplateRespVO[]>([])
const queryParams = reactive<MpMessageTemplateListReqVO>({
  accountId: -1
})
const syncLoading = ref(false)
const sendFormRef = ref<InstanceType<typeof MessageTemplateSendForm>>()

/** 切换公众号 */
function onAccountChanged(accountId: number) {
  queryParams.accountId = accountId
  handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMessageTemplateList(queryParams)
    if (data) {
      list.value = data
    }
  } finally {
    loading.value = false
  }
}

/** 发送模版消息 */
function handleSend(row: MpMessageTemplateRespVO) {
  sendFormRef.value!.open(row)
}

/** 删除模版消息 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteMessageTemplate(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 同步公众号模板 */
async function handleSync() {
  try {
    await message.confirm('是否确认同步消息模板？')
  } catch {
    return
  }
  syncLoading.value = true
  try {
    await syncMessageTemplate(queryParams.accountId)
    message.success('同步消息模板成功')
    await handleRefresh()
  } finally {
    syncLoading.value = false
  }
}
</script>

<template>
  <DocAlert title="模版消息" url="https://doc.iocoder.cn/mp/message-template/" />

  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="公众号" prop="accountId">
        <MpAccountSelect auto-select @change="onAccountChanged" />
      </ElFormItem>
      <ElFormItem>
        <ElButton
          type="success"
          plain
          @click="handleSync"
          :loading="syncLoading"
          v-hasPermi="['mp:message-template:sync']"
          :disabled="queryParams.accountId === -1"
        >
          <Icon icon="ep:refresh" class="mr-5px" /> 同步
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="公众号模板 ID" align="center" prop="templateId" width="200px" />
      <ElTableColumn label="标题" align="center" prop="title" width="150px" />
      <ElTableColumn label="模板内容" align="center" prop="content" />
      <ElTableColumn label="模板示例" align="center" prop="example" width="200px" />
      <ElTableColumn label="一级行业" align="center" prop="primaryIndustry" width="120px" />
      <ElTableColumn label="二级行业" align="center" prop="deputyIndustry" width="120px" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" width="160">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleSend(scope.row)"
            v-hasPermi="['mp:message-template:send']"
          >
            发送
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mp:message-template:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 表单弹窗：发送消息 -->
  <MessageTemplateSendForm ref="sendFormRef" />
</template>
