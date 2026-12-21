<!-- 短信渠道列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { SmsChannelPageReqVO, SmsChannelRespVO } from '@/api/system/sms/channel'

import { deleteSmsChannel, deleteSmsChannelList, getSmsChannelPage } from '@/api/system/sms/channel'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import SmsChannelForm from './modules/form.vue'

defineOptions({ name: 'SystemSmsChannel' })

const { t } = useI18n()
const message = useMessage()

const loading = ref(false)
const total = ref(0)
const list = ref<SmsChannelRespVO[]>([])
const queryFormRef = ref<FormInstance>()
const queryParams = reactive<SmsChannelPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  signature: undefined,
  status: undefined,
  createTime: []
})
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof SmsChannelForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSmsChannelPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑短信渠道 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除短信渠道 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteSmsChannel(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的短信渠道编号 */
function handleRowCheckboxChange(rows: SmsChannelRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除短信渠道 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteSmsChannelList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="短信配置" url="https://doc.iocoder.cn/sms/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="短信签名" prop="signature">
        <ElInput
          v-model="queryParams.signature"
          placeholder="请输入短信签名"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="启用状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择启用状态"
          class="!w-240px"
          clearable
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['system:sms-channel:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['system:sms-channel:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn label="编号" align="center" prop="id" />
      <ElTableColumn label="短信签名" align="center" prop="signature" />
      <ElTableColumn label="渠道编码" align="center" prop="code">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.SYSTEM_SMS_CHANNEL_CODE" :value="scope.row.code" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="启用状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" align="center" prop="remark" :show-overflow-tooltip="true" />
      <ElTableColumn
        label="短信 API 的账号"
        align="center"
        prop="apiKey"
        :show-overflow-tooltip="true"
        width="180"
      />
      <ElTableColumn
        label="短信 API 的密钥"
        align="center"
        prop="apiSecret"
        :show-overflow-tooltip="true"
        width="180"
      />
      <ElTableColumn
        label="短信发送回调 URL"
        align="center"
        prop="callbackUrl"
        :show-overflow-tooltip="true"
        width="180"
      />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['system:sms-channel:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['system:sms-channel:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <SmsChannelForm ref="formRef" @success="handleRefresh" />
</template>
