<!-- 模版消息列表页 -->
<script lang="ts" setup>
import type { MpMessageTemplateListReqVO, MpMessageTemplateRespVO } from '@/api/mp/message-template'

import {
  deleteMessageTemplate,
  getMessageTemplateList,
  syncMessageTemplate
} from '@/api/mp/message-template'
import { dateTimeColumnFormatter } from '@/utils/date'
import { WxAccountSelect } from '@/views/mp/components/wx-account-select'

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
    // 发起删除
    await deleteMessageTemplate(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 同步公众号模板 */
async function handleSync() {
  try {
    await message.confirm('是否确认同步消息模板？')
    syncLoading.value = true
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
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="公众号" prop="accountId">
        <WxAccountSelect @change="onAccountChanged" />
      </el-form-item>
      <el-form-item>
        <el-button
          type="success"
          plain
          @click="handleSync"
          :loading="syncLoading"
          v-hasPermi="['mp:message-template:sync']"
          :disabled="queryParams.accountId === -1"
        >
          <Icon icon="ep:refresh" class="mr-5px" /> 同步
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="公众号模板 ID" align="center" prop="templateId" width="200px" />
      <el-table-column label="标题" align="center" prop="title" width="150px" />
      <el-table-column label="模板内容" align="center" prop="content" />
      <el-table-column label="模板示例" align="center" prop="example" width="200px" />
      <el-table-column label="一级行业" align="center" prop="primaryIndustry" width="120px" />
      <el-table-column label="二级行业" align="center" prop="deputyIndustry" width="120px" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="160">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleSend(scope.row)"
            v-hasPermi="['mp:message-template:send']"
          >
            发送
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mp:message-template:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </ContentWrap>

  <!-- 表单弹窗：发送消息 -->
  <MessageTemplateSendForm ref="sendFormRef" />
</template>
