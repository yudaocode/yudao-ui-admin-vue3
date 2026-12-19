<!-- 商机详情页 -->
<script lang="ts" setup>
import type { CrmBusinessRespVO } from '@/api/crm/business'
import type { CrmOperateLogRespVO } from '@/api/crm/operate-log'

import { getBusiness } from '@/api/crm/business'
import { getOperateLogPage } from '@/api/crm/operate-log'
import { parseId } from '@/utils'
import { BizTypeEnum } from '@/utils/constants'
import { OperateLog } from '@/components/operate-log'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { BusinessForm } from '@/views/crm/business/components'
import { ContactList } from '@/views/crm/contact/components'
import { ContractList } from '@/views/crm/contract/components'
import { FollowUpList } from '@/views/crm/followup/components'
import { CrmTransferForm, PermissionList } from '@/views/crm/permission/components'

import BusinessDetailsHeader from './modules/header.vue'
import BusinessDetailsInfo from './modules/info.vue'
import BusinessProductList from './modules/product-list.vue'
import BusinessUpdateStatusForm from './modules/status-form.vue'

defineOptions({ name: 'CrmBusinessDetail' })

const message = useMessage()
const { params } = useRoute()
const { delView } = useTagsViewStore()
const { currentRoute } = useRouter()

const businessId = ref(0)
const loading = ref(true)
const detailData = ref<CrmBusinessRespVO>({} as CrmBusinessRespVO)
const logList = ref<CrmOperateLogRespVO[]>([])
const permissionListRef = ref<InstanceType<typeof PermissionList>>() // 团队成员列表，提供权限判断
const formRef = ref<InstanceType<typeof BusinessForm>>()
const statusFormRef = ref<InstanceType<typeof BusinessUpdateStatusForm>>()
const transferFormRef = ref<InstanceType<typeof CrmTransferForm>>()

/** 加载商机详情 */
async function getDetail() {
  loading.value = true
  try {
    detailData.value = await getBusiness(businessId.value)
    await getOperateLog(businessId.value)
  } finally {
    loading.value = false
  }
}

/** 加载商机操作日志 */
async function getOperateLog(id: number) {
  if (!id) {
    return
  }
  const data = await getOperateLogPage({
    bizType: BizTypeEnum.CRM_BUSINESS,
    bizId: id
  })
  logList.value = data.list
}

/** 编辑商机 */
function handleEdit() {
  formRef.value?.open(detailData.value.id)
}

/** 变更商机状态 */
function handleStatusForm() {
  statusFormRef.value?.open(detailData.value)
}

/** 转移商机 */
function handleTransfer() {
  transferFormRef.value?.open(detailData.value.id)
}

/** 关闭当前标签页 */
function handleClose() {
  delView(unref(currentRoute))
}

/** 初始化 */
onMounted(async () => {
  const id = parseId(params.id)
  if (!id) {
    message.warning('参数错误，商机不能为空！')
    handleClose()
    return
  }
  businessId.value = id
  await getDetail()
})
</script>

<template>
  <BusinessDetailsHeader v-loading="loading" :business="detailData">
    <el-button
      v-if="permissionListRef?.validateWrite"
      v-hasPermi="['crm:business:update']"
      @click="handleEdit"
    >
      编辑
    </el-button>
    <el-button
      v-if="permissionListRef?.validateWrite"
      v-hasPermi="['crm:business:update']"
      :disabled="!!detailData.endStatus"
      type="success"
      @click="handleStatusForm()"
    >
      变更商机状态
    </el-button>
    <el-button
      v-if="permissionListRef?.validateOwnerUser"
      v-hasPermi="['crm:business:update']"
      type="primary"
      @click="handleTransfer"
    >
      转移
    </el-button>
  </BusinessDetailsHeader>
  <el-col>
    <el-tabs>
      <el-tab-pane label="跟进记录">
        <FollowUpList :biz-id="businessId" :biz-type="BizTypeEnum.CRM_BUSINESS" />
      </el-tab-pane>
      <el-tab-pane label="详细资料">
        <BusinessDetailsInfo :business="detailData" />
      </el-tab-pane>
      <el-tab-pane label="联系人" lazy>
        <ContactList
          :biz-id="detailData.id!"
          :biz-type="BizTypeEnum.CRM_BUSINESS"
          :business-id="detailData.id"
          :customer-id="detailData.customerId"
        />
      </el-tab-pane>
      <el-tab-pane label="产品">
        <BusinessProductList :business="detailData" />
      </el-tab-pane>
      <el-tab-pane label="合同" lazy>
        <ContractList :biz-id="detailData.id!" :biz-type="BizTypeEnum.CRM_BUSINESS" />
      </el-tab-pane>
      <el-tab-pane label="操作日志">
        <OperateLog :loading="loading" :log-list="logList" />
      </el-tab-pane>
      <el-tab-pane label="团队成员">
        <PermissionList
          ref="permissionListRef"
          :biz-id="detailData.id!"
          :biz-type="BizTypeEnum.CRM_BUSINESS"
          :show-action="true"
          @quit-team="handleClose"
        />
      </el-tab-pane>
    </el-tabs>
  </el-col>

  <!-- 表单弹窗 -->
  <BusinessForm ref="formRef" @success="getDetail" />
  <BusinessUpdateStatusForm ref="statusFormRef" @success="getDetail" />
  <CrmTransferForm
    ref="transferFormRef"
    :biz-type="BizTypeEnum.CRM_BUSINESS"
    @success="handleClose"
  />
</template>
