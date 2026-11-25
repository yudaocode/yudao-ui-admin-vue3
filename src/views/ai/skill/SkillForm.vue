<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="620px">
    <!-- TODO @AI：这个还是符合项目的风格吧。不用 label-postion 把？ -->
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      label-position="left"
      v-loading="formLoading"
    >
      <!-- 新增时提示 -->
      <el-alert
        v-if="formType === 'create'"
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
          :disabled="formType === 'update'"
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
<script setup lang="ts">
import { getIntDictOptions, DICT_TYPE } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import { SkillApi, SkillVO } from '@/api/ai/skill'

/** AI 技能表单：用户侧个人技能的新增、修改 */
defineOptions({ name: 'AiSkillForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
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
const formRef = ref() // 表单 Ref

/** 打开弹窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      const data = await SkillApi.getSkill(id)
      formData.value = {
        id: data.id,
        name: data.name,
        description: data.description,
        version: data.version,
        status: data.status
      }
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  await formRef.value.validate()
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as unknown as SkillVO
    if (formType.value === 'create') {
      await SkillApi.createSkillMy(data)
      message.success(t('common.createSuccess'))
    } else {
      await SkillApi.updateSkillMy(data)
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
const resetForm = () => {
  formData.value = {
    id: undefined,
    name: undefined,
    description: undefined,
    version: '1.0.0',
    status: CommonStatusEnum.ENABLE
  }
  formRef.value?.resetFields()
}
</script>
