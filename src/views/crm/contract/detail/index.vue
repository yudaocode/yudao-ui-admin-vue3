<!-- 合同详情页 -->
<script lang="ts" setup>
import type { CrmContractRespVO } from '@/api/crm/contract'
import type { CrmOperateLogRespVO } from '@/api/crm/operate-log'

import { getContract } from '@/api/crm/contract'
import { getOperateLogPage } from '@/api/crm/operate-log'
import { parseId } from '@/utils'
import { BizTypeEnum } from '@/utils/constants'
import { OperateLog } from '@/components/operate-log'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { ContractForm } from '@/views/crm/contract/components'
import { FollowUpList } from '@/views/crm/followup/components'
import { CrmTransferForm, PermissionList } from '@/views/crm/permission/components'
import { ReceivableList } from '@/views/crm/receivable/components'
import { ReceivablePlanList } from '@/views/crm/receivable/plan/components'

import ContractDetailsHeader from './modules/header.vue'
import ContractDetailsInfo from './modules/info.vue'
import ContractProductList from './modules/product-list.vue'

defineOptions({ name: 'CrmContractDetail' })
const props = defineProps<{ id?: number }>()

const route = useRoute()
const message = useMessage()
const { delView } = useTagsViewStore()
const { currentRoute } = useRouter()

const contractId = ref(0)
const loading = ref(true)
const detailData = ref<CrmContractRespVO>()
const logList = ref<CrmOperateLogRespVO[]>([])
const permissionListRef = ref<InstanceType<typeof PermissionList>>() // 团队成员列表，提供权限判断
const formRef = ref<InstanceType<typeof ContractForm>>()
const receivableListRef = ref<InstanceType<typeof ReceivableList>>()
const transferFormRef = ref<InstanceType<typeof CrmTransferForm>>()

/** 加载合同详情 */
async function getDetail() {
  loading.value = true
  try {
    detailData.value = await getContract(contractId.value)
    await getOperateLog(contractId.value)
  } finally {
    loading.value = false
  }
}

/** 加载合同操作日志 */
async function getOperateLog(contractId: number) {
  if (!contractId) {
    return
  }
  const data = await getOperateLogPage({
    bizType: BizTypeEnum.CRM_CONTRACT,
    bizId: contractId
  })
  logList.value = data.list
}

/** 编辑合同 */
function handleEdit() {
  formRef.value?.open(contractId.value)
}

/** 从回款计划创建回款 */
function handleCreateReceivable(planData: any) {
  receivableListRef.value?.createReceivable(planData)
}

/** 转移合同 */
function handleTransfer() {
  transferFormRef.value?.open(contractId.value)
}

/** 关闭当前标签页 */
function handleClose() {
  delView(unref(currentRoute))
}

/** 初始化 */
onMounted(async () => {
  const id = parseId(props.id || route.params.id)
  if (!id) {
    message.warning('参数错误，合同不能为空！')
    handleClose()
    return
  }
  contractId.value = id
  await getDetail()
})
</script>

<template>
  <ContractDetailsHeader v-if="detailData" v-loading="loading" :contract="detailData">
    <ElButton
      v-if="permissionListRef?.validateWrite"
      v-hasPermi="['crm:contract:update']"
      @click="handleEdit"
    >
      编辑
    </ElButton>
    <ElButton
      v-if="permissionListRef?.validateOwnerUser"
      v-hasPermi="['crm:contract:update']"
      type="primary"
      @click="handleTransfer"
    >
      转移
    </ElButton>
  </ContractDetailsHeader>
  <ElCol>
    <ElTabs>
      <ElTabPane label="跟进记录">
        <FollowUpList :biz-id="contractId" :biz-type="BizTypeEnum.CRM_CONTRACT" />
      </ElTabPane>
      <ElTabPane label="基本信息">
        <ContractDetailsInfo v-if="detailData" :contract="detailData" />
      </ElTabPane>
      <ElTabPane label="产品">
        <ContractProductList v-if="detailData" :contract="detailData" />
      </ElTabPane>
      <ElTabPane label="回款">
        <ReceivablePlanList
          :contract-id="detailData?.id"
          :customer-id="detailData?.customerId"
          @create-receivable="handleCreateReceivable"
        />
        <ReceivableList
          ref="receivableListRef"
          :contract-id="detailData?.id"
          :customer-id="detailData?.customerId"
        />
      </ElTabPane>
      <ElTabPane label="团队成员">
        <PermissionList
          ref="permissionListRef"
          :biz-id="detailData?.id"
          :biz-type="BizTypeEnum.CRM_CONTRACT"
          :show-action="true"
          @quit-team="handleClose"
        />
      </ElTabPane>
      <ElTabPane label="操作日志">
        <OperateLog :loading="loading" :log-list="logList" />
      </ElTabPane>
    </ElTabs>
  </ElCol>

  <!-- 表单弹窗 -->
  <ContractForm ref="formRef" @success="getDetail" />
  <CrmTransferForm
    ref="transferFormRef"
    :biz-type="BizTypeEnum.CRM_CONTRACT"
    @success="handleClose"
  />
</template>
