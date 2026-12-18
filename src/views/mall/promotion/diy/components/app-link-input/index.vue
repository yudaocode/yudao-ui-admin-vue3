<script lang="ts" setup>
import AppLinkSelectDialog from './select-dialog.vue'
// APP 链接输入框
defineOptions({ name: 'AppLinkInput' })
// 定义属性
const props = withDefaults(
  defineProps<{
    // 当前选中的链接
    modelValue?: string
  }>(),
  {
    modelValue: ''
  }
)
const emit = defineEmits<{
  'update:modelValue': [link: string]
}>()
// 当前的链接
const appLink = ref('')
// 选择对话框
const dialogRef = ref<InstanceType<typeof AppLinkSelectDialog>>()
/** 处理打开对话框 */
const handleOpenDialog = () => dialogRef.value?.open(appLink.value)

/** 处理 APP 链接选中 */
const handleLinkSelected = (link: string) => (appLink.value = link)

// getter
watch(
  () => props.modelValue,
  () => (appLink.value = props.modelValue),
  { immediate: true }
)

// setter
watch(
  () => appLink.value,
  () => emit('update:modelValue', appLink.value)
)
</script>

<template>
  <el-input v-model="appLink" placeholder="输入或选择链接">
    <template #append>
      <el-button @click="handleOpenDialog">选择</el-button>
    </template>
  </el-input>
  <AppLinkSelectDialog ref="dialogRef" @change="handleLinkSelected" />
</template>
