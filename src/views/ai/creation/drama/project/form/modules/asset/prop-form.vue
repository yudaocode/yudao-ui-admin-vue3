<!-- AI 短剧：新增 / 编辑道具；道具即类型为道具的视觉资产 -->
<script setup lang="ts">
import type { AiDramaVisualAssetRespVO } from '@/api/ai/creation/drama/asset'
import type { FormInstance } from 'element-plus'

import { createDramaVisualAsset, updateDramaVisualAsset } from '@/api/ai/creation/drama/asset'

defineOptions({ name: 'AiDramaPropForm' })

const props = defineProps<{
  projectId: number // 项目编号
  sceneNos: number[] // 当前分镜的镜头序号
}>()
const emit = defineEmits<{ success: [] }>()
const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formRef = ref<FormInstance>()
const formData = reactive({
  id: undefined as number | undefined,
  title: '',
  prompt: '',
  referenceImageUrl: '',
  shotNumbers: [] as number[]
})
const formRules = reactive({
  title: [{ required: true, message: '名称不能为空', trigger: 'blur' }]
})

/** 打开：传入道具时为编辑 */
function open(asset?: AiDramaVisualAssetRespVO) {
  dialogVisible.value = true
  formData.id = asset?.id
  formData.title = asset?.title || ''
  formData.prompt = asset?.prompt || ''
  formData.referenceImageUrl = asset?.referenceImages?.referenceImageUrl || ''
  formData.shotNumbers = asset?.referenceImages?.shotNumbers || []
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  const data = { ...formData }
  if (formData.id) {
    await updateDramaVisualAsset(data)
  } else {
    await createDramaVisualAsset({ ...data, projectId: props.projectId })
  }
  message.success(t('common.saveSuccess'))
  dialogVisible.value = false
  emit('success')
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="formData.id ? '编辑道具' : '新增道具'" width="560px">
    <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="100px">
      <ElFormItem label="道具名称" prop="title">
        <ElInput v-model="formData.title" maxlength="128" />
      </ElFormItem>
      <ElFormItem label="出图提示词">
        <ElInput v-model="formData.prompt" type="textarea" :rows="4" maxlength="2000" />
      </ElFormItem>
      <ElFormItem label="参考图">
        <ImageUpload
          v-model="formData.referenceImageUrl"
          height="96px"
          width="96px"
          :max-size="10"
        />
      </ElFormItem>
      <ElFormItem label="出现的镜头">
        <template #label>
          <Tooltip message="镜头未单独指定道具时，按这里关联" title="出现的镜头" />
        </template>
        <ElSelect
          v-model="formData.shotNumbers"
          multiple
          filterable
          placeholder="请选择出现的镜头"
          class="!w-full"
        >
          <ElOption v-for="item in sceneNos" :key="item" :label="`镜头 ${item}`" :value="item" />
        </ElSelect>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
