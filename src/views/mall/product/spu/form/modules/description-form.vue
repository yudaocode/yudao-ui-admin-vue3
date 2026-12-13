<!-- 商品发布 - 商品详情 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'
import type { PropType } from 'vue'

import type { ProductSpuSaveReqVO } from '@/api/mall/product/spu'

import { useValidator } from '@/hooks/web/useValidator'
import { assignExistingKeys } from '@/utils'

defineOptions({ name: 'ProductDescriptionForm' })

const props = defineProps({
  propFormData: {
    type: Object as PropType<Partial<ProductSpuSaveReqVO>>,
    default: () => {}
  },
  activeName: { type: String, default: '' },
  isDetail: { type: Boolean, default: false } // 是否作为详情组件
})
const emit = defineEmits<{ 'update:activeName': [value: string] }>()

const message = useMessage()

const formRef = ref<FormInstance>()
const formData = ref<Partial<ProductSpuSaveReqVO>>({
  description: '' // 商品详情
})
const { required } = useValidator()
const rules = reactive({
  description: [required()]
})

/** 表单校验 */
async function validate() {
  if (!formRef) return
  try {
    await unref(formRef)?.validate()
    // 校验通过更新数据
    Object.assign(props.propFormData, formData.value)
  } catch (e) {
    message.error('【商品详情】不完善，请填写相关信息')
    emit('update:activeName', 'description')
    throw e // 目的截断之后的校验
  }
}

/** 富文本编辑器如果输入过再清空会有残留，需再重置一次 */
watch(
  () => formData.value.description,
  (newValue) => {
    if ('<p><br></p>' === newValue) {
      formData.value.description = ''
    }
  },
  {
    deep: true,
    immediate: true
  }
)

/** 将传进来的值赋值给 formData */
watch(
  () => props.propFormData,
  (data) => {
    if (!data) return
    // fix：三个表单组件监听赋值必须使用 assignExistingKeys 使用 formData.value = data 会监听非常多次
    assignExistingKeys(formData.value, data)
  },
  {
    // fix: 去掉深度监听只有对象引用发生改变的时候才执行,解决改一动多的问题
    immediate: true
  }
)

defineExpose({ validate })
</script>

<template>
  <el-form ref="formRef" :model="formData" :rules="rules" label-width="120px" :disabled="isDetail">
    <!--富文本编辑器组件-->
    <el-form-item label="商品详情" prop="description">
      <Editor :readonly="isDetail" v-model:modelValue="formData.description" :height="1000" />
    </el-form-item>
  </el-form>
</template>
