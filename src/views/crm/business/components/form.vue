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
import { formatYuan, multiplyAmount, percentToRatio } from '@/utils'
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
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}商机`)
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
  customerId: [{ required: true, message: '客户不能为空', trigger: 'change' }],
  ownerUserId: [{ required: true, message: '负责人不能为空', trigger: 'change' }],
  statusTypeId: [{ required: true, message: '商机状态组不能为空', trigger: 'change' }],
  discountPercent: [{ required: true, message: '整单折扣不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const userOptions = ref<UserSimpleRespVO[]>([])
const statusTypeList = ref<CrmBusinessStatusRespVO[]>([])
const customerList = ref<CrmCustomerRespVO[]>([])
const subTabsName = ref('product') // 子表 tab
const productFormRef = ref<InstanceType<typeof BusinessProductForm>>()

watch(
  () => formData.value,
  (val) => {
    if (!val) {
      return
    }
    const totalProductPrice = val.products.reduce((prev, curr) => prev + curr.totalPrice, 0)
    const discountPrice =
      val.discountPercent != null
        ? (multiplyAmount(totalProductPrice, percentToRatio(val.discountPercent ?? 0)) ?? 0)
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
async function open(id?: number, customerId?: number, contactId?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data = await getBusiness(id)
      formData.value = { ...data, products: data.products ?? [] } // 详情接口的 products 为可选字段
    } catch (error) {
      dialogVisible.value = false
      throw error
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
  if (!formData.value.id) {
    formData.value.ownerUserId = getCurrentUserId()
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验主表和产品子表
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!(await productFormRef.value?.validate())) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as CrmBusinessSaveReqVO
    if (!formData.value.id) {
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

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="1280">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="商机名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入商机名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="负责人" prop="ownerUserId">
            <ElSelect v-model="formData.ownerUserId" :disabled="!!formData.id" class="w-1/1">
              <ElOption
                v-for="item in userOptions"
                :key="item.id"
                :label="item.nickname"
                :value="item.id"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="客户名称" prop="customerId">
            <ElSelect
              :disabled="formData.customerDefault"
              v-model="formData.customerId"
              placeholder="请选择客户"
              class="w-1/1"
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
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="商机状态组" prop="statusTypeId">
            <ElSelect
              v-model="formData.statusTypeId"
              placeholder="请选择商机状态组"
              clearable
              class="w-1/1"
              :disabled="!!formData.id"
            >
              <ElOption
                v-for="item in statusTypeList"
                :key="item.id!"
                :label="item.name"
                :value="item.id!"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="预计成交日期" prop="dealTime">
            <ElDatePicker
              v-model="formData.dealTime"
              type="date"
              value-format="x"
              placeholder="选择预计成交日期"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="备注" prop="remark">
            <ElInput type="textarea" v-model="formData.remark" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 产品清单 -->
      <ContentWrap>
        <ElTabs v-model="subTabsName" class="-mt-15px -mb-10px">
          <ElTabPane label="产品清单" name="product">
            <BusinessProductForm
              ref="productFormRef"
              :products="formData.products"
              :disabled="false"
            />
          </ElTabPane>
        </ElTabs>
      </ContentWrap>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="产品总金额" prop="totalProductPrice">
            <ElInput disabled v-model="formData.totalProductPrice" :formatter="formatYuan" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="整单折扣（%）" prop="discountPercent">
            <ElInputNumber
              v-model="formData.discountPercent"
              placeholder="请输入整单折扣"
              controls-position="right"
              :min="0"
              :precision="2"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="折扣后金额" prop="price">
            <ElInput
              disabled
              v-model="formData.totalPrice"
              placeholder="请输入商机金额"
              :formatter="formatYuan"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
