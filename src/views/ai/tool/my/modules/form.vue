<!-- 工具新增和编辑表单：保存为私有，公开、下架由管理员在控制台操作；编辑时可按已保存的配置试运行 -->
<script setup lang="ts">
import type { AiToolSaveReqVO, AiToolTestRespVO } from '@/api/ai/tool'
import type { FormInstance } from 'element-plus'

import { pick } from 'lodash-es'

import { getIntDictOptions } from '@/utils/dict'
import { DICT_TYPE, CommonStatusEnum, AiScriptTypeEnum } from '@/utils/constants'
import { jsonParseObject } from '@/utils'
import {
  createToolMy,
  getToolBeanNameList,
  getToolMy,
  testToolMy,
  updateToolMy
} from '@/api/ai/tool'

defineOptions({ name: 'AiToolForm' })
const emit = defineEmits<{ success: [] }>()

const INPUT_SCHEMA_PLACEHOLDER =
  '如 {"type":"object","properties":{"orderNo":{"type":"string","description":"订单号"}},"required":["orderNo"]}'
const TEST_ARGUMENTS_PLACEHOLDER = 'JSON 对象，如 {"orderNo":"A001"}；不填按 {} 执行'

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}工具`)
const formLoading = ref(false)
/** 默认表单数据 */
function createFormData(): Partial<AiToolSaveReqVO> {
  return {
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
}
const formData = ref<Partial<AiToolSaveReqVO>>(createFormData())

/** JSON Schema 校验：可不填，填写时必须是 JSON 对象 */
function validateSchema(_rule: any, value: any, callback: any) {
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
const formRef = ref<FormInstance>()

const beanNames = ref<string[]>([]) // 可选的内置工具 Bean 名称
const scriptPlaceholder = computed(() =>
  formData.value.type === AiScriptTypeEnum.GROOVY
    ? 'import java.util.Map;\n\npublic class MyTool {\n    public Object execute(Map<String, Object> arguments) {\n        return "结果";\n    }\n}'
    : 'function main(input) {\n  return { result: input.a + input.b }\n}'
) // 脚本代码的占位提示

const testing = ref(false) // 试运行中
const testArguments = ref('') // 试运行的入参
const testResult = ref<AiToolTestRespVO>() // 本次打开后最近一次试运行结果

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  // 加载内置工具 Bean 名称
  getToolBeanNameList().then((data) => (beanNames.value = data))
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data = await getToolMy(id)
      // TODO @AI：目前逻辑里，是有这么写的么？感觉得考虑下。。。（先 todo 这，晚点我们讨论下；）
      if (!data) {
        message.error('工具不存在或无权查看')
        dialogVisible.value = false
        return
      }
      formData.value = pick(data, Object.keys(formData.value))
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 试运行：按已保存的配置执行 */
async function handleTest() {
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
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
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
    if (!formData.value.id) {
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
function resetForm() {
  formData.value = createFormData()
  testArguments.value = ''
  testResult.value = undefined
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="860px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <ElRow :gutter="16">
        <ElCol :span="12">
          <ElFormItem label="工具名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入工具名称" maxlength="100" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem prop="code">
            <template #label>
              <Tooltip
                title="工具标识"
                message="模型调用时使用的函数名：字母开头，只能包含字母、数字、下划线"
              />
            </template>
            <ElInput v-model="formData.code" placeholder="如 query_order" maxlength="64" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem prop="description">
        <template #label>
          <Tooltip title="工具描述" message="告诉模型这个工具能做什么、什么时候调用" />
        </template>
        <ElInput
          v-model="formData.description"
          type="textarea"
          :rows="2"
          placeholder="请输入工具描述"
          maxlength="1000"
        />
      </ElFormItem>
      <ElRow :gutter="16">
        <ElCol :span="12">
          <ElFormItem label="分类" prop="category">
            <ElInput v-model="formData.category" placeholder="如 查询、通知" maxlength="64" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="版本号" prop="version">
            <ElInput v-model="formData.version" placeholder="如 1.0.0" maxlength="32" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="16">
        <ElCol :span="12">
          <ElFormItem label="状态" prop="status">
            <ElRadioGroup v-model="formData.status">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem prop="needConfirm">
            <template #label>
              <Tooltip
                title="调用前确认"
                message="开启后，Agent 调用该工具前需要用户在对话中确认"
              />
            </template>
            <ElSwitch v-model="formData.needConfirm" aria-label="调用前确认" />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElDivider content-position="left">工具实现</ElDivider>
      <ElFormItem label="脚本类型" prop="type">
        <ElRadioGroup v-model="formData.type">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_SCRIPT_TYPE)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem v-if="formData.type === AiScriptTypeEnum.BEAN" prop="beanName">
        <template #label>
          <Tooltip title="Bean 名称" message="后端已注册的工具 Bean，由开发者在代码中实现" />
        </template>
        <ElSelect
          v-model="formData.beanName"
          placeholder="请选择 Bean 名称"
          filterable
          clearable
          class="w-1/1"
        >
          <ElOption v-for="name in beanNames" :key="name" :label="name" :value="name" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-else label="脚本代码" prop="scriptCode">
        <div class="mb-8px w-full text-12px text-[var(--el-text-color-secondary)]">
          {{
            formData.type === AiScriptTypeEnum.GROOVY
              ? 'Groovy 脚本与后端同进程执行、没有隔离：需要平台开启 yudao.ai.custom-tool.groovy-enabled'
              : 'JavaScript 只做数据转换：定义 function main(input)，返回值作为工具结果'
          }}
        </div>
        <ElInput
          v-model="formData.scriptCode"
          type="textarea"
          :rows="10"
          :placeholder="scriptPlaceholder"
          input-style="font-family: var(--el-font-family-mono, monospace)"
        />
      </ElFormItem>
      <ElFormItem prop="inputSchema">
        <template #label>
          <Tooltip
            title="入参 Schema"
            message="JSON Schema 对象，告诉模型如何组装入参；不填表示无入参"
          />
        </template>
        <ElInput
          v-model="formData.inputSchema"
          type="textarea"
          :rows="5"
          :placeholder="INPUT_SCHEMA_PLACEHOLDER"
          input-style="font-family: var(--el-font-family-mono, monospace)"
        />
      </ElFormItem>
      <ElFormItem label="出参 Schema" prop="outputSchema">
        <ElInput
          v-model="formData.outputSchema"
          type="textarea"
          :rows="3"
          placeholder="JSON Schema 对象，仅用于说明返回结构，可不填"
          input-style="font-family: var(--el-font-family-mono, monospace)"
        />
      </ElFormItem>

      <!-- 试运行：按已保存的配置执行 -->
      <template v-if="formData.id">
        <ElDivider content-position="left">试运行</ElDivider>
        <ElFormItem label="入参">
          <ElInput
            v-model="testArguments"
            type="textarea"
            :rows="3"
            :placeholder="TEST_ARGUMENTS_PLACEHOLDER"
            input-style="font-family: var(--el-font-family-mono, monospace)"
          />
        </ElFormItem>
        <ElFormItem label="执行">
          <ElButton :loading="testing" @click="handleTest" v-hasPermi="['ai:tool:update']">
            <Icon icon="ep:video-play" class="mr-5px" /> 试运行
          </ElButton>
          <span class="ml-12px text-12px text-[var(--el-text-color-secondary)]">
            按已保存的配置执行，修改后请先保存
          </span>
          <template v-if="testResult">
            <ElAlert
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
        </ElFormItem>
      </template>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading || testing">
        保 存
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
