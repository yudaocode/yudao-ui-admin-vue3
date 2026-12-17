<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="860px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="工具名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入工具名称" maxlength="100" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item prop="code">
            <template #label>
              <Tooltip
                title="工具标识"
                message="模型调用时使用的函数名：字母开头，只能包含字母、数字、下划线"
              />
            </template>
            <el-input v-model="formData.code" placeholder="如 query_order" maxlength="64" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item prop="description">
        <template #label>
          <Tooltip title="工具描述" message="告诉模型这个工具能做什么、什么时候调用" />
        </template>
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="2"
          placeholder="请输入工具描述"
          maxlength="1000"
        />
      </el-form-item>
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="分类" prop="category">
            <el-input v-model="formData.category" placeholder="如 查询、通知" maxlength="64" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="版本号" prop="version">
            <el-input v-model="formData.version" placeholder="如 1.0.0" maxlength="32" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="16">
        <el-col :span="12">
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
        </el-col>
        <el-col :span="12">
          <el-form-item prop="needConfirm">
            <template #label>
              <Tooltip
                title="调用前确认"
                message="开启后，Agent 调用该工具前需要用户在对话中确认"
              />
            </template>
            <el-switch v-model="formData.needConfirm" aria-label="调用前确认" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-divider content-position="left">工具实现</el-divider>
      <el-form-item label="脚本类型" prop="type">
        <el-radio-group v-model="formData.type">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_SCRIPT_TYPE)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="formData.type === AiScriptTypeEnum.BEAN" prop="beanName">
        <template #label>
          <Tooltip title="Bean 名称" message="后端已注册的工具 Bean，由开发者在代码中实现" />
        </template>
        <el-select
          v-model="formData.beanName"
          placeholder="请选择 Bean 名称"
          filterable
          clearable
          class="w-1/1"
        >
          <el-option v-for="name in beanNames" :key="name" :label="name" :value="name" />
        </el-select>
      </el-form-item>
      <el-form-item v-else label="脚本代码" prop="scriptCode">
        <div class="mb-8px w-full text-12px text-[var(--el-text-color-secondary)]">
          {{
            formData.type === AiScriptTypeEnum.GROOVY
              ? 'Groovy 脚本与后端同进程执行、没有隔离：需要平台开启 yudao.ai1.custom-tool.groovy-enabled'
              : 'JavaScript 只做数据转换：定义 function main(input)，返回值作为工具结果'
          }}
        </div>
        <el-input
          v-model="formData.scriptCode"
          type="textarea"
          :rows="10"
          :placeholder="scriptPlaceholder"
          input-style="font-family: var(--el-font-family-mono, monospace)"
        />
      </el-form-item>
      <el-form-item prop="inputSchema">
        <template #label>
          <Tooltip
            title="入参 Schema"
            message="JSON Schema 对象，告诉模型如何组装入参；不填表示无入参"
          />
        </template>
        <el-input
          v-model="formData.inputSchema"
          type="textarea"
          :rows="5"
          :placeholder="INPUT_SCHEMA_PLACEHOLDER"
          input-style="font-family: var(--el-font-family-mono, monospace)"
        />
      </el-form-item>
      <el-form-item label="出参 Schema" prop="outputSchema">
        <el-input
          v-model="formData.outputSchema"
          type="textarea"
          :rows="3"
          placeholder="JSON Schema 对象，仅用于说明返回结构，可不填"
          input-style="font-family: var(--el-font-family-mono, monospace)"
        />
      </el-form-item>

      <!-- 试运行：按已保存的配置执行 -->
      <template v-if="formType === 'update'">
        <el-divider content-position="left">试运行</el-divider>
        <el-form-item label="入参">
          <el-input
            v-model="testArguments"
            type="textarea"
            :rows="3"
            :placeholder="TEST_ARGUMENTS_PLACEHOLDER"
            input-style="font-family: var(--el-font-family-mono, monospace)"
          />
        </el-form-item>
        <el-form-item label="执行">
          <el-button :loading="testing" @click="handleTest">
            <Icon icon="ep:video-play" class="mr-5px" /> 试运行
          </el-button>
          <span class="ml-12px text-12px text-[var(--el-text-color-secondary)]">
            按已保存的配置执行，修改后请先保存
          </span>
          <template v-if="testResult">
            <el-alert
              :type="testResult.success ? 'success' : 'error'"
              :title="`${testResult.success ? '执行成功' : '执行失败'}，耗时 ${testResult.elapsedMs} ms`"
              :closable="false"
              show-icon
              class="mt-12px"
            />
            <pre
              class="mt-8px mb-0 w-full max-h-240px overflow-auto rounded-4px bg-[var(--el-fill-color-light)] p-8px text-12px leading-18px whitespace-pre-wrap break-all"
              >{{ testResult.result || '（空）' }}</pre>
          </template>
        </el-form-item>
      </template>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading || testing">
        保 存
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import { getIntDictOptions, DICT_TYPE } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import { jsonParseObject } from '@/utils'
import { pick } from 'lodash-es'
import {
  createToolMy,
  getToolBeanNameList,
  getToolMy,
  testToolMy,
  updateToolMy
} from '@/api/ai1/tool'
import type { AiToolSaveReqVO, AiToolTestRespVO } from '@/api/ai1/tool'
import { AiScriptTypeEnum } from '@/views/ai1/utils/constants'

