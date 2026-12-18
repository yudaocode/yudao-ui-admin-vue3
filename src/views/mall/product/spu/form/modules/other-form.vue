<!-- 商品发布 - 其它设置 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'
import type { PropType } from 'vue'

import type { ProductSpuSaveReqVO } from '@/api/mall/product/spu'

import { useValidator } from '@/hooks/web/useValidator'
import { assignExistingKeys } from '@/utils'

defineOptions({ name: 'ProductOtherForm' })

const props = defineProps({
  propFormData: {
    type: Object as PropType<Partial<ProductSpuSaveReqVO>>,
    default: () => {}
  },
  isDetail: { type: Boolean, default: false } // 是否作为详情组件
})
const emit = defineEmits<{ 'update:activeName': [value: string] }>()

const message = useMessage()

const formRef = ref<FormInstance>()
const formData = ref<Partial<ProductSpuSaveReqVO>>({
  sort: 0, // 商品排序
  giveIntegral: 0, // 赠送积分
  virtualSalesCount: 0 // 虚拟销量
})
const { required } = useValidator()
const rules = reactive({
  sort: [required()],
  giveIntegral: [required()],
  virtualSalesCount: [required()]
})

/** 表单校验 */
async function validate() {
  if (!formRef) {
    return
  }
  try {
    await unref(formRef)?.validate()
    // 校验通过更新数据
    Object.assign(props.propFormData, formData.value)
  } catch (e) {
    message.error('【其它设置】不完善，请填写相关信息')
    emit('update:activeName', 'other')
    throw e // 目的截断之后的校验
  }
}

/** 将传进来的值赋值给 formData */
watch(
  () => props.propFormData,
  (data) => {
    if (!data) {
      return
    }
    assignExistingKeys(formData.value, data)
  },
  {
    immediate: true
  }
)

defineExpose({ validate })
</script>

<template>
  <el-form ref="formRef" :model="formData" :rules="rules" label-width="120px" :disabled="isDetail">
    <el-form-item label="商品排序" prop="sort">
      <el-input-number
        v-model="formData.sort"
        :min="0"
        placeholder="请输入商品排序"
        class="w-80!"
      />
    </el-form-item>
    <el-form-item label="赠送积分" prop="giveIntegral">
      <el-input-number
        v-model="formData.giveIntegral"
        :min="0"
        placeholder="请输入赠送积分"
        class="w-80!"
      />
    </el-form-item>
    <el-form-item label="虚拟销量" prop="virtualSalesCount">
      <el-input-number
        v-model="formData.virtualSalesCount"
        :min="0"
        placeholder="请输入虚拟销量"
        class="w-80!"
      />
    </el-form-item>
  </el-form>
</template>
