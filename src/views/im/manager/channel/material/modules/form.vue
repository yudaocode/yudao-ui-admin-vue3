<!-- 频道素材新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ImChannelMaterialSaveReqVO } from '@/api/im/manager/channel/material'

import {
  createManagerChannelMaterial,
  getManagerChannelMaterial,
  updateManagerChannelMaterial
} from '@/api/im/manager/channel/material'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import { ChannelSelect } from '../../components'

defineOptions({ name: 'ImChannelMaterialForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}素材`)
const formLoading = ref(false)
const defaultData: Partial<ImChannelMaterialSaveReqVO> = {
  id: undefined,
  channelId: undefined,
  type: 1, // 内容类型；1 站内富文本 2 外链；参见 ImChannelMaterialTypeEnum
  title: '',
  coverUrl: '',
  summary: '',
  content: '',
  url: ''
}
const formData = ref<Partial<ImChannelMaterialSaveReqVO>>({ ...defaultData })
const formRules = reactive({
  channelId: [{ required: true, message: '所属频道不能为空', trigger: 'change' }],
  type: [{ required: true, message: '内容类型不能为空', trigger: 'change' }],
  title: [{ required: true, message: '标题不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getManagerChannelMaterial(id)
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
    const data = formData.value as ImChannelMaterialSaveReqVO
    if (!formData.value.id) {
      await createManagerChannelMaterial(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateManagerChannelMaterial(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="720">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="所属频道" prop="channelId">
        <ChannelSelect v-model="formData.channelId" placeholder="请选择频道" />
      </el-form-item>
      <el-form-item label="内容类型" prop="type">
        <el-radio-group v-model="formData.type">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.IM_CHANNEL_MATERIAL_TYPE)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="标题" prop="title">
        <el-input v-model="formData.title" placeholder="图文标题" maxlength="128" show-word-limit />
      </el-form-item>
      <el-form-item label="封面图" prop="coverUrl">
        <ImageUpload v-model="formData.coverUrl" />
      </el-form-item>
      <el-form-item label="摘要" prop="summary">
        <el-input
          v-model="formData.summary"
          placeholder="一句话摘要"
          type="textarea"
          :rows="2"
          maxlength="255"
          show-word-limit
        />
      </el-form-item>
      <!-- 内容类型为「站内富文本」时展示 content 富文本编辑器；「外链」时展示 url 输入 -->
      <el-form-item v-if="formData.type === 1" label="正文" prop="content">
        <Editor v-model="formData.content" />
      </el-form-item>
      <el-form-item v-else label="跳转链接" prop="url">
        <el-input v-model="formData.url" placeholder="https://example.com/..." />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
