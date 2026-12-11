<!-- 合同新增和编辑表单（含产品清单） -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { CrmBusinessRespVO } from '@/api/crm/business'
import type { CrmContactRespVO } from '@/api/crm/contact'
import type { CrmContractRespVO, CrmContractSaveReqVO } from '@/api/crm/contract'
import type { CrmCustomerRespVO } from '@/api/crm/customer'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getBusiness, getSimpleBusinessList } from '@/api/crm/business'
import { getSimpleContactList } from '@/api/crm/contact'
import { createContract, getContract, updateContract } from '@/api/crm/contract'
import { getSimpleCustomerList } from '@/api/crm/customer'
import { getSimpleUserList } from '@/api/system/user'
import { erpPriceInputFormatter, erpPriceMultiply } from '@/utils'
import { getCurrentUserId } from '@/utils/auth'

import ContractProductForm from './product-form.vue'

type ContractProduct = NonNullable<CrmContractRespVO['products']>[number]
type ContractFormData = Partial<CrmContractRespVO> & { products: ContractProduct[] }

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const title = computed(() => `${formType.value === 'create' ? '新增' : '编辑'}合同`)
const formLoading = ref(false)
/** 默认表单数据；products 每次新建数组，避免子表 push 污染默认值 */
function buildDefaultData(): ContractFormData {
  return {
    id: undefined,
    no: undefined,
    name: undefined,
    customerId: undefined,
    businessId: undefined,
    orderDate: undefined,
    startTime: undefined,
    endTime: undefined,
    signUserId: undefined,
    signContactId: undefined,
    ownerUserId: undefined,
    discountPercent: 0,
    totalProductPrice: undefined,
    totalPrice: undefined,
    remark: undefined,
    products: []
  }
}
const formData = ref<ContractFormData>(buildDefaultData())
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '合同名称不能为空', trigger: 'blur' }],
  customerId: [{ required: true, message: '客户不能为空', trigger: 'blur' }],
  orderDate: [{ required: true, message: '下单日期不能为空', trigger: 'blur' }],
  ownerUserId: [{ required: true, message: '负责人不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const userOptions = ref<UserSimpleRespVO[]>([])
const customerList = ref<CrmCustomerRespVO[]>([])
const businessList = ref<CrmBusinessRespVO[]>([])
const contactList = ref<CrmContactRespVO[]>([])
const subTabsName = ref('product') // 子表 tab
const productFormRef = ref<InstanceType<typeof ContractProductForm>>()

const getContactOptions = computed(() =>
  contactList.value.filter((item) => item.customerId == formData.value.customerId)
) // 当前客户的联系人选项
const getBusinessOptions = computed(() =>
  businessList.value.filter((item) => item.customerId == formData.value.customerId)
) // 当前客户的商机选项

/** 产品或折扣变化时，计算产品总金额和折扣后金额 */
watch(
  () => formData.value,
  (val) => {
    if (!val) {
      return
    }
    const totalProductPrice = val.products.reduce((prev, curr) => prev + curr.totalPrice, 0)
    const discountPrice =
      val.discountPercent != null
        ? (erpPriceMultiply(totalProductPrice, (val.discountPercent ?? 0) / 100.0) ?? 0)
        : 0
    const totalPrice = totalProductPrice - discountPrice
    formData.value.totalProductPrice = totalProductPrice
    formData.value.totalPrice = totalPrice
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
      const data = await getContract(id)
      formData.value = { ...data, products: data.products ?? [] } // 详情接口的 products 为可选字段
    } finally {
      formLoading.value = false
    }
  }
  customerList.value = await getSimpleCustomerList()
  userOptions.value = await getSimpleUserList()
  // 新增时默认负责人为当前用户
  if (formType.value === 'create') {
    formData.value.ownerUserId = getCurrentUserId()
  }
  contactList.value = await getSimpleContactList()
  businessList.value = await getSimpleBusinessList()
}

/** 提交表单 */
async function submitForm() {
  // 校验主表
  if (!formRef.value) return
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) return
  formLoading.value = true
  // 校验产品子表
  productFormRef.value!.validate()
  try {
    // 提交请求
    const data = unref(formData.value) as unknown as CrmContractSaveReqVO
    if (formType.value === 'create') {
      await createContract(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateContract(data)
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

/** 切换客户：清空商机、客户签约人和产品 */
function handleCustomerChange() {
  formData.value.businessId = undefined
  formData.value.signContactId = undefined
  formData.value.products = []
}

/** 切换商机：带出商机产品，合同价默认取商机价 */
async function handleBusinessChange(businessId?: number) {
  if (!businessId) {
    formData.value.products = []
    return
  }
  const business = await getBusiness(businessId)
  formData.value.products = (business.products ?? []).map((item) => ({
    ...item,
    contractPrice: item.businessPrice
  })) as unknown as ContractProduct[]
}

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="1280">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <el-row>
        <el-col :span="8">
          <el-form-item label="合同编号" prop="no">
            <el-input disabled v-model="formData.no" placeholder="保存时自动生成" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="合同名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入合同名称" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="负责人" prop="ownerUserId">
            <el-select
              v-model="formData.ownerUserId"
              :disabled="formType !== 'create'"
              class="w-1/1"
            >
              <el-option
                v-for="item in userOptions"
                :key="item.id"
                :label="item.nickname"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="客户名称" prop="customerId">
            <el-select
              v-model="formData.customerId"
              placeholder="请选择客户"
              class="w-1/1"
              @change="handleCustomerChange"
            >
              <el-option
                v-for="item in customerList"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="商机名称" prop="businessId">
            <el-select
              @change="handleBusinessChange"
              :disabled="!formData.customerId"
              v-model="formData.businessId"
              class="w-1/1"
            >
              <el-option
                v-for="item in getBusinessOptions"
                :key="item.id"
                :label="item.name"
                :value="item.id!"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="下单日期" prop="orderDate">
            <el-date-picker
              v-model="formData.orderDate"
              placeholder="选择下单日期"
              type="date"
              value-format="x"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="开始时间" prop="startTime">
            <el-date-picker
              v-model="formData.startTime"
              placeholder="选择开始时间"
              type="date"
              value-format="x"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="结束时间" prop="endTime">
            <el-date-picker
              v-model="formData.endTime"
              placeholder="选择结束时间"
              type="date"
              value-format="x"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="公司签约人" prop="signUserId">
            <el-select v-model="formData.signUserId" class="w-1/1">
              <el-option
                v-for="item in userOptions"
                :key="item.id"
                :label="item.nickname"
                :value="item.id!"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="客户签约人" prop="signContactId">
            <el-select
              v-model="formData.signContactId"
              :disabled="!formData.customerId"
              class="w-1/1"
            >
              <el-option
                v-for="item in getContactOptions"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="备注" prop="remark">
            <el-input v-model="formData.remark" placeholder="请输入备注" type="textarea" />
          </el-form-item>
        </el-col>
      </el-row>
      <!-- 产品清单 -->
      <ContentWrap>
        <el-tabs v-model="subTabsName" class="-mt-15px -mb-10px">
          <el-tab-pane label="产品清单" name="product">
            <ContractProductForm
              ref="productFormRef"
              :products="formData.products"
              :disabled="false"
            />
          </el-tab-pane>
        </el-tabs>
      </ContentWrap>
      <el-row>
        <el-col :span="8">
          <el-form-item label="产品总金额" prop="totalProductPrice">
            <el-input
              disabled
              v-model="formData.totalProductPrice"
              :formatter="erpPriceInputFormatter"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="整单折扣（%）" prop="discountPercent">
            <el-input-number
              v-model="formData.discountPercent"
              placeholder="请输入整单折扣"
              controls-position="right"
              :min="0"
              :precision="2"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="折扣后金额" prop="totalPrice">
            <el-input
              disabled
              v-model="formData.totalPrice"
              placeholder="请输入商机金额"
              :formatter="erpPriceInputFormatter"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">保存</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
