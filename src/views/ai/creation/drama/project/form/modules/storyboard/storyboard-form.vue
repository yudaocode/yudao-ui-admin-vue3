<!-- AI 短剧：新增 / 编辑分镜；字段与单镜编辑区共用 -->
<script setup lang="ts">
import type { AiDramaProjectDetailRespVO } from '@/api/ai/creation/drama/project'
import type { AiDramaStoryboardRespVO } from '@/api/ai/creation/drama/storyboard'

import { createDramaStoryboard, updateDramaStoryboard } from '@/api/ai/creation/drama/storyboard'

import StoryboardFields from './storyboard-fields.vue'

defineOptions({ name: 'AiDramaStoryboardForm' })

defineProps<{ detail: AiDramaProjectDetailRespVO }>()
const emit = defineEmits<{ success: [id: number] }>()
const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formLoading = ref(false)
const editing = ref(false) // 是否编辑：否则为新增
const fieldsRef = ref<InstanceType<typeof StoryboardFields>>()

/** 打开表单：编辑时复制一份分镜，修改不影响列表；新增时默认排在最后 */
async function open(storyboard?: AiDramaStoryboardRespVO, defaultSceneNo?: number) {
  dialogVisible.value = true
  editing.value = !!storyboard
  await nextTick()
  fieldsRef.value?.load(storyboard)
  if (!storyboard && defaultSceneNo && fieldsRef.value) {
    fieldsRef.value.getState().formData.sceneNo = defaultSceneNo
  }
}

/** 提交表单 */
async function submitForm() {
  if (!fieldsRef.value) {
    return
  }
  const data = fieldsRef.value.buildData()
  formLoading.value = true
  try {
    let id = data.id
    if (id) {
      await updateDramaStoryboard(data)
    } else {
      id = await createDramaStoryboard(data)
    }
    message.success(t('common.saveSuccess'))
    dialogVisible.value = false
    emit('success', id)
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="editing ? '编辑镜头' : '新增镜头'" width="820px">
    <StoryboardFields ref="fieldsRef" :detail="detail" />
    <template #footer>
      <ElButton type="primary" :loading="formLoading" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
