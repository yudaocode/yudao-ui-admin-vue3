<!-- dataType：array 数组类型 -->
<script lang="ts" setup>
import { useVModel } from '@vueuse/core'

import { IoTDataSpecsDataTypeEnum } from '@/utils/constants'
import { getDataTypeOptions } from '@/views/iot/utils/constants'

import ThingModelStructDataSpecs from './struct.vue'

defineOptions({ name: 'ThingModelArrayDataSpecs' })

const props = defineProps<{ modelValue: any }>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()

const dataSpecs = useVModel(props, 'modelValue', emit) as Ref<any>

/** 元素类型改变时，值为 struct 则初始化 dataSpecs 中的 dataSpecsList */
function handleChange(val: string) {
  if (val !== IoTDataSpecsDataTypeEnum.STRUCT) {
    return
  }

  dataSpecs.value.dataSpecsList = []
}
</script>

<template>
  <el-form-item label="元素类型" prop="property.dataSpecs.childDataType">
    <el-radio-group v-model="dataSpecs.childDataType" @change="handleChange">
      <template v-for="item in getDataTypeOptions()" :key="item.value">
        <el-radio
          v-if="
            !(
              [
                IoTDataSpecsDataTypeEnum.ENUM,
                IoTDataSpecsDataTypeEnum.ARRAY,
                IoTDataSpecsDataTypeEnum.DATE
              ] as any[]
            ).includes(item.value)
          "
          :value="item.value"
          class="w-1/3"
        >
          {{ `${item.value}(${item.label})` }}
        </el-radio>
      </template>
    </el-radio-group>
  </el-form-item>
  <el-form-item label="元素个数" prop="property.dataSpecs.size">
    <el-input v-model="dataSpecs.size" placeholder="请输入数组中的元素个数" />
  </el-form-item>
  <!-- Struct 型配置-->
  <ThingModelStructDataSpecs
    v-if="dataSpecs.childDataType === IoTDataSpecsDataTypeEnum.STRUCT"
    v-model="dataSpecs.dataSpecsList"
  />
</template>
