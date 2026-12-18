<!-- AI 短剧：新增 / 编辑配乐、参考音频 -->
<script setup lang="ts">
import type { AiDramaProjectDetailRespVO } from '@/api/ai/creation/drama/project'
import type { AiDramaAudioRespVO } from '@/api/ai/creation/drama/asset'
import type { FormInstance } from 'element-plus'

import { createDramaAudio, updateDramaAudio } from '@/api/ai/creation/drama/asset'
import { AiDramaAudioTypeEnum } from '@/utils/constants'

defineOptions({ name: 'AiDramaAudioForm' })

const props = defineProps<{ detail: AiDramaProjectDetailRespVO }>()
const emit = defineEmits<{ success: [] }>()
const message = useMessage()

const dialogVisible = ref(false)
const saving = ref(false)
const formRef = ref<FormInstance>()
const formData = ref<Partial<AiDramaAudioRespVO> & Pick<AiDramaAudioRespVO, 'fileUrl'>>({
  fileUrl: ''
})
const formRules = reactive({
  fileUrl: [{ required: true, message: '音频文件不能为空', trigger: 'change' }]
})

/** 打开表单：编辑时复制一份音频（含使用的镜头），修改不影响列表 */
function open(audio?: AiDramaAudioRespVO) {
  dialogVisible.value = true
  resetForm()
  // DONE @AI：类似这种，是不是不要这么赋值？直接整个赋值？按照别的模块？（改为整个赋值）
  if (audio) {
    formData.value = {
      ...audio,
      storyboardIds: [...(audio.storyboardIds || [])],
      volume: audio.volume ?? 0.12, // 未设置时，合成按默认音量 0.12 混入
      startOffset: audio.startOffset ?? 0
    }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  saving.value = true
  try {
    // 提交请求
    // DONE @AI：类似这种，不是直接 formData 提交？类似别的模块；（改为直接提交 formData）
    const data = { ...formData.value, projectId: props.detail.project.id } as AiDramaAudioRespVO
    if (data.id) {
      await updateDramaAudio(data)
    } else {
      await createDramaAudio(data)
    }
    message.success('保存成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    saving.value = false
  }
}

/** 重置表单：整体替换，不残留上次编辑的编号、字段 */
function resetForm() {
  formData.value = {
    id: undefined,
    type: AiDramaAudioTypeEnum.BGM,
    name: '',
    fileUrl: '',
    storyboardIds: [],
    volume: 1,
    startOffset: 0
  }
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="formData.id ? '编辑音频' : '新增音频'" width="600px">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
      <el-form-item label="类型" prop="type">
        <el-radio-group v-model="formData.type" :disabled="!!formData.id">
          <el-radio :value="AiDramaAudioTypeEnum.BGM">配乐</el-radio>
          <el-radio :value="AiDramaAudioTypeEnum.REFERENCE">参考音频</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入名称" maxlength="64" />
      </el-form-item>
      <el-form-item v-if="!formData.id" label="音频文件" prop="fileUrl">
        <FileUpload v-model="formData.fileUrl" :accept="['mp3', 'wav', 'm4a']" :max-size="20" />
      </el-form-item>
      <el-form-item label="使用的镜头">
        <template #label>
          <Tooltip message="为空表示候选，暂不使用" title="使用的镜头" />
        </template>
        <el-select
          v-model="formData.storyboardIds"
          multiple
          placeholder="请选择使用的镜头"
          class="!w-full"
        >
          <el-option
            v-for="item in detail.storyboards"
            :key="item.id"
            :label="`#${item.sceneNo} ${item.title || '未命名镜头'}`"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <template v-if="formData.id">
        <el-form-item label="音量">
          <el-input-number
            v-model="formData.volume"
            :min="0"
            :max="2"
            :step="0.1"
            :precision="2"
            controls-position="right"
          />
        </el-form-item>
        <el-form-item label="起始偏移（秒）">
          <el-input-number
            v-model="formData.startOffset"
            :min="0"
            :step="0.5"
            :precision="1"
            controls-position="right"
          />
        </el-form-item>
      </template>
    </el-form>
    <template #footer>
      <el-button type="primary" :loading="saving" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
