<!-- 销售订单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ErpAccountRespVO } from '@/api/erp/finance/account'
import type { ErpCustomerRespVO } from '@/api/erp/sale/customer'
import type {
  ErpImportRespVO,
  ErpSaleOrderRespVO,
  ErpSaleOrderSaveReqVO,
  SaleOrderItemVO
} from '@/api/erp/sale/order'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getSimpleAccountList } from '@/api/erp/finance/account'
import { getSimpleCustomerList } from '@/api/erp/sale/customer'
import {
  createSaleOrder,
  getSaleOrder,
  importSaleOrderItem,
  importSaleOrderItemTemplate,
  updateSaleOrder
} from '@/api/erp/sale/order'
import { getSimpleUserList } from '@/api/system/user'
import { ExcelImportForm, formatExcelImportFailures } from '@/components/excel-import-form'
import { formatYuan, multiplyAmount, percentToRatio } from '@/utils'

import SaleOrderItemForm from './item-form.vue'

/** 销售订单表单数据：金额参与实时计算，明细为前端表单行 */
type SaleOrderFormData = Omit<Partial<ErpSaleOrderRespVO>, 'items'> &
  Pick<ErpSaleOrderRespVO, 'discountPercent' | 'discountPrice' | 'totalPrice' | 'depositPrice'> & {
    items: SaleOrderItemVO[]
  }

