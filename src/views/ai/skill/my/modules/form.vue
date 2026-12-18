<!-- 技能新增和编辑表单 -->
<script setup lang="ts">
import type { AiSkillRespVO } from '@/api/ai/skill'
import type { FormInstance } from 'element-plus'

import { getIntDictOptions } from '@/utils/dict'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { createSkillMy, getSkill, updateSkillMy } from '@/api/ai/skill'

defineOptions({ name: 'AiSkillForm' })

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}技能`)
const formData = ref({
  id: undefined as number | undefined,
  name: undefined as string | undefined,
  description: undefined as string | undefined,
  version: '1.0.0',
  status: CommonStatusEnum.ENABLE as number
})
const formRules = reactive({
  name: [
    { required: true, message: '技能名称不能为空', trigger: 'blur' },
    { max: 100, message: '技能名称不能超过 100 个字符', trigger: 'blur' },
    {
      pattern: /^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/,
      message: '仅支持英文字母、数字、中划线，且不能以中划线开头或结尾',
      trigger: 'blur'
    }
  ],
  description: [{ required: true, message: '技能简介不能为空', trigger: 'blur' }],
  version: [{ required: true, message: '版本不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data = await getSkill(id)
      formData.value = {
        id: data.id,
        name: data.name,
        description: data.description,
        version: data.version,
        status: data.status
      }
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
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as AiSkillRespVO
    if (!formData.value.id) {
      await createSkillMy(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateSkillMy(data)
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
    name: undefined,
    description: undefined,
    version: '1.0.0',
    status: CommonStatusEnum.ENABLE
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="620px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <!-- 新增时提示 -->
      <el-alert
        v-if="!formData.id"
        class="!mb-18px"
        type="info"
        :closable="false"
        show-icon
        title="创建后自动生成 SKILL.md 与 scripts/、reference/，可在“文件管理”中编辑"
      />
      <el-form-item label="技能名称" prop="name">
        <template #label>
          <Tooltip message="英文字母/数字/中划线，如 order-analysis" title="技能名称" />
        </template>
        <el-input
          v-model="formData.name"
          :disabled="!!formData.id"
          placeholder="请输入技能名称"
          maxlength="100"
        />
      </el-form-item>
      <el-form-item label="技能简介" prop="description">
        <template #label>
          <Tooltip
            message="给人阅读的简介，用于列表与市场展示；模型看到的说明取自 SKILL.md 头信息的 description"
            title="技能简介"
          />
        </template>
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入技能简介"
          maxlength="1024"
          show-word-limit
        />
      </el-form-item>
      <el-form-item label="版本" prop="version">
        <el-input
          v-model="formData.version"
          placeholder="请输入版本"
          maxlength="32"
          class="!w-160px"
        />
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
