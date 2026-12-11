<!-- 商机新增和编辑表单（含产品清单） -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { CrmBusinessRespVO, CrmBusinessSaveReqVO } from '@/api/crm/business'
import type { CrmBusinessStatusRespVO } from '@/api/crm/business/status'
import type { CrmCustomerRespVO } from '@/api/crm/customer'
import type { UserSimpleRespVO } from '@/api/system/user'

import { createBusiness, getBusiness, updateBusiness } from '@/api/crm/business'
import { getSimpleBusinessStatusTypeList } from '@/api/crm/business/status'
import { getSimpleCustomerList } from '@/api/crm/customer'
import { getSimpleUserList } from '@/api/system/user'
import { erpPriceInputFormatter, erpPriceMultiply } from '@/utils'
import { getCurrentUserId } from '@/utils/auth'

import BusinessProductForm from './product-form.vue'

type BusinessProduct = NonNullable<CrmBusinessRespVO['products']>[number]
/** 表单数据：contactId 为新建时关联的联系人，customerDefault 表示客户由入口带入、不允许修改 */
type BusinessFormData = Partial<CrmBusinessRespVO> & {
  products: BusinessProduct[]
  contactId?: number
  customerDefault?: boolean
}

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const title = computed(() => `${formType.value === 'create' ? '新增' : '编辑'}商机`)
const formLoading = ref(false)
/** 默认表单数据；products 每次新建数组，避免子表 push 污染默认值 */
function buildDefaultData(): BusinessFormData {
  return {
    id: undefined,
    name: undefined,
    customerId: undefined,
    ownerUserId: undefined,
    statusTypeId: undefined,
    dealTime: undefined,
    discountPercent: 0,
    totalProductPrice: undefined,
    totalPrice: undefined,
    remark: undefined,
    products: [],
    contactId: undefined,
    customerDefault: false
  }
}
const formData = ref<BusinessFormData>(buildDefaultData())
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '商机名称不能为空', trigger: 'blur' }],
  customerId: [{ required: true, message: '客户不能为空', trigger: 'blur' }],
  ownerUserId: [{ required: true, message: '负责人不能为空', trigger: 'blur' }],
  statusTypeId: [{ required: true, message: '商机状态组不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const userOptions = ref<UserSimpleRespVO[]>([])
const statusTypeList = ref<CrmBusinessStatusRespVO[]>([])
const customerList = ref<CrmCustomerRespVO[]>([])
const subTabsName = ref('product') // 子表 tab
const productFormRef = ref<InstanceType<typeof BusinessProductForm>>()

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

/**
 * 打开表单
 *
 * @param type 表单类型：create - 新增；update - 修改
 * @param id 商机编号，修改时加载详情
 * @param customerId 新增时预填且锁定的客户编号
 * @param contactId 新增时关联的联系人编号
 */
async function open(type: string, id?: number, customerId?: number, contactId?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getBusiness(id)
      formData.value = { ...data, products: data.products ?? [] } // 详情接口的 products 为可选字段
    } finally {
      formLoading.value = false
    }
  } else {
    if (customerId) {
      formData.value.customerId = customerId
      formData.value.customerDefault = true
    }
    if (contactId) {
      formData.value.contactId = contactId
    }
  }
  customerList.value = await getSimpleCustomerList()
  statusTypeList.value = await getSimpleBusinessStatusTypeList()
  userOptions.value = await getSimpleUserList()
  // 新增时默认负责人为当前用户
  if (formType.value === 'create') {
    formData.value.ownerUserId = getCurrentUserId()
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验主表和产品子表
  if (!formRef.value) return
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) return
  await productFormRef.value!.validate()
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as unknown as CrmBusinessSaveReqVO
    if (formType.value === 'create') {
      await createBusiness(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateBusiness(data)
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

defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="1280">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <el-row>
        <el-col :span="8">
          <el-form-item label="商机名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入商机名称" />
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
        <el-col :span="8">
          <el-form-item label="客户名称" prop="customerId">
            <el-select
              :disabled="formData.customerDefault"
              v-model="formData.customerId"
              placeholder="请选择客户"
              class="w-1/1"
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
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="商机状态组" prop="statusTypeId">
            <el-select
              v-model="formData.statusTypeId"
              placeholder="请选择商机状态组"
              clearable
              class="w-1/1"
              :disabled="formType !== 'create'"
            >
              <el-option
                v-for="item in statusTypeList"
                :key="item.id!"
                :label="item.name"
                :value="item.id!"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="预计成交日期" prop="dealTime">
            <el-date-picker
              v-model="formData.dealTime"
              type="date"
              value-format="x"
              placeholder="选择预计成交日期"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="备注" prop="remark">
            <el-input type="textarea" v-model="formData.remark" placeholder="请输入备注" />
          </el-form-item>
        </el-col>
      </el-row>
      <!-- 产品清单 -->
      <ContentWrap>
        <el-tabs v-model="subTabsName" class="-mt-15px -mb-10px">
          <el-tab-pane label="产品清单" name="product">
            <BusinessProductForm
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
          <el-form-item label="折扣后金额" prop="price">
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
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
