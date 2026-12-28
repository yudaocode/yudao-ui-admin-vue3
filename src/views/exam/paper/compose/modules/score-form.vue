<!-- 批量设分表单：大题内的固定试题统一设置每题分值 -->
<script lang="ts" setup>
defineOptions({ name: 'ExamPaperScoreForm' })
const emit = defineEmits<{ confirm: [score: number] }>()

const dialogVisible = ref(false)
const score = ref(2) // 每题分值

/** 打开表单 */
function open() {
  score.value = 2
  dialogVisible.value = true
}

/** 提交表单 */
function submitForm() {
  emit('confirm', score.value)
  dialogVisible.value = false
}

/** 供父组件打开批量设分弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="批量设分" width="460">
    <ElForm label-width="80px">
      <ElFormItem label="每题分值">
        <ElInputNumber
          v-model="score"
          :min="0.01"
          :max="1000"
          :precision="2"
          class="!w-full"
          controls-position="right"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="!score" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
