<script lang="ts" setup>
import type { MpTagSimpleRespVO } from '@/api/mp/tag'

import { getSimpleTagList } from '@/api/mp/tag'

defineOptions({ name: 'MpTagSelect' })

const props = withDefaults(
  defineProps<{
    accountId?: number // 公众号账号的编号，按账号加载标签
    options?: MpTagSimpleRespVO[] // 同账号已加载的标签，传入（含空数组）后不再查询
  }>(),
  {
    accountId: undefined,
    options: undefined
  }
)
const modelValue = defineModel<number[]>() // 公众号平台的标签编号 tagId

const tagList = ref<MpTagSimpleRespVO[]>([])
const tagOptions = computed(() => props.options ?? tagList.value)

/** 加载当前公众号的标签选项 */
async function loadTagOptions() {
  tagList.value = []
  if (props.options || !props.accountId) {
    return
  }
  tagList.value = await getSimpleTagList(props.accountId)
}

/** 格式化选中值 */
function format(value?: number[]) {
  const ids = (arguments.length > 0 ? value : modelValue.value) ?? []
  return ids
    .map((id) => tagOptions.value.find((item) => item.tagId === id)?.name)
    .filter(Boolean)
    .join('、')
}

watch(() => props.accountId, loadTagOptions, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-model="modelValue" placeholder="请选择标签" clearable multiple>
    <ElOption v-for="item in tagOptions" :key="item.tagId" :label="item.name" :value="item.tagId" />
  </ElSelect>
</template>
