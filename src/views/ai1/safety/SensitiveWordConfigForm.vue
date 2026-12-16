<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="720px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="配置名称" prop="name">
        <el-input
          v-model="formData.name"
          placeholder="请输入配置名称"
          maxlength="100"
          show-word-limit
        />
      </el-form-item>
      <!-- TODO @AI：字典噢； -->
      <el-form-item label="分类" prop="category">
        <el-select
          v-model="formData.category"
          filterable
          allow-create
          default-first-option
          placeholder="请选择分类，或输入新的分类后回车"
          class="!w-1/1"
        >
          <el-option v-for="item in categoryList" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="2"
          placeholder="请输入描述"
          maxlength="512"
          show-word-limit
        />
      </el-form-item>
      <el-form-item label="敏感词" prop="words">
        <div class="w-1/1" @paste.capture="handleWordsPaste">
          <el-select
            v-model="formData.words"
            multiple
            filterable
            allow-create
            default-first-option
            clearable
            collapse-tags
            collapse-tags-tooltip
            :max-collapse-tags="30"
            :reserve-keyword="false"
            :multiple-limit="WORD_MAX_COUNT"
            placeholder="输入后回车，支持粘贴多行（每行一个）"
            no-data-text="输入敏感词后回车"
            class="!w-1/1"
          />
        </div>
        <div class="text-12px text-[var(--el-text-color-secondary)]">
          共 {{ formData.words.length }} 个；匹配时不区分大小写，按原文逐字比较
        </div>
      </el-form-item>
      <el-form-item label="命中动作" prop="action">
        <el-radio-group v-model="formData.action">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_SENSITIVE_WORD_ACTION)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
        <div class="w-1/1 text-12px leading-20px text-[var(--el-text-color-secondary)]">
          {{ actionTip }}
        </div>
      </el-form-item>
      <el-form-item
        v-if="formData.action === AiSensitiveWordActionEnum.REPLACE"
        label="替换文本"
        prop="replacement"
      >
        <el-input v-model="formData.replacement" placeholder="为空时默认 ***" maxlength="64" />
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
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import { SensitiveWordConfigApi, SensitiveWordConfig } from '@/api/ai1/safety'
import { AiSensitiveWordActionEnum } from '@/views/ai1/utils/constants'

/** AI 敏感词配置表单 */
defineOptions({ name: 'AiSensitiveWordConfigForm' })

defineProps<{
  categoryList: string[] // 已有的分类
}>()

const WORD_MAX_COUNT = 5000 // 敏感词的数量上限，与后端一致
const WORD_MAX_LENGTH = 64 // 单个敏感词的最大长度，与后端一致

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const createFormData = (): SensitiveWordConfig => ({
  id: undefined,
  category: '',
  name: '',
  description: undefined,
  words: [],
  action: AiSensitiveWordActionEnum.BLOCK,
  replacement: '***',
  status: CommonStatusEnum.ENABLE
})
const formData = ref<SensitiveWordConfig>(createFormData())
const formRules = reactive({
  name: [{ required: true, message: '配置名称不能为空', trigger: 'blur' }],
  category: [
    { required: true, message: '分类不能为空', trigger: 'change' },
    { max: 64, message: '分类长度不能超过 64 个字符', trigger: 'change' }
  ],
  words: [
    { required: true, type: 'array', message: '敏感词不能为空', trigger: 'change' },
    {
      validator: (_rule: any, value: string[], callback: any) => {
        const invalid = value.find((word) => !word.trim() || word.trim().length > WORD_MAX_LENGTH)
        if (invalid !== undefined) {
          callback(new Error(`敏感词不能为空，每个不超过 ${WORD_MAX_LENGTH} 个字符：${invalid}`))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ],
  action: [{ required: true, message: '命中动作不能为空', trigger: 'change' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref() // 表单 Ref

/** 命中动作的说明 */
const actionTip = computed(() => {
  switch (formData.value.action) {
    case AiSensitiveWordActionEnum.BLOCK:
      return '用户的提问命中时拒绝发送；同时通过系统指令要求模型拒答相关话题'
    case AiSensitiveWordActionEnum.REPLACE:
      return '用户的提问里命中的词替换成替换文本后再发送；同时通过系统指令要求模型回复时用替换文本代替'
    default:
      return '只记录日志，照常发送'
  }
})

/** 粘贴多行文本：每行一个敏感词，合并进已有的敏感词并去重；单行文本按输入框的默认行为处理 */
const handleWordsPaste = (event: ClipboardEvent) => {
  const text = event.clipboardData?.getData('text') ?? ''
  if (!/[\r\n]/.test(text)) {
    return
  }
  event.preventDefault()
  event.stopPropagation()
  const words = text
    .split(/[\r\n]+/)
    .map((word) => word.trim())
    .filter((word) => word)
  const merged = Array.from(new Set([...formData.value.words, ...words]))
  if (merged.length > WORD_MAX_COUNT) {
    message.warning(`敏感词不能超过 ${WORD_MAX_COUNT} 个，超出的部分没有加入`)
  }
  formData.value.words = merged.slice(0, WORD_MAX_COUNT)
  formRef.value?.validateField('words')
}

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
      formData.value = await SensitiveWordConfigApi.getSensitiveWordConfig(id)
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
    // TODO @AI：是不是不用 ...formData.value；参考下 agents md 噢；
    const data = { ...formData.value }
    if (formType.value === 'create') {
      await SensitiveWordConfigApi.createSensitiveWordConfig(data)
      message.success(t('common.createSuccess'))
    } else {
      await SensitiveWordConfigApi.updateSensitiveWordConfig(data)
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
  formData.value = createFormData()
  formRef.value?.resetFields()
}
</script>
