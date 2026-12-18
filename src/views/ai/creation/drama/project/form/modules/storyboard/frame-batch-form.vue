<!-- AI 短剧：批量生成关键帧；当前剧本中镜头序号在范围内、还没有关键帧的镜头 -->
<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import { generateDramaStoryboardFrameBatch } from '@/api/ai/creation/drama/storyboard'

defineOptions({ name: 'AiDramaFrameBatchForm' })

const props = defineProps<{ projectId: number; modelId?: number }>()
const emit = defineEmits<{ success: [] }>()
const message = useMessage()

const dialogVisible = ref(false)
const saving = ref(false)
const formData = reactive({ startSceneNo: 1, endSceneNo: 10 })
const formRules = reactive<FormRules>({
  startSceneNo: [{ required: true, message: '开始的镜头序号不能为空', trigger: 'blur' }],
  endSceneNo: [{ required: true, message: '结束的镜头序号不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 设为开场 10 镜 */
function setOpening() {
  formData.startSceneNo = 1
  formData.endSceneNo = 10
  formRef.value?.clearValidate()
}

/** 打开弹窗 */
function open() {
  setOpening()
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // TODO @AI：注释，需要补齐么？
  saving.value = true
  try {
    const count = await generateDramaStoryboardFrameBatch({
      projectId: props.projectId,
      modelId: props.modelId!,
      ...formData
    })
    message.success(count ? `已提交 ${count} 个镜头` : '没有需要生成关键帧的镜头')
    dialogVisible.value = false
    emit('success')
  } finally {
    saving.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="批量生成关键帧" width="480px">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
      <!-- 起止序号各自校验，嵌套的表单项保持同一行 -->
      <el-form-item label="镜头序号">
        <el-form-item prop="startSceneNo">
          <el-input-number
            v-model="formData.startSceneNo"
            :min="1"
            controls-position="right"
            class="!w-120px"
          />
        </el-form-item>
        <span class="mx-8px">至</span>
        <el-form-item prop="endSceneNo">
          <el-input-number
            v-model="formData.endSceneNo"
            :min="formData.startSceneNo"
            controls-position="right"
            class="!w-120px"
          />
        </el-form-item>
      </el-form-item>
      <el-form-item>
        <el-button link type="primary" @click="setOpening">开场 10 镜</el-button>
      </el-form-item>
    </el-form>
    <div class="text-12px leading-18px text-[var(--el-text-color-secondary)]">
      一次最多 40 个镜头；已有关键帧、出图中、镜头视频生成中的跳过，需要重画时请在镜头上单独生成
    </div>
    <template #footer>
      <el-button @click="dialogVisible = false">取 消</el-button>
      <el-button type="primary" :loading="saving" @click="submitForm">生 成</el-button>
    </template>
  </Dialog>
</template>
