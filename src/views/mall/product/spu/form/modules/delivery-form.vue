<!-- 商品发布 - 物流设置 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'
import type { PropType } from 'vue'

import type { ProductSpuSaveReqVO } from '@/api/mall/product/spu'
import type { DeliveryExpressTemplateSimpleRespVO } from '@/api/mall/trade/delivery/express-template'

import { getSimpleDeliveryExpressTemplateList } from '@/api/mall/trade/delivery/express-template'
import { useValidator } from '@/hooks/web/useValidator'
import { assignExistingKeys } from '@/utils'
import { DICT_TYPE, DeliveryTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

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
const deliveryTemplateList = ref<DeliveryExpressTemplateSimpleRespVO[]>([])

/** 表单校验 */
async function validate() {
  if (!formRef) {
    return
  }
  try {
    await unref(formRef)?.validate()
    // 校验通过更新数据
    Object.assign(props.propFormData, formData)
  } catch (e) {
    message.error('【物流设置】不完善，请填写相关信息')
    emit('update:activeName', 'delivery')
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
    assignExistingKeys(formData, data)
  },
  {
    immediate: true
  }
)

/** 初始化 */
onMounted(async () => {
  // 加载运费模版
  deliveryTemplateList.value = await getSimpleDeliveryExpressTemplateList()
})

defineExpose({ validate })
</script>

<template>
  <el-form ref="formRef" :model="formData" :rules="rules" label-width="120px" :disabled="isDetail">
    <el-form-item label="配送方式" prop="deliveryTypes">
      <el-checkbox-group v-model="formData.deliveryTypes" class="w-80">
        <el-checkbox
          v-for="dict in getIntDictOptions(DICT_TYPE.TRADE_DELIVERY_TYPE)"
          :key="dict.value"
          :value="dict.value"
        >
          {{ dict.label }}
        </el-checkbox>
      </el-checkbox-group>
    </el-form-item>
    <el-form-item
      label="运费模板"
      prop="deliveryTemplateId"
      v-if="formData.deliveryTypes?.includes(DeliveryTypeEnum.EXPRESS.type)"
    >
      <el-select placeholder="请选择运费模板" v-model="formData.deliveryTemplateId" class="w-80">
        <el-option
          v-for="item in deliveryTemplateList"
          :key="item.id"
          :label="item.name"
          :value="item.id!"
        />
      </el-select>
    </el-form-item>
  </el-form>
</template>