defineOptions({ name: 'SaleOrderForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单类型：create 新增；update 编辑；detail 详情
const title = computed(() => (formType.value ? t('action.' + formType.value) : ''))
const formLoading = ref(false)
const formData = ref<SaleOrderFormData>({
  id: undefined as number | undefined,
  customerId: undefined as number | undefined,
  accountId: undefined as number | undefined,
  saleUserId: undefined as number | undefined,
  orderTime: undefined,
  remark: undefined as string | undefined,
  fileUrl: '',
  discountPercent: 0,
  discountPrice: 0,
  totalPrice: 0,
  depositPrice: 0,
  items: [] as SaleOrderItemVO[],
  no: undefined as string | undefined
})
const formRules = reactive<FormRules<SaleOrderFormData>>({
  customerId: [{ required: true, message: '客户不能为空', trigger: 'change' }],
  orderTime: [{ required: true, message: '订单时间不能为空', trigger: 'blur' }]
})
const disabled = computed(() => formType.value === 'detail')
const formRef = ref<FormInstance>()
const customerList = ref<ErpCustomerRespVO[]>([])
const accountList = ref<ErpAccountRespVO[]>([])
const userList = ref<UserSimpleRespVO[]>([])
const subTabsName = ref('item')
const itemFormRef = ref<InstanceType<typeof SaleOrderItemForm>>()
const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

watch(
  () => formData.value,
  (val) => {
    if (!val) {
      return
    }
    const totalPrice = val.items.reduce((prev, curr) => prev + (curr.totalPrice || 0), 0)
    const discountPrice =
      val.discountPercent != null
        ? (multiplyAmount(totalPrice, percentToRatio(val.discountPercent)) ?? 0)
        : 0
    formData.value.discountPrice = discountPrice
    formData.value.totalPrice = totalPrice - discountPrice
  },
  { deep: true }
)

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getSaleOrder(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  customerList.value = await getSimpleCustomerList()
  userList.value = await getSimpleUserList()
  accountList.value = await getSimpleAccountList()
  const defaultAccount = accountList.value.find((item) => item.defaultStatus)
  if (!id && defaultAccount) {
    formData.value.accountId = defaultAccount.id
  }
}

/** 导入销售订单明细 */
function handleImport() {
  importFormRef.value?.open()
}

/** 拼接明细导入结果，失败原因最多展示 10 条 */
function formatImportItemsResult(result: ErpImportRespVO) {
  let text = '成功解析明细：' + result.rows.length + ' 条；'
  text += '\n失败数量：' + Object.keys(result.failureNames).length + ' 条;'
  return text + formatExcelImportFailures(result.failureNames, 10)
}

/** 导入明细：把后端解析的明细行追加到当前表单，并移除默认空行 */
function handleImportItems(result: ErpImportRespVO) {
  const rows = result.rows
  if (rows.length === 0) {
    return
  }
  // 新增表单默认初始化一行未选择产品的空行，导入时将其移除
  const validItems = (formData.value.items || []).filter((item) => item.productId)
  formData.value.items = [...validItems, ...rows]
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!(await itemFormRef.value?.validate())) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as ErpSaleOrderSaveReqVO
    if (formType.value === 'create') {
      await createSaleOrder(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateSaleOrder(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined as number | undefined,
    customerId: undefined as number | undefined,
    accountId: undefined as number | undefined,
    saleUserId: undefined as number | undefined,
    orderTime: undefined,
    remark: undefined as string | undefined,
    fileUrl: '',
    discountPercent: 0,
    discountPrice: 0,
    totalPrice: 0,
    depositPrice: 0,
    items: [] as SaleOrderItemVO[],
    no: undefined
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="1080">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
      :disabled="disabled"
    >
      <ElRow :gutter="20">
        <ElCol :span="8">
          <ElFormItem label="订单单号" prop="no">
            <ElInput disabled v-model="formData.no" placeholder="保存时自动生成" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="订单时间" prop="orderTime">
            <ElDatePicker
              v-model="formData.orderTime"
              type="date"
              value-format="x"
              placeholder="选择订单时间"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="客户" prop="customerId">
            <ElSelect
              v-model="formData.customerId"
              clearable
              filterable
              placeholder="请选择客户"
              class="!w-1/1"
            >
              <ElOption
                v-for="item in customerList"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="销售人员" prop="saleUserId">
            <ElSelect
              v-model="formData.saleUserId"
              clearable
              filterable
              placeholder="请选择销售人员"
              class="!w-1/1"
            >
              <ElOption
                v-for="item in userList"
                :key="item.id"
                :label="item.nickname"
                :value="item.id"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="16">
          <ElFormItem label="备注" prop="remark">
            <ElInput type="textarea" v-model="formData.remark" :rows="1" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="附件" prop="fileUrl">
            <FileUpload :show-description="false" v-model="formData.fileUrl" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 子表的表单 -->
      <ContentWrap>
        <ElTabs v-model="subTabsName" class="-mt-15px -mb-10px">
          <ElTabPane label="订单产品清单" name="item">
            <SaleOrderItemForm
              ref="itemFormRef"
              :items="formData.items"
              :disabled="disabled"
              @import="handleImport"
            />
          </ElTabPane>
        </ElTabs>
      </ContentWrap>
      <ElRow :gutter="20">
        <ElCol :span="8">
          <ElFormItem label="优惠率（%）" prop="discountPercent">
            <ElInputNumber
              v-model="formData.discountPercent"
              controls-position="right"
              :min="0"
              :precision="2"
              placeholder="请输入优惠率"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="收款优惠" prop="discountPrice">
            <ElInput disabled v-model="formData.discountPrice" :formatter="formatYuan" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="优惠后金额">
            <ElInput disabled v-model="formData.totalPrice" :formatter="formatYuan" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="结算账户" prop="accountId">
            <ElSelect
              v-model="formData.accountId"
              clearable
              filterable
              placeholder="请选择结算账户"
              class="!w-1/1"
            >
              <ElOption
                v-for="item in accountList"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="收取订金" prop="depositPrice">
            <ElInputNumber
              v-model="formData.depositPrice"
              controls-position="right"
              :min="0"
              :precision="2"
              placeholder="请输入收取订金"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading" v-if="!disabled">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
  <ExcelImportForm
    ref="importFormRef"
    title="销售订单明细导入"
    :import-api="importSaleOrderItem"
    :template-api="importSaleOrderItemTemplate"
    template-file-name="销售订单明细导入模板.xls"
    :format-result="formatImportItemsResult"
    @success="handleImportItems"
  />
</template>
