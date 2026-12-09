<!-- 客户、联系人详情下的商机列表 -->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type { CrmBusinessPageReqVO, CrmBusinessRespVO } from '@/api/crm/business'
import type { CrmContactBusinessReqVO } from '@/api/crm/contact'

import { getBusinessPageByContact, getBusinessPageByCustomer } from '@/api/crm/business'
import { createContactBusinessList, deleteContactBusinessList } from '@/api/crm/contact'
import { BizTypeEnum } from '@/api/crm/permission'
import { erpPriceTableColumnFormatter } from '@/utils'

import BusinessForm from './form.vue'
import BusinessListModal from './business-list-modal.vue'

defineOptions({ name: 'CrmBusinessList' })
const props = defineProps<{
  bizType: number // 业务类型
  bizId: number // 业务编号
  customerId?: number // 关联联系人与商机时，需要传入 customerId 进行筛选
  contactId?: number // 特殊：联系人编号；在【联系人】详情中，可以传递联系人编号，默认新建的商机关联到该联系人
}>()

const message = useMessage()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<CrmBusinessRespVO[]>([])
const queryParams = reactive<CrmBusinessPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  customerId: undefined,
  contactId: undefined
})
const formRef = ref<InstanceType<typeof BusinessForm>>()
const businessModalRef = ref<InstanceType<typeof BusinessListModal>>()
const businessRef = ref<TableInstance>() // 商机表格，读取勾选行

/** 刷新列表：按业务类型查询客户或联系人下的商机 */
async function handleRefresh() {
  loading.value = true
  try {
    // 置空参数
    queryParams.customerId = undefined
    queryParams.contactId = undefined
    let data: PageResult<CrmBusinessRespVO[]> = { list: [], total: 0 }
    switch (props.bizType) {
      case BizTypeEnum.CRM_CUSTOMER:
        queryParams.customerId = props.bizId
        data = await getBusinessPageByCustomer(queryParams)
        break
      case BizTypeEnum.CRM_CONTACT:
        queryParams.contactId = props.bizId
        data = await getBusinessPageByContact(queryParams)
        break
      default:
        return
    }
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 新增商机，预填当前客户和联系人 */
function handleForm() {
  formRef.value?.open('create', undefined, props.customerId, props.contactId)
}

/** 查看商机详情 */
function handleDetail(id: number) {
  push({ name: 'CrmBusinessDetail', params: { id } })
}

/** 打开关联商机弹窗 */
function handleBusinessModal() {
  businessModalRef.value?.open()
}

/** 关联商机：弹窗选中的商机与列表中勾选的商机一起关联到联系人 */
async function handleRelateBusiness(businessIds: number[]) {
  const data = {
    contactId: props.bizId,
    businessIds: businessIds
  } as CrmContactBusinessReqVO
  businessRef.value!.getSelectionRows().forEach((row: CrmBusinessRespVO) => {
    data.businessIds.push(row.id)
  })
  await createContactBusinessList(data)
  message.success('关联商机成功')
  // 刷新列表
  handleQuery()
}

/** 解除联系人与勾选商机的关联 */
async function handleUnrelateBusiness() {
  const data = {
    contactId: props.bizId,
    businessIds: businessRef
      .value!.getSelectionRows()
      .map((row: CrmBusinessRespVO) => row.id)
  } as CrmContactBusinessReqVO
  if (data.businessIds.length === 0) {
    return message.error('未选择商机')
  }
  await deleteContactBusinessList(data)
  message.success('取关商机成功')
  // 刷新列表
  handleQuery()
}

/** 监听 bizId + bizType，加载最新的列表 */
watch(
  () => [props.bizId, props.bizType],
  () => {
    handleQuery()
  },
  { immediate: true, deep: true }
)
</script>

<template>
  <!-- 操作栏 -->
  <el-row justify="end">
    <el-button @click="handleForm">
      <Icon class="mr-5px" icon="ep:opportunity" />
      创建商机
    </el-button>
    <el-button
      @click="handleBusinessModal"
      v-hasPermi="['crm:contact:create-business']"
      v-if="queryParams.contactId"
    >
      <Icon class="mr-5px" icon="ep:circle-plus" />关联
    </el-button>
    <el-button
      @click="handleUnrelateBusiness"
      v-hasPermi="['crm:contact:delete-business']"
      v-if="queryParams.contactId"
    >
      <Icon class="mr-5px" icon="ep:remove" />解除关联
    </el-button>
  </el-row>

  <!-- 列表 -->
  <ContentWrap class="mt-10px">
    <el-table
      ref="businessRef"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
    >
      <el-table-column type="selection" width="55" v-if="queryParams.contactId" />
      <el-table-column label="商机名称" fixed="left" align="center" prop="name">
        <template #default="scope">
          <el-link type="primary" :underline="false" @click="handleDetail(scope.row.id)">
            {{ scope.row.name }}
          </el-link>
        </template>
      </el-table-column>
      <el-table-column
        label="商机金额"
        align="center"
        prop="price"
        :formatter="erpPriceTableColumnFormatter"
      />
      <el-table-column label="客户名称" align="center" prop="customerName" />
      <el-table-column label="商机组" align="center" prop="statusTypeName" />
      <el-table-column label="商机阶段" align="center" prop="statusName" />
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <BusinessForm ref="formRef" @success="handleRefresh" />
  <!-- 关联商机选择弹窗 -->
  <BusinessListModal
    ref="businessModalRef"
    :customer-id="props.customerId!"
    @success="handleRelateBusiness"
  />
</template>
