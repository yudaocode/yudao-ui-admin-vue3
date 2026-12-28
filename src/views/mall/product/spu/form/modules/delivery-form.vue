<!-- 商品发布 - 物流设置 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'
import type { PropType } from 'vue'

import type { ProductSpuSaveReqVO } from '@/api/mall/product/spu'

import { useValidator } from '@/hooks/web/useValidator'
import { assignExistingKeys } from '@/utils'
import { DICT_TYPE, DeliveryTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { ExpressTemplateSelect } from '@/views/mall/trade/delivery/express-template/components'

defineOptions({ name: 'ProductDeliveryForm' })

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
const formData = reactive<Partial<ProductSpuSaveReqVO>>({
  deliveryTypes: [], // 配送方式
  deliveryTemplateId: undefined // 运费模版
})
const { required } = useValidator()
const rules = reactive({
  deliveryTypes: [required()],
  deliveryTemplateId: [required()]
})

/** 表单校验 */
async function validate() {
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    message.error('【物流设置】不完善，请填写相关信息')
    emit('update:activeName', 'delivery')
    return false
  }
  // 校验通过更新数据
  Object.assign(props.propFormData, formData)
  return true
}

watch(
  () => props.propFormData,
  (data) => {
    if (!data) {
      return
    }
    assignExistingKeys(formData, data)
  },
  {
    immediate: true
  }
)

defineExpose({ validate })
</script>

<template>
  <ElForm ref="formRef" :model="formData" :rules="rules" label-width="120px" :disabled="isDetail">
    <ElFormItem label="配送方式" prop="deliveryTypes">
      <ElCheckboxGroup v-model="formData.deliveryTypes" class="w-80">
        <ElCheckbox
          v-for="dict in getIntDictOptions(DICT_TYPE.TRADE_DELIVERY_TYPE)"
          :key="dict.value"
          :value="dict.value"
        >
          {{ dict.label }}
        </ElCheckbox>
      </ElCheckboxGroup>
    </ElFormItem>
    <ElFormItem
      label="运费模板"
      prop="deliveryTemplateId"
      v-if="formData.deliveryTypes?.includes(DeliveryTypeEnum.EXPRESS.type)"
    >
      <ExpressTemplateSelect v-model="formData.deliveryTemplateId" class="w-80" />
    </ElFormItem>
  </ElForm>
</template>
