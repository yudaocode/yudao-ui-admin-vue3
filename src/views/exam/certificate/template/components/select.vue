<!-- 证书模板选择器 -->
<script lang="ts" setup>
import type { ExamCertificateTemplateRespVO } from '@/api/exam/certificate/template'

import { getSimpleCertificateTemplateList } from '@/api/exam/certificate/template'
import { CommonStatusEnum } from '@/utils/constants'

defineOptions({ name: 'ExamCertificateTemplateSelect', inheritAttrs: false })

withDefaults(defineProps<{ placeholder?: string }>(), {
  placeholder: '不选择表示不颁发证书'
})

const modelValue = defineModel<number>() // 证书模板编号

const list = ref<ExamCertificateTemplateRespVO[]>([])
// 启用在前，停用置底；组内保持原顺序
const options = computed(() => [
  ...list.value.filter((item) => item.status !== CommonStatusEnum.DISABLE),
  ...list.value.filter((item) => item.status === CommonStatusEnum.DISABLE)
])

/** 初始化；包含停用的模板，保证历史数据可以回显名称 */
onMounted(async () => {
  list.value = await getSimpleCertificateTemplateList()
})
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder" clearable>
    <ElOption
      v-for="item in options"
      :key="item.id"
      :disabled="item.status === CommonStatusEnum.DISABLE"
      :label="item.status === CommonStatusEnum.DISABLE ? `${item.name}（已停用）` : item.name"
      :value="item.id"
    />
  </ElSelect>
</template>
