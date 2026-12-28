<!-- 证书模板选择器，0 表示不发证 -->
<script lang="ts" setup>
// TODO @AI：这个是不是应该放到后续的 template/components 啥里？
import type { LmsCertTemplateRespVO } from '@/api/lms/cert/template'

import { getCertTemplateList } from '@/api/lms/cert/template'
import { checkPermi } from '@/utils/permission'

defineOptions({ name: 'LmsCertTemplateSelect' })

const modelValue = defineModel<number>()

const list = ref<LmsCertTemplateRespVO[]>([])
const hasQueryPermission = checkPermi(['lms:cert-template:query'])

/** 初始化 */
onMounted(async () => {
  if (hasQueryPermission) {
    list.value = await getCertTemplateList()
  }
})
</script>

<template>
  <ElSelect v-model="modelValue" placeholder="请选择证书模板">
    <ElOption :value="0" label="不发证" />
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id" />
    <ElOption
      v-if="!hasQueryPermission && modelValue"
      :label="`模板 ${modelValue}`"
      :value="modelValue"
    />
  </ElSelect>
</template>