/** AI 工具表单：位于“工具配置”，保存为私有；公开、下架由管理员在控制台操作 */
defineOptions({ name: 'AiToolForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const formData = ref<Partial<AiToolSaveReqVO>>({
  id: undefined,
  code: undefined,
  name: undefined,
  description: undefined,
  category: undefined,
  type: AiScriptTypeEnum.JAVASCRIPT,
  inputSchema: undefined,
  outputSchema: undefined,
  beanName: undefined,
  scriptCode: undefined,
  needConfirm: false,
  status: CommonStatusEnum.ENABLE,
  version: '1.0.0'
})
/** JSON Schema 校验：可不填，填写时必须是 JSON 对象 */
const validateSchema = (_rule: any, value: any, callback: any) => {
  if (value?.trim() && !jsonParseObject(value)) {
    callback(new Error('需为合法 JSON 对象'))
    return
  }
  callback()
}
const formRules = reactive({
  name: [{ required: true, message: '工具名称不能为空', trigger: 'blur' }],
  code: [
    { required: true, message: '工具标识不能为空', trigger: 'blur' },
    {
      pattern: /^[a-zA-Z][a-zA-Z0-9_]{0,63}$/,
      message: '工具标识需以字母开头，只能包含字母、数字、下划线',
      trigger: 'blur'
    }
  ],
  description: [{ required: true, message: '工具描述不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '脚本类型不能为空', trigger: 'change' }],
  beanName: [{ required: true, message: 'Bean 名称不能为空', trigger: 'change' }],
  scriptCode: [{ required: true, message: '脚本代码不能为空', trigger: 'blur' }],
  version: [
    { pattern: /^\d+\.\d+\.\d+$/, message: '版本号格式为 主版本.次版本.修订号', trigger: 'blur' }
  ],
  inputSchema: [{ validator: validateSchema, trigger: 'blur' }],
  outputSchema: [{ validator: validateSchema, trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const formRef = ref() // 表单 Ref

const beanNames = ref<string[]>([]) // 可选的内置工具 Bean 名称
const INPUT_SCHEMA_PLACEHOLDER =
  '如 {"type":"object","properties":{"orderNo":{"type":"string","description":"订单号"}},"required":["orderNo"]}'
const TEST_ARGUMENTS_PLACEHOLDER = 'JSON 对象，如 {"orderNo":"A001"}；不填按 {} 执行'
/** 脚本代码的占位提示 */
const scriptPlaceholder = computed(() =>
  formData.value.type === AiScriptTypeEnum.GROOVY
    ? 'import java.util.Map;\n\npublic class MyTool {\n    public Object execute(Map<String, Object> arguments) {\n        return "结果";\n    }\n}'
    : 'function main(input) {\n  return { result: input.a + input.b }\n}'
)

const testing = ref(false) // 试运行中
const testArguments = ref('') // 试运行的入参
const testResult = ref<AiToolTestRespVO>() // 本次打开后最近一次试运行结果

/** 打开弹窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  // 加载内置工具 Bean 名称
  getToolBeanNameList().then((data) => (beanNames.value = data))
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getToolMy(id)
      formData.value = pick(data, Object.keys(formData.value))
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 试运行：按已保存的配置执行 */
const handleTest = async () => {
  if (testArguments.value.trim() && !jsonParseObject(testArguments.value)) {
    message.warning('入参需为合法 JSON 对象')
    return
  }
  testResult.value = undefined
  testing.value = true
  try {
    testResult.value = await testToolMy(formData.value.id!, testArguments.value)
  } finally {
    testing.value = false
  }
}

/** 提交表单 */
const submitForm = async () => {
  // 校验表单
  await formRef.value.validate()
  // 提交请求
  formLoading.value = true
  try {
    const data = { ...formData.value } as AiToolSaveReqVO
    // 只提交当前脚本类型的实现字段
    if (data.type === AiScriptTypeEnum.BEAN) {
      data.scriptCode = undefined
    } else {
      data.beanName = undefined
    }
    if (formType.value === 'create') {
      await createToolMy(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateToolMy(data)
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
    code: undefined,
    name: undefined,
    description: undefined,
    category: undefined,
    type: AiScriptTypeEnum.JAVASCRIPT,
    inputSchema: undefined,
    outputSchema: undefined,
    beanName: undefined,
    scriptCode: undefined,
    needConfirm: false,
    status: CommonStatusEnum.ENABLE,
    version: '1.0.0'
  }
  testArguments.value = ''
  testResult.value = undefined
  formRef.value?.resetFields()
}
</script>
