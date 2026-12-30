<!-- 秒杀时段选择组件 -->
<script lang="ts" setup>
import type { SeckillConfigRespVO } from '@/api/mall/promotion/seckill/seckill-config'

import { getSeckillConfigList } from '@/api/mall/promotion/seckill/seckill-config'

defineOptions({ name: 'SeckillConfigSelect' })

const modelValue = defineModel<'' | number | number[]>() // 选中的编号，表单初始值可为空串

const configList = ref<SeckillConfigRespVO[]>([])

/** 格式化选中值 */
function format(value?: '' | number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => configList.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(async () => {
  configList.value = (await getSeckillConfigList()) || []
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-model="modelValue" placeholder="请选择秒杀时段">
    <ElOption v-for="item in configList" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
