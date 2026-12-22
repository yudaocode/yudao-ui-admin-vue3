<!-- AI 短剧：新增 / 编辑场景 -->
<script setup lang="ts">
import type { AiDramaLocationRespVO } from '@/api/ai/creation/drama/asset'
import type { FormInstance } from 'element-plus'

import {
  createDramaLocation,
  deleteDramaLocationCandidate,
  updateDramaLocation
} from '@/api/ai/creation/drama/asset'

import AssetImage from './asset-image.vue'

defineOptions({ name: 'AiDramaLocationForm' })

const props = defineProps<{
  projectId: number // 项目编号
  locations: AiDramaLocationRespVO[] // 项目的场景：用于展示编辑中场景的最新候选图
}>()
const emit = defineEmits<{ success: [] }>()
const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formRef = ref<FormInstance>()
const formData = reactive({
  id: undefined as number | undefined,
  name: '',
  description: '',
  crowd: false,
  crowdDescription: '',
  availableSlots: [] as string[],
  referenceImageUrl: '',
  selectedIndex: undefined as number | undefined
})
const formRules = reactive({ name: [{ required: true, message: '名称不能为空', trigger: 'blur' }] })
const currentLocation = computed(() => props.locations.find((item) => item.id === formData.id))

/** 打开：传入场景时为编辑 */
function open(location?: AiDramaLocationRespVO) {
  dialogVisible.value = true
  formData.id = location?.id
  formData.name = location?.name || ''
  formData.description = location?.description || ''
  formData.crowd = !!location?.crowd
  formData.crowdDescription = location?.crowdDescription || ''
  formData.availableSlots = location?.availableSlots || []
  formData.referenceImageUrl = location?.referenceImageUrl || ''
  formData.selectedIndex = location?.selectedIndex
}

/** 删除一张候选图：删除前的候选图记为上一版，可撤销 */
async function handleDeleteCandidate(index: number) {
  try {
    await message.delConfirm('删除这张候选图后，可通过「撤销」恢复，是否继续？')
  } catch {
    return
  }
  await deleteDramaLocationCandidate(formData.id!, index)
  formData.selectedIndex = undefined
  message.success(t('common.delSuccess'))
  emit('success')
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  if (formData.id) {
    await updateDramaLocation({ ...formData })
  } else {
    await createDramaLocation({ ...formData, projectId: props.projectId })
  }
  message.success(t('common.saveSuccess'))
  dialogVisible.value = false
  emit('success')
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="formData.id ? '编辑场景' : '新增场景'" width="600px">
    <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="90px">
      <ElFormItem label="场景名称" prop="name">
        <ElInput v-model="formData.name" maxlength="64" />
      </ElFormItem>
      <ElFormItem label="场景设定">
        <ElInput v-model="formData.description" type="textarea" :rows="3" maxlength="2000" />
      </ElFormItem>
      <ElFormItem label="可站位置">
        <ElSelect
          v-model="formData.availableSlots"
          multiple
          filterable
          allow-create
          default-first-option
          placeholder="例如：门口、窗边；输入后回车添加"
          class="!w-full"
        />
      </ElFormItem>
      <ElFormItem label="有群演">
        <ElSwitch v-model="formData.crowd" />
      </ElFormItem>
      <ElFormItem v-if="formData.crowd" label="群演描述">
        <ElInput
          v-model="formData.crowdDescription"
          placeholder="人数、服饰、位置、姿态"
          maxlength="500"
        />
      </ElFormItem>
      <ElFormItem label="参考图">
        <ImageUpload
          v-model="formData.referenceImageUrl"
          height="96px"
          width="96px"
          :max-size="10"
        />
      </ElFormItem>
      <ElFormItem v-if="currentLocation?.imageUrls?.length" label="选用候选">
        <div class="flex flex-wrap gap-8px">
          <div
            v-for="(url, index) in currentLocation.imageUrls"
            :key="url + index"
            class="relative cursor-pointer rounded-6px p-2px"
            :class="
              formData.selectedIndex === index
                ? 'outline outline-2 outline-[var(--el-color-primary)]'
                : ''
            "
            @click="formData.selectedIndex = index"
          >
            <AssetImage :url="url" size="80px" />
            <Icon
              icon="ep:circle-close-filled"
              class="absolute right-4px top-4px text-[var(--el-color-danger)]"
              @click.stop="handleDeleteCandidate(index)"
            />
          </div>
        </div>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
