<!--
  AJ-Report components/AnjiPlus/anji-select.vue 的最小移植，仅保留 widgetSelect 用到的“本地选项”能力：
  value（v-model:value）、placeholder、localOptions、label、option、clearable。
  远程数据（url / dictCode）、多选、allowCreate 等 widgetSelect 没用到的能力未移植。
-->
<template>
  <div>
    <el-select
      v-model="selectValue"
      :clearable="clearable"
      filterable
      class="filter-item"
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

<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V1 改成 <script setup>，属性、v-model:value、change 的两个参数和选项标签的拼法不变；去掉了没有监听方的 input 事件
// TODO @AI：uncoss
defineOptions({ name: 'AnjiSelect' })

const props = defineProps({
  value: null,
  placeholder: null,
  label: {
    type: String,
    default: 'text'
  },
  option: {
    type: String,
    default: 'id'
  },
  localOptions: null,
  clearable: {
    type: Boolean,
    default: true
  }
})
const emit = defineEmits(['update:value', 'change'])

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
const change = (value) => {
  emit('update:value', value)
  // 根据当前值，找出对应的选项
  const optionItem = Object.values(options.value || {}).find(
    (item: any) => item[props.option] == value
  )
  emit('change', value, optionItem)
}

/** 根据用户配置的label，生成对应的标签 */
const getItemLabel = (item, label: string) => {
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

<style lang="scss" scoped>
.el-select {
  width: 100%;
}
</style>
