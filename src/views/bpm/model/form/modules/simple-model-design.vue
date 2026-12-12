<script lang="ts" setup>
import { SimpleProcessDesigner } from '@/views/bpm/components/simple-process-design'

defineOptions({
  name: 'SimpleModelDesign'
})

defineProps<{
  modelName?: string
  modelFormId?: number
  modelFormType?: number
  startUserIds?: number[]
  startDeptIds?: number[]
}>()

const emit = defineEmits<{ success: [data: any] }>()

/** 设计器保存成功，回传流程数据 */
function handleSuccess(data?: any) {
  if (data) {
    emit('success', data)
  }
}
</script>

<template>
  <ContentWrap :bodyStyle="{ padding: '20px 16px' }">
    <SimpleProcessDesigner
      :model-form-id="modelFormId"
      :model-form-type="modelFormType"
      :start-user-ids="startUserIds"
      :start-dept-ids="startDeptIds"
      @success="handleSuccess"
      ref="designerRef"
    />
  </ContentWrap>
</template>
<style lang="scss" scoped></style>
