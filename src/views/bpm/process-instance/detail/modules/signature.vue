<script lang="ts" setup>
import Vue3Signature from 'vue3-signature'

import { updateFile } from '@/api/infra/file'
import { base64ToFile } from '@/utils/download'

const emit = defineEmits<{ success: [url: any] }>()

const message = useMessage()

const signDialogVisible = ref(false)
const signature = ref<InstanceType<typeof Vue3Signature>>()

/** 打开签名弹窗 */
async function open() {
  signDialogVisible.value = true
}

/** 提交签名 */
async function submit() {
  if (!signature.value) {
    return
  }
  message.success('签名上传中请稍等。。。')
  const res = await updateFile({
    file: base64ToFile(signature.value.save('image/png'), '签名')
  })
  emit('success', res.data)
  signDialogVisible.value = false
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <el-dialog v-model="signDialogVisible" title="签名" width="935">
    <div class="position-relative">
      <Vue3Signature class="b b-solid b-gray" ref="signature" w="900px" h="400px" />
      <el-button
        class="pos-absolute bottom-20px right-10px"
        type="primary"
        text
        size="small"
        @click="signature?.clear()"
      >
        <Icon icon="ep:delete" class="mr-5px" />
        清除
      </el-button>
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="signDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submit"> 提交 </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style scoped></style>
