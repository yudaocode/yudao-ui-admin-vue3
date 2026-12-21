<!-- 收款单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ErpAccountRespVO } from '@/api/erp/finance/account'
import type { ErpFinanceReceiptRespVO, ErpFinanceReceiptSaveReqVO } from '@/api/erp/finance/receipt'
import type { ErpCustomerRespVO } from '@/api/erp/sale/customer'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getAccountSimpleList } from '@/api/erp/finance/account'
import {
  createFinanceReceipt,
  getFinanceReceipt,
  updateFinanceReceipt
} from '@/api/erp/finance/receipt'
import { getCustomerSimpleList } from '@/api/erp/sale/customer'
import { getSimpleUserList } from '@/api/system/user'
import { formatYuan } from '@/utils'

import FinanceReceiptItemForm from './item-form.vue'

/** 收款单表单数据：金额参与实时计算 */
type FinanceReceiptFormData = Partial<ErpFinanceReceiptRespVO> &
  Pick<ErpFinanceReceiptRespVO, 'totalPrice' | 'discountPrice' | 'receiptPrice' | 'items'> & {
    fileUrl?: string // 附件地址，前端独有字段，后端不返回
  }

defineOptions({ name: 'FinanceReceiptForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单类型：create 新增；update 编辑；detail 详情
const title = computed(() => (formType.value ? t('action.' + formType.value) : ''))
const formLoading = ref(false)
const formData = ref<FinanceReceiptFormData>(buildDefaultData())
const formRules = reactive<FormRules<ErpFinanceReceiptSaveReqVO>>({
  customerId: [{ required: true, message: '客户不能为空', trigger: 'change' }],
  receiptTime: [{ required: true, message: '收款时间不能为空', trigger: 'blur' }],
  accountId: [{ required: true, message: '收款账户不能为空', trigger: 'change' }],
  discountPrice: [{ required: true, message: '优惠金额不能为空', trigger: 'blur' }]
})
const disabled = computed(() => formType.value === 'detail')
const formRef = ref<FormInstance>()
const customerList = ref<ErpCustomerRespVO[]>([])
const accountList = ref<ErpAccountRespVO[]>([])
const userList = ref<UserSimpleRespVO[]>([])
const subTabsName = ref('item')
const itemFormRef = ref<InstanceType<typeof FinanceReceiptItemForm>>()

/** 构建默认表单数据 */
function buildDefaultData(): FinanceReceiptFormData {
  return {
    id: undefined,
    customerId: undefined,
    accountId: undefined,
    financeUserId: undefined,
    receiptTime: undefined,
    remark: undefined,
    fileUrl: '',
    totalPrice: 0,
    discountPrice: 0,
    receiptPrice: 0,
    items: [],
    no: undefined // 收款单号，后端返回
  }
}

watch(
  () => formData.value,
  (val) => {
    if (!val) {
      return
    }
    const totalPrice = val.items.reduce((prev, curr) => prev + (curr.receiptPrice || 0), 0)
    formData.value.totalPrice = totalPrice
    formData.value.receiptPrice = totalPrice - val.discountPrice
  },
  { deep: true }
)

/** 打开表单 */
async function open(type: string, id?: number) {
  formType.value = type
  resetForm()
  dialogVisible.value = true
  if (id) {
    formLoading.value = true
    try {
      const data = await getFinanceReceipt(id)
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
  // 加载客户列表
  customerList.value = await getCustomerSimpleList()
  // 加载用户列表
  userList.value = await getSimpleUserList()
  // 加载账户列表
  accountList.value = await getAccountSimpleList()
  const defaultAccount = accountList.value.find((item) => item.defaultStatus)
  if (!id && defaultAccount) {
    formData.value.accountId = defaultAccount.id
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!formData.value.items.length) {
    return message.warning('收款项列表不能为空')
  }
  if (!(await itemFormRef.value?.validate())) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as ErpFinanceReceiptSaveReqVO
    if (formType.value === 'create') {
      await createFinanceReceipt(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateFinanceReceipt(data)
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
  formData.value = buildDefaultData()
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
          <ElFormItem label="收款单号" prop="no">
            <ElInput disabled v-model="formData.no" placeholder="保存时自动生成" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="收款时间" prop="receiptTime">
            <ElDatePicker
              v-model="formData.receiptTime"
              type="date"
              value-format="x"
              placeholder="选择收款时间"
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
          <ElFormItem label="财务人员" prop="financeUserId">
            <ElSelect
              v-model="formData.financeUserId"
              clearable
              filterable
              placeholder="请选择财务人员"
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
          <ElTabPane label="销售出库、退货单" name="item">
            <FinanceReceiptItemForm
              ref="itemFormRef"
              :customer-id="formData.customerId"
              :items="formData.items"
              :disabled="disabled"
            />
          </ElTabPane>
        </ElTabs>
      </ContentWrap>
      <ElRow :gutter="20">
        <ElCol :span="8">
          <ElFormItem label="收款账户" prop="accountId">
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
          <ElFormItem label="合计收款" prop="totalPrice">
            <ElInput disabled v-model="formData.totalPrice" :formatter="formatYuan" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="优惠金额" prop="discountPrice">
            <ElInputNumber
              v-model="formData.discountPrice"
              controls-position="right"
              :precision="2"
              placeholder="请输入优惠金额"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="实际收款">
            <ElInput disabled v-model="formData.receiptPrice" :formatter="formatYuan" />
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
</template>
