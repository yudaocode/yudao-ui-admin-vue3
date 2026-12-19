<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ImFacePackItemSaveReqVO } from '@/api/im/manager/face/item'

import {
  createManagerFacePackItem,
  getManagerFacePackItem,
  updateManagerFacePackItem
} from '@/api/im/manager/face/item'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { probeImageSize } from '@/views/im/utils'

defineOptions({ name: 'ImManagerFacePackItemForm' })

const props = defineProps<{
  packId: number // 所属表情包编号，新增时提交
}>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}表情`)
const formLoading = ref(false)
const formData = ref<Partial<ImFacePackItemSaveReqVO>>({
  id: undefined,
  packId: 0,
  url: '',
  name: '',
  width: undefined,
  height: undefined,
  sort: 0,
  status: CommonStatusEnum.ENABLE
})
const formRules = reactive<FormRules>({
  url: [{ required: true, message: '表情图不能为空', trigger: 'change' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '排序不能为空', trigger: 'blur' }],
  // 宽高自动探测后允许手改，但提交前必须落 1-2048 范围；防止用户清空后 submit 让后端报错
  // 范围 rule 加 transform 把 null/undefined 透传给 async-validator，让空值只触发上面的 required 文案
  width: [
    { required: true, message: '宽度不能为空', trigger: 'change' },
    {
      type: 'integer',
      min: 1,
      max: 2048,
      message: '宽度需在 1 - 2048 像素之间',
      trigger: 'change',
      transform: (value) => (value == null ? value : Number(value))
    }
  ],
  height: [
    { required: true, message: '高度不能为空', trigger: 'change' },
    {
      type: 'integer',
      min: 1,
      max: 2048,
      message: '高度需在 1 - 2048 像素之间',
      trigger: 'change',
      transform: (value) => (value == null ? value : Number(value))
    }
  ]
})
const formRef = ref<FormInstance>()

/** 上传完成后从 URL 回探宽高，自动填表单（用户仍可手改） */
async function onUrlChange(url: string) {
  if (!url) {
    formData.value.width = undefined
    formData.value.height = undefined
    return
  }
  const size = await probeImageSize(url)
  formData.value.width = size.width
  formData.value.height = size.height
}

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getManagerFacePackItem(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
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
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as ImFacePackItemSaveReqVO
    if (!formData.value.id) {
      data.packId = props.packId
      await createManagerFacePackItem(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateManagerFacePackItem(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    packId: props.packId,
    url: '',
    name: '',
    width: undefined,
    height: undefined,
    sort: 0,
    status: CommonStatusEnum.ENABLE
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="500">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="表情图" prop="url">
        <ImageUpload v-model="formData.url" @update:model-value="onUrlChange" />
      </el-form-item>
      <el-form-item label="表情名" prop="name">
        <el-input
          v-model="formData.name"
          placeholder="可选；如「狗头」「捂脸」"
          maxlength="64"
          show-word-limit
          class="w-1/1"
        />
      </el-form-item>
      <!-- 尺寸：拆两个 form-item 让 prop / rules 各自绑定，避免单 form-item 时 rules 不生效 -->
      <el-form-item label="宽度" prop="width">
        <el-input-number
          v-model="formData.width"
          :min="1"
          :max="2048"
          controls-position="right"
          class="!w-1/3"
        />
        <span class="ml-2 text-12px text-[var(--el-text-color-placeholder)]">
          上传后自动探测；可手动调整（1 ~ 2048 像素）
        </span>
      </el-form-item>
      <el-form-item label="高度" prop="height">
        <el-input-number
          v-model="formData.height"
          :min="1"
          :max="2048"
          controls-position="right"
          class="!w-1/3"
        />
      </el-form-item>
      <el-form-item label="排序" prop="sort">
        <el-input-number
          v-model="formData.sort"
          :min="0"
          :max="9999"
          controls-position="right"
          class="!w-1/1"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formData.status" class="w-1/1">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
