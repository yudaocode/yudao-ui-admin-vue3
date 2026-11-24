<!--
 * @Descripttion: 报表设计--报表管理
 * @Author: Devli
 * @Date: 2021-4-9 14:48:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2022-05-17 17:38:44
-->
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

<script lang="ts" setup>
// TODO @AI：unocss？
defineOptions({ name: 'ColorPicker' })

const props = defineProps({
  value: {
    type: [String],
    default: ''
  }
})
const emit = defineEmits(['update:value', 'change'])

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

onMounted(() => {
  colorValue.value = props.value
})

/** 输入框回车或失焦、取色器选定后回传 */
const changeColor = (val) => {
  colorValue.value = val || ''
  emit('update:value', colorValue.value)
  emit('change', colorValue.value)
}
</script>
<style scoped lang="scss">
:deep(.el-color-picker--small),
:deep(.el-color-picker--small .el-color-picker__trigger) {
  width: 23px;
  height: 23px;
}
</style>
