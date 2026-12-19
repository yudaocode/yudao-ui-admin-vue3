<!-- 频道新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ImChannelSaveReqVO } from '@/api/im/manager/channel'

import {
  createManagerChannel,
  getManagerChannel,
  updateManagerChannel
} from '@/api/im/manager/channel'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'ImChannelForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}频道`)
const formLoading = ref(false)
const defaultData: ImChannelSaveReqVO = {
  id: undefined,
  code: '',
  name: '',
  avatar: '',
  sort: 0,
  status: CommonStatusEnum.ENABLE
}
const formData = ref<ImChannelSaveReqVO>({ ...defaultData })
const formRules = reactive({
  code: [
    { required: true, message: '频道编码不能为空', trigger: 'blur' },
    {
      pattern: /^[a-z][a-z0-9_]*$/,
      message: '只能由小写字母 / 数字 / 下划线组成，且以字母开头',
      trigger: 'blur'
    }
  ],
  name: [{ required: true, message: '频道名称不能为空', trigger: 'blur' }],
  avatar: [{ required: true, message: '频道头像不能为空', trigger: 'change' }],
  sort: [{ required: true, message: '排序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }]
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
      formData.value = await getManagerChannel(id)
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
    const data = formData.value
    if (!formData.value.id) {
      await createManagerChannel(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateManagerChannel(data)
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
  <Dialog :title="title" v-model="dialogVisible" width="520">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="频道编码" prop="code">
        <el-input
          v-model="formData.code"
          placeholder="如 system_notice"
          :disabled="!!formData.id"
        />
      </el-form-item>
      <el-form-item label="频道名称" prop="name">
        <el-input v-model="formData.name" placeholder="如 系统公告" />
      </el-form-item>
      <el-form-item label="频道头像" prop="avatar">
        <ImageUpload v-model="formData.avatar" />
      </el-form-item>
      <el-form-item label="排序" prop="sort">
        <el-input-number v-model="formData.sort" :min="0" controls-position="right" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formData.status">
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
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
