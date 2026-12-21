<!-- 客户详情页 -->
<script lang="ts" setup>
import type { CrmCustomerRespVO } from '@/api/crm/customer'
import type { CrmOperateLogRespVO } from '@/api/crm/operate-log'

import {
  getCustomer,
  lockCustomer,
  putCustomerPool,
  receiveCustomer,
  updateCustomerDealStatus
} from '@/api/crm/customer'
import { getOperateLogPage } from '@/api/crm/operate-log'
import { parseId } from '@/utils'
import { BizTypeEnum } from '@/utils/constants'
import { OperateLog } from '@/components/operate-log'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { BusinessList } from '@/views/crm/business/components'
import { ContactList } from '@/views/crm/contact/components'
import { ContractList } from '@/views/crm/contract/components'
import { FollowUpList } from '@/views/crm/followup/components'
import { CrmTransferForm, PermissionList } from '@/views/crm/permission/components'
import { ReceivableList } from '@/views/crm/receivable/components'
import { ReceivablePlanList } from '@/views/crm/receivable/plan/components'

import { CustomerForm } from '../components'
import CustomerDistributeForm from './modules/distribute-form.vue'
import CustomerDetailsHeader from './modules/header.vue'
import CustomerDetailsInfo from './modules/info.vue'

defineOptions({ name: 'CrmCustomerDetail' })

const message = useMessage()
const { delView } = useTagsViewStore()
const { push, currentRoute } = useRouter()
const { params } = useRoute()

const customerId = ref(0)
const loading = ref(true)
const detailData = ref<CrmCustomerRespVO>({} as CrmCustomerRespVO)
const logList = ref<CrmOperateLogRespVO[]>([])
const permissionListRef = ref<InstanceType<typeof PermissionList>>()
const formRef = ref<InstanceType<typeof CustomerForm>>()
const transferFormRef = ref<InstanceType<typeof CrmTransferForm>>()
const distributeFormRef = ref<InstanceType<typeof CustomerDistributeForm>>()
const receivableListRef = ref<InstanceType<typeof ReceivableList>>()

/** 加载客户详情 */
async function getDetail() {
  loading.value = true
  try {
    detailData.value = await getCustomer(customerId.value)
    await getOperateLog()
  } finally {
    loading.value = false
  }
}

/** 加载操作日志 */
async function getOperateLog() {
  if (!customerId.value) {
    return
  }
  const data = await getOperateLogPage({
    bizType: BizTypeEnum.CRM_CUSTOMER,
    bizId: customerId.value
  })
  logList.value = data.list
}

/** 编辑客户 */
function handleEdit() {
  formRef.value?.open(customerId.value)
}

/** 更新成交状态 */
async function handleUpdateDealStatus() {
  const dealStatus = !detailData.value.dealStatus
  try {
    await message.confirm(`确定更新成交状态为【${dealStatus ? '已成交' : '未成交'}】吗？`)
  } catch {
    return
  }
  // 发起更新
  await updateCustomerDealStatus(customerId.value, dealStatus)
  message.success(`更新成交状态成功`)
  // 刷新数据
  await getDetail()
}

/** 转移客户 */
function handleTransfer() {
  transferFormRef.value?.open(customerId.value)
}

/** 锁定客户 */
async function handleLock() {
  try {
    await message.confirm(`确定锁定客户【${detailData.value.name}】 吗？`)
  } catch {
    return
  }
  await lockCustomer(unref(customerId.value), true)
  message.success(`锁定客户【${detailData.value.name}】成功`)
  await getDetail()
}

/** 解锁客户 */
async function handleUnlock() {
  try {
    await message.confirm(`确定解锁客户【${detailData.value.name}】 吗？`)
  } catch {
    return
  }
  await lockCustomer(unref(customerId.value), false)
  message.success(`解锁客户【${detailData.value.name}】成功`)
  await getDetail()
}

/** 领取客户 */
async function handleReceive() {
  try {
    await message.confirm(`确定领取客户【${detailData.value.name}】 吗？`)
  } catch {
    return
  }
  await receiveCustomer([unref(customerId.value)])
  message.success(`领取客户【${detailData.value.name}】成功`)
  await getDetail()
}

/** 分配客户 */
async function handleDistribute() {
  distributeFormRef.value?.open(customerId.value)
}

/** 客户放入公海 */
async function handlePutPool() {
  try {
    await message.confirm(`确定将客户【${detailData.value.name}】放入公海吗？`)
  } catch {
    return
  }
  await putCustomerPool(unref(customerId.value))
  message.success(`客户【${detailData.value.name}】放入公海成功`)
  // 加载
  handleClose()
}

