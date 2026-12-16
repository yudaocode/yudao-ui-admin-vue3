<!-- 联系人列表：用于客户、商机详情 -->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type {
  CrmContactBusiness2ReqVO,
  CrmContactPageReqVO,
  CrmContactRespVO
} from '@/api/crm/contact'

import {
  createContactBusinessList2,
  deleteContactBusinessList2,
  getContactPageByBusiness,
  getContactPageByCustomer
} from '@/api/crm/contact'
import { DICT_TYPE, BizTypeEnum } from '@/utils/constants'

import ContactForm from './form.vue'
import ContactListModal from './contact-list-modal.vue'

defineOptions({ name: 'CrmContactList' })

const props = defineProps<{
  bizType: number // 业务类型
  bizId: number // 业务编号
  customerId?: number // 特殊：客户编号；在【商机】详情中，可以传递客户编号，默认新建的联系人关联到该客户
  businessId?: number // 特殊：商机编号；在【商机】详情中，可以传递商机编号，默认新建的联系人关联到该商机
}>()

const message = useMessage()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<CrmContactRespVO[]>([])
const queryParams = reactive<CrmContactPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  customerId: undefined,
  businessId: undefined
})
const contactRef = ref<TableInstance>()
const formRef = ref<InstanceType<typeof ContactForm>>()
const contactModalRef = ref<InstanceType<typeof ContactListModal>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    // 置空参数
    queryParams.customerId = undefined
    // 执行查询
    let data: PageResult<CrmContactRespVO> = { list: [], total: 0 }
    switch (props.bizType) {
      case BizTypeEnum.CRM_CUSTOMER:
        queryParams.customerId = props.bizId
        data = await getContactPageByCustomer(queryParams)
        break
      case BizTypeEnum.CRM_BUSINESS:
        queryParams.businessId = props.bizId
        data = await getContactPageByBusiness(queryParams)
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

/** 新增联系人 */
function handleForm() {
  formRef.value?.open('create', undefined, props.customerId, props.businessId)
}

/** 查看联系人详情 */
function handleDetail(id: number) {
  push({ name: 'CrmContactDetail', params: { id } })
}

/** 打开联系人选择弹窗，用于关联商机 */
function handleOpenContactModal() {
  contactModalRef.value?.open()
}

/** 新增联系人与商机的关联 */
async function handleCreateContactBusiness(contactIds: number[]) {
  const data = {
    businessId: props.bizId,
    contactIds: contactIds
  } as CrmContactBusiness2ReqVO
  contactRef.value!.getSelectionRows().forEach((row: CrmContactRespVO) => {
    data.contactIds.push(row.id)
  })
  await createContactBusinessList2(data)
  // 刷新列表
  message.success('关联联系人成功')
  handleQuery()
}

/** 删除联系人与商机的关联 */
async function handleDeleteContactBusiness() {
  const data = {
    businessId: props.bizId,
    contactIds: contactRef.value!.getSelectionRows().map((row: CrmContactRespVO) => row.id)
  } as CrmContactBusiness2ReqVO
  if (data.contactIds.length === 0) {
    return message.error('未选择联系人')
  }
  await message.confirm('确定要解除选中联系人与商机的关联吗？')
  await deleteContactBusinessList2(data)
  // 刷新列表
  message.success('取关联系人成功')
  handleQuery()
}

/** 监听打开的 bizId + bizType，从而加载最新的列表 */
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
    <el-button @click="handleForm()">
      <Icon class="mr-5px" icon="system-uicons:contacts" />
      创建联系人
    </el-button>
    <el-button
      v-if="queryParams.businessId"
      v-hasPermi="['crm:contact:create-business']"
      @click="handleOpenContactModal"
    >
      <Icon class="mr-5px" icon="ep:circle-plus" />
      关联
    </el-button>
    <el-button
      v-if="queryParams.businessId"
      v-hasPermi="['crm:contact:delete-business']"
      @click="handleDeleteContactBusiness"
    >
      <Icon class="mr-5px" icon="ep:remove" />
      解除关联
    </el-button>
  </el-row>

  <!-- 列表 -->
  <ContentWrap class="mt-10px">
    <el-table
      ref="contactRef"
      v-loading="loading"
      :data="list"
      :show-overflow-tooltip="true"
      :stripe="true"
    >
      <el-table-column v-if="queryParams.businessId" type="selection" width="55" />
      <el-table-column align="center" fixed="left" label="姓名" prop="name">
        <template #default="scope">
          <el-link :underline="false" type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.name }}
          </el-link>
        </template>
      </el-table-column>
      <el-table-column align="center" label="手机号" prop="mobile" />
      <el-table-column align="center" label="职位" prop="post" />
      <el-table-column align="center" label="直属上级" prop="parentName" />
      <el-table-column align="center" label="是否关键决策人" min-width="100" prop="master">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.master" />
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加 -->
  <ContactForm ref="formRef" @success="handleRefresh" />
  <!-- 关联商机选择弹框 -->
  <ContactListModal
    v-if="customerId"
    ref="contactModalRef"
    :customer-id="customerId"
    @success="handleCreateContactBusiness"
  />
</template>
