<!-- AI 短剧：合成成片弹窗，画布中使用；合成设置与分镜工作台的成片条共用 -->
<script setup lang="ts">
import type { AiDramaProjectDetailRespVO } from '@/api/ai1/creation/drama/project'

import { DramaComposePanel } from '../../components'

defineOptions({ name: 'AiDramaComposeForm' })

defineProps<{ detail: AiDramaProjectDetailRespVO }>()
const emit = defineEmits<{ success: [] }>()

const dialogVisible = ref(false)
const panelRef = ref<InstanceType<typeof DramaComposePanel>>()

/** 打开：storyboardIds 为画布中视频节点的顺序，为空时按镜头顺序 */
async function open(storyboardIds?: number[]) {
  dialogVisible.value = true
  await nextTick()
  panelRef.value?.reset(storyboardIds)
}

/** 已提交合成：关闭弹窗 */
function handleSuccess() {
  dialogVisible.value = false
  emit('success')
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="合成成片" width="720px">
    <DramaComposePanel
      ref="panelRef"
      :detail="detail"
      @success="handleSuccess"
      @refresh="emit('success')"
    />
  </Dialog>
</template>
