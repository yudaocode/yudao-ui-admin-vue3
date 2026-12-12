<script lang="ts" setup>
import type { InputUploadProps } from './types'

import FileUpload from './file-upload.vue'

defineOptions({ name: 'InputUpload' })

const props = withDefaults(defineProps<InputUploadProps>(), {
  modelValue: undefined,
  inputType: 'textarea',
  inputProps: () => ({}),
  textareaProps: () => ({}),
  fileUploadProps: () => ({})
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: string]
}>()

const uploadProps = computed(() => ({ maxSize: 2, ...props.fileUploadProps })) // 读取本地文件默认不超过 2MB，传入的 maxSize 可覆盖

/** 文件内容读取完成：回写输入框 */
const handleReturnText = (text: string) => {
  emit('update:modelValue', text)
  emit('change', text)
}
</script>

<template>
  <div class="w-full">
    <el-input
      v-if="inputType === 'input'"
      :model-value="props.modelValue"
      readonly
      v-bind="inputProps"
    >
      <template #suffix>
        <FileUpload v-bind="uploadProps" return-text @return-text="handleReturnText" />
      </template>
    </el-input>
    <div v-else class="relative w-full">
      <el-input
        :model-value="props.modelValue"
        :rows="4"
        readonly
        type="textarea"
        v-bind="textareaProps"
      />
      <div class="absolute bottom-4px right-8px">
        <FileUpload v-bind="uploadProps" return-text @return-text="handleReturnText" />
      </div>
    </div>
  </div>
</template>
