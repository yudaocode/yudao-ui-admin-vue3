<!-- 产品新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { CrmProductSaveReqVO } from '@/api/crm/product'
import type { UserSimpleRespVO } from '@/api/system/user'

import { createProduct, getProduct, updateProduct } from '@/api/crm/product'
import { getProductCategoryList } from '@/api/crm/product/category'
import { getSimpleUserList } from '@/api/system/user'
import { getCurrentUserId } from '@/utils/auth'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'CrmProductForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}产品`)
const formLoading = ref(false)
const userId = getCurrentUserId() // 当前登录用户编号，新增时作为默认负责人
const defaultData: Partial<CrmProductSaveReqVO> = {
  id: undefined,
  name: undefined,
  no: undefined,
  unit: undefined,
  price: Number(undefined),
  status: undefined,
  categoryId: undefined,
  description: undefined,
  ownerUserId: -1
}
const formData = ref<Partial<CrmProductSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<CrmProductSaveReqVO>>({
  name: [{ required: true, message: '产品名称不能为空', trigger: 'blur' }],
  no: [{ required: true, message: '产品编码不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
  categoryId: [{ required: true, message: '产品分类ID不能为空', trigger: 'change' }],
  ownerUserId: [{ required: true, message: '负责人不能为空', trigger: 'change' }],
  price: [{ required: true, message: '价格不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const productCategoryList = ref<any[]>([]) // 产品分类树
const userList = ref<UserSimpleRespVO[]>([])

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getProduct(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  } else {
    formData.value.ownerUserId = userId
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as CrmProductSaveReqVO
    if (!formData.value.id) {
      await createProduct(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateProduct(data)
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
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 初始化 */
onMounted(async () => {
  // 加载产品分类树
  const data = await getProductCategoryList({})
  productCategoryList.value = handleTree(data, 'id', 'parentId')
  // 加载负责人选项
  userList.value = await getSimpleUserList()
})

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="产品名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入产品名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="负责人" prop="ownerUserId">
            <ElSelect
              v-model="formData.ownerUserId"
              placeholder="请选择负责人"
              :disabled="!!formData.id"
              class="w-1/1"
            >
              <ElOption
                v-for="user in userList"
                :key="user.id"
                :label="user.nickname"
                :value="user.id"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="产品类型" prop="categoryId">
            <ElCascader
              v-model="formData.categoryId"
              :options="productCategoryList"
              :props="defaultProps"
              class="w-1/1"
              clearable
              placeholder="请选择产品类型"
              filterable
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="产品单位" prop="unit">
            <ElSelect v-model="formData.unit" class="w-1/1" placeholder="请选择单位">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.CRM_PRODUCT_UNIT)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="产品编码" prop="no">
            <ElInput v-model="formData.no" placeholder="请输入产品编码" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="价格" prop="price">
            <ElInputNumber
              v-model="formData.price"
              placeholder="请输入价格"
              :min="0"
              :precision="2"
              :step="0.1"
              class="w-full!"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="产品描述" prop="description">
            <ElInput v-model="formData.description" placeholder="请输入产品描述" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="上架状态" prop="status">
            <ElSelect v-model="formData.status" placeholder="请选择状态" class="w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.CRM_PRODUCT_STATUS)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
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
