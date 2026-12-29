<!-- 本地内容恢复：编辑后没有保存就离开时，下次打开提示 -->
<script lang="ts" setup>
import type { Draft } from '../composables/use-draft'

import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'SurveyDesignerDraftRecoveryDialog' })

const props = defineProps<{
  draft: Draft // 草稿状态
}>()

const message = useMessage()

const { recovery } = props.draft

/** 恢复前不能关闭，否则继续编辑会覆盖本地内容 */
function handleBeforeClose() {
  message.warning('请先选择是否恢复未保存的内容')
}
</script>

<template>
  <Dialog
    :model-value="!!recovery"
    title="发现未保存的内容"
    width="480"
    append-to-body
    :fullscreen="false"
    :close-on-press-escape="false"
    :before-close="handleBeforeClose"
  >
    <div class="leading-24px">
      这台电脑上有 {{ formatDateTime(recovery?.time) }} 编辑但没有保存的内容。
      恢复会替换当前打开的内容，恢复后可以撤销。
    </div>
    <template #footer>
      <ElButton type="primary" @click="draft.restoreBackup">恢复</ElButton>
      <ElButton @click="draft.discardBackup">不恢复</ElButton>
    </template>
  </Dialog>
</template>