/** 从回款计划创建回款 */
function handleCreateReceivable(planData: any) {
  receivableListRef.value?.createReceivable(planData)
}

/** 关闭当前标签页并返回客户列表 */
function handleClose() {
  delView(unref(currentRoute))
  push({ name: 'CrmCustomer' })
}

/** 初始化 */
onMounted(() => {
  const id = parseId(params.id)
  if (!id) {
    message.warning('参数错误，客户不能为空！')
    handleClose()
    return
  }
  customerId.value = id
  getDetail()
})
</script>

<template>
  <CustomerDetailsHeader :customer="detailData" :loading="loading">
    <ElButton
      v-if="permissionListRef?.validateWrite"
      v-hasPermi="['crm:customer:update']"
      type="primary"
      @click="handleEdit"
    >
      编辑
    </ElButton>
    <ElButton
      v-if="permissionListRef?.validateOwnerUser"
      v-hasPermi="['crm:customer:update']"
      type="primary"
      @click="handleTransfer"
    >
      转移
    </ElButton>
    <ElButton v-if="permissionListRef?.validateWrite" @click="handleUpdateDealStatus">
      更改成交状态
    </ElButton>
    <ElButton
      v-if="detailData.lockStatus && permissionListRef?.validateOwnerUser"
      v-hasPermi="['crm:customer:update']"
      @click="handleUnlock"
    >
      解锁
    </ElButton>
    <ElButton
      v-if="!detailData.lockStatus && permissionListRef?.validateOwnerUser"
      v-hasPermi="['crm:customer:update']"
      @click="handleLock"
    >
      锁定
    </ElButton>
    <ElButton
      v-if="!detailData.ownerUserId"
      v-hasPermi="['crm:customer:receive']"
      type="primary"
      @click="handleReceive"
    >
      领取
    </ElButton>
    <ElButton
      v-if="!detailData.ownerUserId"
      v-hasPermi="['crm:customer:distribute']"
      type="primary"
      @click="handleDistribute"
    >
      分配
    </ElButton>
    <ElButton
      v-if="detailData.ownerUserId && permissionListRef?.validateOwnerUser"
      v-hasPermi="['crm:customer:update']"
      @click="handlePutPool"
    >
      放入公海
    </ElButton>
  </CustomerDetailsHeader>
  <ElCol>
    <ElTabs>
      <ElTabPane label="跟进记录">
        <FollowUpList :biz-id="customerId" :biz-type="BizTypeEnum.CRM_CUSTOMER" />
      </ElTabPane>
      <ElTabPane label="基本信息">
        <CustomerDetailsInfo :customer="detailData" />
      </ElTabPane>
      <ElTabPane label="联系人" lazy>
        <ContactList
          :biz-id="detailData.id!"
          :customer-id="detailData.id!"
          :biz-type="BizTypeEnum.CRM_CUSTOMER"
        />
      </ElTabPane>
      <ElTabPane label="团队成员">
        <PermissionList
          ref="permissionListRef"
          :biz-id="detailData.id!"
          :biz-type="BizTypeEnum.CRM_CUSTOMER"
          :show-action="!permissionListRef?.isPool || false"
          @quit-team="handleClose"
        />
      </ElTabPane>
      <ElTabPane label="商机" lazy>
        <BusinessList
          :biz-id="detailData.id!"
          :customer-id="detailData.id!"
          :biz-type="BizTypeEnum.CRM_CUSTOMER"
        />
      </ElTabPane>
      <ElTabPane label="合同" lazy>
        <ContractList :biz-id="detailData.id!" :biz-type="BizTypeEnum.CRM_CUSTOMER" />
      </ElTabPane>
      <ElTabPane label="回款" lazy>
        <ReceivablePlanList
          :customer-id="detailData.id!"
          @create-receivable="handleCreateReceivable"
        />
        <ReceivableList ref="receivableListRef" :customer-id="detailData.id!" />
      </ElTabPane>
      <ElTabPane label="操作日志">
        <OperateLog :loading="loading" :log-list="logList" />
      </ElTabPane>
    </ElTabs>
  </ElCol>

  <!-- 表单弹窗 -->
  <CustomerForm ref="formRef" @success="getDetail" />
  <CustomerDistributeForm ref="distributeFormRef" @success="getDetail" />
  <CrmTransferForm
    ref="transferFormRef"
    :biz-type="BizTypeEnum.CRM_CUSTOMER"
    @success="handleClose"
  />
</template>
