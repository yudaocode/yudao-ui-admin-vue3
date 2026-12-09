<!-- 联系人关联商机的选择弹窗 -->
<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'

import type { CrmBusinessPageReqVO, CrmBusinessRespVO } from '@/api/crm/business'

import { getBusinessPageByCustomer } from '@/api/crm/business'
import { erpPriceTableColumnFormatter } from '@/utils'

import BusinessForm from './form.vue'

defineOptions({ name: 'BusinessListModal' })
const props = defineProps<{
  customerId: number
}>()
const emit = defineEmits<{ success: [businessIds: number[], rows: CrmBusinessRespVO[]] }>()

const message = useMessage()
const { push } = useRouter()

const dialogVisible = ref(false)
const loading = ref(true)
const total = ref(0)
const list = ref<CrmBusinessRespVO[]>([])
const queryFormRef = ref<FormInstance>()
const formLoading = ref(false)
const queryParams = reactive<CrmBusinessPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  customerId: props.customerId
})
const formRef = ref<InstanceType<typeof BusinessForm>>()
const businessRef = ref<TableInstance>() // 商机表格，读取勾选行

/** 打开弹窗 */
async function open() {
  dialogVisible.value = true
  queryParams.customerId = props.customerId // 打开时同步最新的 customerId
  await handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getBusinessPageByCustomer(queryParams)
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

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增商机 */
function handleForm() {
  formRef.value?.open('create')
}

/** 查看商机详情 */
function handleDetail(id: number) {
  push({ name: 'CrmBusinessDetail', params: { id } })
}

/** 读取表格勾选的商机行（表格数据源为 CrmBusinessRespVO） */
function getSelectedBusinessRows() {
  return businessRef.value!.getSelectionRows() as CrmBusinessRespVO[]
}

/** 提交勾选的商机 */
async function submitForm() {
  const businessIds = getSelectedBusinessRows().map((row) => row.id)
  if (businessIds.length === 0) {
    return message.error('未选择商机')
  }
  dialogVisible.value = false
  emit('success', businessIds, getSelectedBusinessRows())
}

defineExpose({ open })
</script>

<template>
  <Dialog title="关联商机" v-model="dialogVisible">
    <!-- 搜索 -->
    <ContentWrap>
      <el-form
        class="-mb-15px"
        :model="queryParams"
        ref="queryFormRef"
        :inline="true"
        label-width="68px"
      >
        <el-form-item label="商机名称" prop="name">
          <el-input
            v-model="queryParams.name"
            placeholder="请输入商机名称"
            clearable
            @keyup.enter="handleQuery"
            class="!w-240px"
          />
        </el-form-item>
        <el-form-item>
          <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
          <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
          <el-button type="primary" @click="handleForm()" v-hasPermi="['crm:business:create']">
            <Icon icon="ep:plus" class="mr-5px" /> 新增
          </el-button>
        </el-form-item>
      </el-form>
    </ContentWrap>

    <!-- 列表 -->
    <ContentWrap class="mt-10px">
      <el-table
        v-loading="loading"
        ref="businessRef"
        :data="list"
        :stripe="true"
        :show-overflow-tooltip="true"
      >
        <el-table-column type="selection" width="55" />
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
          prop="totalPrice"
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
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>

    <!-- 表单弹窗 -->
    <BusinessForm ref="formRef" @success="handleRefresh" />
  </Dialog>
</template>
