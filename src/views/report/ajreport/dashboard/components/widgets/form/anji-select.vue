<!--
  AJ-Report components/AnjiPlus/anji-select.vue 的最小移植，仅保留 widgetSelect 用到的“本地选项”能力：
  value（v-model:value）、placeholder、localOptions、label、option、clearable。
  远程数据（url / dictCode）、多选、allowCreate 等 widgetSelect 没用到的能力未移植。
-->
<script lang="ts" setup>
defineOptions({ name: 'AnjiSelect' })

const props = withDefaults(
  defineProps<{
    value?: any
    placeholder?: any
    label?: string
    option?: string
    localOptions?: any
    clearable?: boolean
  }>(),
  {
    label: 'text',
    option: 'id',
    clearable: true
  }
)
const emit = defineEmits<{
  'update:value': [value: any]
  change: [value: any, optionItem: unknown]
}>()

const options = computed(() => props.localOptions)
const selectValue = ref<string | null>(null)

watch(
  () => props.value,
  (val) => {
    selectValue.value = val != null ? val + '' : ''
  },
  { immediate: true }
)

/** 选中后回传值，并带上对应的选项 */
function change(value) {
  emit('update:value', value)
  // 根据当前值，找出对应的选项
  const optionItem = Object.values(options.value || {}).find(
    (item: any) => item[props.option] == value
  )
  emit('change', value, optionItem)
}

/** 根据用户配置的label，生成对应的标签 */
function getItemLabel(item, label: string) {
  if (label.indexOf('${') < 0) {
    return item[label]
  }
  const reg = /\$\{[a-zA-Z0-9]*\}/g
  const list = label.match(reg)!
  let result = label
  for (let i = 0; i < list.length; i++) {
    const sub = list[i]
    const key = sub.replace('${', '').replace('}', '')
    result = result.replace(sub, item[key])
  }
  return result
}
</script>

<template>
  <div>
    <el-select
      v-model="selectValue"
      :clearable="clearable"
      filterable
      class="filter-item !w-full"
      :placeholder="placeholder"
      @change="change"
    >
      <el-option
        v-for="(item, index) in options"
        :key="index"
        :label="getItemLabel(item, label)"
        :value="item[option] + ''"
      />
    </el-select>
  </div>
</template>
