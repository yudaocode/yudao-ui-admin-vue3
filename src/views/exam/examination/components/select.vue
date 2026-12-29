<!-- 考试选择器 -->
<script lang="ts" setup>
import type { ExamExaminationRespVO } from '@/api/exam/examination'

import { getSimpleExamList } from '@/api/exam/examination'

defineOptions({ name: 'ExamExaminationSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    certificateOnly?: boolean // 是否只包含设置了证书模板的考试
    loadList?: () => Promise<ExamExaminationRespVO[]> // 考试列表的加载方法；不传时加载全部考试
    placeholder?: string // 占位文字
  }>(),
  {
    certificateOnly: false,
    loadList: undefined,
    placeholder: '请选择考试'
  }
)

const modelValue = defineModel<number>() // 考试编号

const list = ref<ExamExaminationRespVO[]>([])
const options = computed(() =>
  props.certificateOnly ? list.value.filter((item) => item.certificateTemplateId) : list.value
)

/** 刷新考试列表 */
async function refresh() {
  list.value = await (props.loadList ?? getSimpleExamList)()
}

/** 初始化 */
onMounted(refresh)

/** 供父组件刷新考试列表 */
defineExpose({ refresh })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder" filterable>
    <ElOption v-for="item in options" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
