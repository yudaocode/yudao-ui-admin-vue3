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
// TODO @AI：unocss？CANCEL：本组件只有取色器尺寸一条样式，作用在 Element Plus 取色器的内部节点上，模板类名够不到；
//  它和 designer/styles/designer.scss 里配置控件共用的 23px 取色器规则相同（本组件只在设计器内使用），原来的 scoped 副本已删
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
