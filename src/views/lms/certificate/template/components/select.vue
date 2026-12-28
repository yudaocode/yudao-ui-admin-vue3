<!-- 证书模板选择器，0 表示不发证 -->
<script lang="ts" setup>
import type { LmsCertificateTemplateRespVO } from '@/api/lms/certificate/template'

import { getCertificateTemplateList } from '@/api/lms/certificate/template'
import { checkPermi } from '@/utils/permission'

defineOptions({ name: 'LmsCertificateTemplateSelect' })

const modelValue = defineModel<number>()

const list = ref<LmsCertificateTemplateRespVO[]>([])
const hasQueryPermission = checkPermi(['lms:certificate-template:query'])

/** 初始化 */
onMounted(async () => {
  if (hasQueryPermission) {
    list.value = await getCertificateTemplateList()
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
