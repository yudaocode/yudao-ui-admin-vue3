<!-- 客户限制配置列表 -->
<script lang="ts" setup>
import type { CrmCustomerLimitConfigRespVO } from '@/api/crm/customer/limit-config'

import {
  deleteCustomerLimitConfig,
  getCustomerLimitConfigPage
} from '@/api/crm/customer/limit-config'
import { DICT_TYPE, LimitConfType } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

import CustomerLimitConfigForm from './form.vue'

defineOptions({ name: 'CustomerLimitConfigList' })

const { confType } = defineProps<{ confType: LimitConfType }>()

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<CrmCustomerLimitConfigRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  type: confType
})
const formRef = ref<InstanceType<typeof CustomerLimitConfigForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCustomerLimitConfigPage(queryParams)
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

/** 新增或编辑客户限制配置 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, confType, id)
}

/** 删除客户限制配置 */
async function handleDelete(id: number) {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await deleteCustomerLimitConfig(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
})
</script>

<template>
  <el-button plain @click="handleQuery"> <Icon icon="ep:refresh" class="mr-5px" /> 刷新 </el-button>
  <el-button
    type="primary"
    plain
    @click="handleForm('create')"
    v-hasPermi="['crm:customer-limit-config:create']"
  >
    <Icon icon="ep:plus" class="mr-5px" /> 新增
  </el-button>
  <el-table
    v-loading="loading"
    :data="list"
    :stripe="true"
    :show-overflow-tooltip="true"
    class="mt-4"
  >
    <el-table-column label="编号" align="center" prop="id" />
    <el-table-column
      label="规则适用人群"
      align="center"
      :formatter="(row) => row.users?.map((user: any) => user.nickname).join('，')"
    />
    <el-table-column
      label="规则适用部门"
      align="center"
      :formatter="(row) => row.depts?.map((dept: any) => dept.name).join('，')"
    />
    <el-table-column
      :label="
        confType === LimitConfType.CUSTOMER_QUANTITY_LIMIT ? '拥有客户数上限' : '锁定客户数上限'
      "
      align="center"
      prop="maxCount"
    />
    <el-table-column
      v-if="confType === LimitConfType.CUSTOMER_QUANTITY_LIMIT"
      label="成交客户是否占用拥有客户数"
      align="center"
      prop="dealCountEnabled"
      min-width="100"
    >
      <template #default="scope">
        <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.dealCountEnabled" />
      </template>
    </el-table-column>
    <el-table-column
      label="创建时间"
      align="center"
      prop="createTime"
      :formatter="dateTimeColumnFormatter"
      width="180px"
    />
    <el-table-column label="操作" align="center" min-width="110" fixed="right">
      <template #default="scope">
        <el-button
          link
          type="primary"
          @click="handleForm('update', scope.row.id)"
          v-hasPermi="['crm:customer-limit-config:update']"
        >
          编辑
        </el-button>
        <el-button
          link
          type="danger"
          @click="handleDelete(scope.row.id)"
          v-hasPermi="['crm:customer-limit-config:delete']"
        >
          删除
        </el-button>
      </template>
    </el-table-column>
  </el-table>
  <!-- 分页 -->
  <Pagination
    :total="total"
    v-model:page="queryParams.pageNo"
    v-model:limit="queryParams.pageSize"
    @pagination="handleRefresh"
  />

  <!-- 表单弹窗 -->
  <CustomerLimitConfigForm ref="formRef" @success="handleRefresh" />
</template>
