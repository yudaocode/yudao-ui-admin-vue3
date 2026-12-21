<!-- 销售退货新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ErpAccountRespVO } from '@/api/erp/finance/account'
import type { ErpCustomerRespVO } from '@/api/erp/sale/customer'
import type { ErpSaleOrderRespVO, SaleOrderItemVO } from '@/api/erp/sale/order'
import type { ErpSaleReturnRespVO, ErpSaleReturnSaveReqVO } from '@/api/erp/sale/return'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getAccountSimpleList } from '@/api/erp/finance/account'
import { getCustomerSimpleList } from '@/api/erp/sale/customer'
import { createSaleReturn, getSaleReturn, updateSaleReturn } from '@/api/erp/sale/return'
import { getSimpleUserList } from '@/api/system/user'
import { formatYuan, multiplyAmount, percentToRatio } from '@/utils'

import SaleReturnItemForm from './item-form.vue'
import SaleOrderReturnEnableList from './sale-order-select.vue'

/** 销售退货表单数据：金额参与实时计算，明细为前端表单行 */
type SaleReturnFormData = Omit<Partial<ErpSaleReturnRespVO>, 'items'> &
  Pick<ErpSaleReturnRespVO, 'discountPercent' | 'discountPrice' | 'totalPrice' | 'otherPrice'> & {
    items: SaleOrderItemVO[]
  }

defineOptions({ name: 'SaleReturnForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单类型：create 新增；update 编辑；detail 详情
const title = computed(() => (formType.value ? t('action.' + formType.value) : ''))
const formLoading = ref(false)
const formData = ref<SaleReturnFormData>({
  id: undefined as number | undefined,
  customerId: undefined as number | undefined,
  accountId: undefined as number | undefined,
  saleUserId: undefined as number | undefined,
  orderId: undefined as number | undefined,
  returnTime: undefined,
  remark: undefined as string | undefined,
  fileUrl: '',
  discountPercent: 0,
  discountPrice: 0,
  totalPrice: 0,
  otherPrice: 0,
  orderNo: undefined as string | undefined,
  items: [] as SaleOrderItemVO[],
  no: undefined as string | undefined
})
const formRules = reactive<FormRules<SaleReturnFormData>>({
  customerId: [{ required: true, message: '客户不能为空', trigger: 'change' }],
  returnTime: [{ required: true, message: '退货时间不能为空', trigger: 'blur' }],
  accountId: [{ required: true, message: '结算账户不能为空', trigger: 'change' }]
})
const disabled = computed(() => formType.value === 'detail')
const formRef = ref<FormInstance>()
const customerList = ref<ErpCustomerRespVO[]>([])
const accountList = ref<ErpAccountRespVO[]>([])
const userList = ref<UserSimpleRespVO[]>([])
const subTabsName = ref('item')
const itemFormRef = ref<InstanceType<typeof SaleReturnItemForm>>()
const saleOrderReturnEnableListRef = ref<InstanceType<typeof SaleOrderReturnEnableList>>()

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
    formData.value.totalPrice = totalPrice - discountPrice + val.otherPrice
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
      const data = await getSaleReturn(id)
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
  customerList.value = await getCustomerSimpleList()
  userList.value = await getSimpleUserList()
  accountList.value = await getAccountSimpleList()
  const defaultAccount = accountList.value.find((item) => item.defaultStatus)
  if (!id && defaultAccount) {
    formData.value.accountId = defaultAccount.id
  }
}

/** 打开可退货的订单列表 */
function openSaleOrderReturnEnableList() {
  saleOrderReturnEnableListRef.value?.open()
}

/** 选择销售订单后回填退货单 */
function handleSaleOrderChange(order: ErpSaleOrderRespVO) {
  // 将订单设置到退货单
  formData.value.orderId = order.id
  formData.value.orderNo = order.no
  formData.value.customerId = order.customerId
  formData.value.accountId = order.accountId ?? formData.value.accountId
  formData.value.saleUserId = order.saleUserId
  formData.value.discountPercent = order.discountPercent ?? 0
  formData.value.remark = order.remark
  formData.value.fileUrl = order.fileUrl ?? ''
  // 将订单项设置到退货单项
  const items = order.items as SaleOrderItemVO[]
  items.forEach((item) => {
    item.count = (item.outCount ?? 0) - (item.returnCount ?? 0)
    item.orderItemId = item.id
    item.id = undefined
  })
  formData.value.items = items.filter((item) => item.count > 0)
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
    const data = formData.value as ErpSaleReturnSaveReqVO
    if (formType.value === 'create') {
      await createSaleReturn(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateSaleReturn(data)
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
    orderId: undefined as number | undefined,
    returnTime: undefined,
    remark: undefined as string | undefined,
    fileUrl: '',
    discountPercent: 0,
    discountPrice: 0,
    totalPrice: 0,
    otherPrice: 0,
    orderNo: undefined,
    items: [] as SaleOrderItemVO[],
    no: undefined
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="1440">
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
          <ElFormItem label="退货单号" prop="no">
            <ElInput disabled v-model="formData.no" placeholder="保存时自动生成" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="退货时间" prop="returnTime">
            <ElDatePicker
              v-model="formData.returnTime"
              type="date"
              value-format="x"
              placeholder="选择退货时间"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="关联订单" prop="orderNo">
            <ElInput v-model="formData.orderNo" readonly>
              <template #append>
                <ElButton @click="openSaleOrderReturnEnableList">
                  <Icon icon="ep:search" /> 选择
                </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="客户" prop="customerId">
            <ElSelect
              v-model="formData.customerId"
              clearable
              filterable
              disabled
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
          <ElTabPane label="退货产品清单" name="item">
            <SaleReturnItemForm ref="itemFormRef" :items="formData.items" :disabled="disabled" />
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
          <ElFormItem label="退款优惠" prop="discountPrice">
            <ElInput disabled v-model="formData.discountPrice" :formatter="formatYuan" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="优惠后金额">
            <ElInput
              disabled
              :model-value="formData.totalPrice - formData.otherPrice"
              :formatter="formatYuan"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="其它费用" prop="otherPrice">
            <ElInputNumber
              v-model="formData.otherPrice"
              controls-position="right"
              :min="0"
              :precision="2"
              placeholder="请输入其它费用"
              class="!w-1/1"
            />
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
          <ElFormItem label="应退金额" prop="totalPrice">
            <ElInput disabled v-model="formData.totalPrice" :formatter="formatYuan" />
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

  <!-- 可退货的订单列表 -->
  <SaleOrderReturnEnableList ref="saleOrderReturnEnableListRef" @success="handleSaleOrderChange" />
</template>
