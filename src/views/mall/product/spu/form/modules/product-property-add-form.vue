<!-- 商品发布 - 库存价格 - 添加属性 -->
<script lang="ts" setup>
import type { PropType } from 'vue'

import type { ProductPropertyRespVO, ProductPropertySaveReqVO } from '@/api/mall/product/property'
import type { PropertyAndValues } from '@/views/mall/product/spu/components'

import { createProperty, getSimplePropertyList } from '@/api/mall/product/property'
import type { FormInstance } from 'element-plus'

defineOptions({ name: 'ProductPropertyAddForm' })

const props = defineProps({
  propertyList: {
    type: Array as PropType<PropertyAndValues[]>,
    default: () => []
  }
})

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<ProductPropertySaveReqVO>({
  name: ''
})
const formRules = reactive({
  name: [{ required: true, message: '名称不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const attributeList = ref<PropertyAndValues[]>([])
const attributeOptions = ref([] as ProductPropertyRespVO[]) // 商品属性名称下拉选项

/** 打开弹窗 */
async function open() {
  dialogVisible.value = true
  resetForm()
  // 加载商品属性选项
  await getAttributeOptions()
}

/** 提交表单 */
async function submitForm() {
  // 1.1 重复添加校验
  for (const attrItem of attributeList.value) {
    if (attrItem.name === formData.value.name) {
      return message.error('该属性已存在，请勿重复添加')
    }
  }
  // 1.2 校验表单
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  // 2.1 情况一：属性名已存在，则直接使用并结束
  const existProperty = attributeOptions.value.find((item) => item.name === formData.value.name)
  if (existProperty) {
    // 添加到属性列表
    attributeList.value.push({
      id: existProperty.id!,
      ...formData.value,
      values: []
    })
    // 关闭弹窗
    dialogVisible.value = false
    return
  }

  // 2.2 情况二：如果是不存在的属性，则需要执行新增
  formLoading.value = true
  try {
    // 提交请求
    const propertyId = await createProperty(formData.value)
    // 添加到属性列表
    attributeList.value.push({
      id: propertyId,
      ...formData.value,
      values: []
    })
    // 关闭弹窗
    message.success(t('common.createSuccess'))
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    name: ''
  }
  formRef.value?.resetFields()
}

/** 加载商品属性选项 */
async function getAttributeOptions() {
  formLoading.value = true
  try {
    attributeOptions.value = await getSimplePropertyList()
  } finally {
    formLoading.value = false
  }
}

watch(
  () => props.propertyList, // 解决 props 无法直接修改父组件的问题
  (data) => {
    if (!data) return
    attributeList.value = data
  },
  {
    deep: true,
    immediate: true
  }
)

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="添加商品属性">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
      @keydown.enter.prevent="submitForm"
    >
      <el-form-item label="属性名称" prop="name">
        <el-select
          v-model="formData.name"
          :reserve-keyword="false"
          allow-create
          class="!w-360px"
          default-first-option
          filterable
          placeholder="请选择属性名称。如果不存在，可手动输入选择"
        >
          <el-option
            v-for="item in attributeOptions"
            :key="item.id"
            :label="item.name"
            :value="item.name"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
