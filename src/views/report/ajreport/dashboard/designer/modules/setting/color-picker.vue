<!--
 * @Descripttion: 报表设计--报表管理
 * @Author: Devli
 * @Date: 2021-4-9 14:48:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2022-05-17 17:38:44
-->
<script lang="ts" setup>
defineOptions({ name: 'ColorPicker' })

const props = withDefaults(
  defineProps<{
    value?: string
  }>(),
  {
    value: ''
  }
)
const emit = defineEmits<{
  'update:value': [colorValue: string]
  change: [colorValue: string]
}>()

const predefineColors = [
  '#ff4500',
  '#ff8c00',
  '#ffd700',
  '#90ee90',
  '#00ced1',
  '#1e90ff',
  '#c71585'
]
const colorValue = ref('')

watch(
  () => props.value,
  (val) => {
    colorValue.value = val || ''
  }
)

/** 输入框回车或失焦、取色器选定后回传 */
function changeColor(val) {
  colorValue.value = val || ''
  emit('update:value', colorValue.value)
  emit('change', colorValue.value)
}

/** 初始化 */
onMounted(() => {
  colorValue.value = props.value
})
</script>

<template>
  <el-input
    clearable
    v-model="colorValue"
    placeholder="请输入颜色"
    size="small"
    @change="changeColor"
  >
    <template #append>
      <el-color-picker
        v-model="colorValue"
        :predefine="predefineColors"
        show-alpha
        size="small"
        @change="changeColor"
      />
    </template>
  </el-input>
</template>
