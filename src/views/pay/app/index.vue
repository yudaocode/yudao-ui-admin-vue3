<!-- 支付应用列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { PayAppRespVO, PayAppPageReqVO } from '@/api/pay/app'

import { deleteApp, getAppPage, updateAppStatus } from '@/api/pay/app'
import { DICT_TYPE, CommonStatusEnum, PayChannelEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'

import AlipayChannelForm from './modules/alipay-channel-form.vue'
import AppForm from './modules/app-form.vue'
import MockChannelForm from './modules/mock-channel-form.vue'
import WalletChannelForm from './modules/wallet-channel-form.vue'
import WeixinChannelForm from './modules/weixin-channel-form.vue'

defineOptions({ name: 'PayApp' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<PayAppRespVO[]>([])
const queryParams = reactive<PayAppPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof AppForm>>()
const alipayFormRef = ref<InstanceType<typeof AlipayChannelForm>>()
const weixinFormRef = ref<InstanceType<typeof WeixinChannelForm>>()
const mockFormRef = ref<InstanceType<typeof MockChannelForm>>()
const walletFormRef = ref<InstanceType<typeof WalletChannelForm>>()

const alipayChannels = [
  PayChannelEnum.ALIPAY_APP,
  PayChannelEnum.ALIPAY_PC,
  PayChannelEnum.ALIPAY_WAP,
  PayChannelEnum.ALIPAY_QR,
  PayChannelEnum.ALIPAY_BAR
]
const wxChannels = [
  PayChannelEnum.WX_LITE,
  PayChannelEnum.WX_PUB,
  PayChannelEnum.WX_APP,
  PayChannelEnum.WX_NATIVE,
  PayChannelEnum.WX_WAP,
  PayChannelEnum.WX_BAR
]

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAppPage(queryParams)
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

/** 新增或编辑支付应用 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除支付应用 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteApp(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 更新支付应用状态 */
async function handleStatusChange(row: PayAppRespVO) {
  const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm('确认要"' + text + '""' + row.name + '"应用吗?')
    await updateAppStatus({ id: row.id, status: row.status })
  } catch {
    // 取消或失败时，还原开关状态
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  message.success(text + '成功')
}

/** 判断支付应用是否已配置该渠道 */
function isChannelExists(channelCodes: string[] | undefined, channelCode: string) {
  if (!channelCodes) {
    return false
  }
  return channelCodes.includes(channelCode)
}

/** 判断能否配置该渠道：渠道按钮兼作配置状态，无渠道权限时禁用 */
function canConfigChannel(row: PayAppRespVO, channelCode: string) {
  const exists = isChannelExists(row.channelCodes, channelCode)
  return (
    checkPermi(['pay:channel:query']) &&
    checkPermi([exists ? 'pay:channel:update' : 'pay:channel:create'])
  )
}

/** 新增或编辑支付渠道 */
function handleChannelForm(row: PayAppRespVO, channelCode: string) {
  if (channelCode.indexOf('alipay_') === 0) {
    alipayFormRef.value?.open(row.id, channelCode)
    return
  }
  if (channelCode.indexOf('wx_') === 0) {
    weixinFormRef.value?.open(row.id, channelCode)
    return
  }
  if (channelCode.indexOf('mock') === 0) {
    mockFormRef.value?.open(row.id, channelCode)
  }
  if (channelCode.indexOf('wallet') === 0) {
    walletFormRef.value?.open(row.id, channelCode)
  }
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <doc-alert title="支付功能开启" url="https://doc.iocoder.cn/pay/build/" />
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="应用名" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入应用名"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="开启状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择开启状态"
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
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton v-hasPermi="['pay:app:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn align="center" label="应用标识" prop="appKey" />
      <ElTableColumn align="center" label="应用名" min-width="90" prop="name" />
      <ElTableColumn align="center" label="开启状态" prop="status">
        <template #default="scope">
          <ElSwitch
            v-model="scope.row.status"
            :active-value="0"
            :inactive-value="1"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="支付宝配置">
        <ElTableColumn
          v-for="channel in alipayChannels"
          :key="channel.code"
          :label="channel.name.replace('支付宝', '')"
          align="center"
        >
          <template #default="scope">
            <ElButton
              v-if="isChannelExists(scope.row.channelCodes, channel.code)"
              circle
              size="small"
              type="success"
              :disabled="!canConfigChannel(scope.row, channel.code)"
              @click="handleChannelForm(scope.row, channel.code)"
            >
              <Icon icon="ep:check" />
            </ElButton>
            <ElButton
              v-else
              circle
              size="small"
              type="danger"
              :disabled="!canConfigChannel(scope.row, channel.code)"
              @click="handleChannelForm(scope.row, channel.code)"
            >
              <Icon icon="ep:close" />
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTableColumn>
      <ElTableColumn align="center" label="微信配置">
        <ElTableColumn
          v-for="channel in wxChannels"
          :key="channel.code"
          :label="channel.name.replace('微信', '')"
          align="center"
        >
          <template #default="scope">
            <ElButton
              v-if="isChannelExists(scope.row.channelCodes, channel.code)"
              circle
              size="small"
              type="success"
              :disabled="!canConfigChannel(scope.row, channel.code)"
              @click="handleChannelForm(scope.row, channel.code)"
            >
              <Icon icon="ep:check" />
            </ElButton>
            <ElButton
              v-else
              circle
              size="small"
              type="danger"
              :disabled="!canConfigChannel(scope.row, channel.code)"
              @click="handleChannelForm(scope.row, channel.code)"
            >
              <Icon icon="ep:close" />
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTableColumn>
      <ElTableColumn align="center" label="钱包支付配置">
        <ElTableColumn :label="PayChannelEnum.WALLET.name" align="center">
          <template #default="scope">
            <ElButton
              v-if="isChannelExists(scope.row.channelCodes, PayChannelEnum.WALLET.code)"
              circle
              size="small"
              type="success"
              :disabled="!canConfigChannel(scope.row, PayChannelEnum.WALLET.code)"
              @click="handleChannelForm(scope.row, PayChannelEnum.WALLET.code)"
            >
              <Icon icon="ep:check" />
            </ElButton>
            <ElButton
              v-else
              circle
              size="small"
              type="danger"
              :disabled="!canConfigChannel(scope.row, PayChannelEnum.WALLET.code)"
              @click="handleChannelForm(scope.row, PayChannelEnum.WALLET.code)"
            >
              <Icon icon="ep:close" />
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTableColumn>
      <ElTableColumn align="center" label="模拟支付配置">
        <ElTableColumn :label="PayChannelEnum.MOCK.name" align="center">
          <template #default="scope">
            <ElButton
              v-if="isChannelExists(scope.row.channelCodes, PayChannelEnum.MOCK.code)"
              circle
              size="small"
              type="success"
              :disabled="!canConfigChannel(scope.row, PayChannelEnum.MOCK.code)"
              @click="handleChannelForm(scope.row, PayChannelEnum.MOCK.code)"
            >
              <Icon icon="ep:check" />
            </ElButton>
            <ElButton
              v-else
              circle
              size="small"
              type="danger"
              :disabled="!canConfigChannel(scope.row, PayChannelEnum.MOCK.code)"
              @click="handleChannelForm(scope.row, PayChannelEnum.MOCK.code)"
            >
              <Icon icon="ep:close" />
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" min-width="110">
        <template #default="scope">
          <ElButton
            v-hasPermi="['pay:app:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['pay:app:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <AppForm ref="formRef" @success="handleRefresh" />
  <AlipayChannelForm ref="alipayFormRef" @success="handleRefresh" />
  <WeixinChannelForm ref="weixinFormRef" @success="handleRefresh" />
  <MockChannelForm ref="mockFormRef" @success="handleRefresh" />
  <WalletChannelForm ref="walletFormRef" @success="handleRefresh" />
</template>
