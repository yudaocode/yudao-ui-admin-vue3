<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="860px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="150px"
      v-loading="formLoading"
    >
      <el-form-item label="MCP 名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入MCP 名称" maxlength="100" />
      </el-form-item>
      <el-form-item label="传输方式" prop="transport">
        <el-radio-group v-model="formData.transport">
          <el-radio v-for="dict in transportOptions" :key="dict.value" :value="dict.value">
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
        <div class="w-full text-12px text-[var(--el-text-color-secondary)]">
          本地进程（stdio）默认关闭，仅开启后由拥有 ai1:mcp:stdio
          权限的平台管理员登记；服务端会再次校验
        </div>
      </el-form-item>

      <!-- 远程配置 -->
      <template v-if="formData.transport === AiMcpTransportEnum.HTTP">
        <el-form-item label="服务地址" prop="url">
          <el-input v-model="formData.url" placeholder="如 https://xxx/mcp" maxlength="200" />
        </el-form-item>
        <el-form-item label="请求头(JSON)" :error="headersError">
          <el-input
            v-model="configForm.headers"
            type="textarea"
            :rows="3"
            :placeholder="'如 ' + JSON.stringify({ Authorization: 'Bearer xxx' })"
            maxlength="500"
          />
        </el-form-item>
      </template>

      <!-- 本地进程配置 -->
      <template v-else>
        <el-form-item label="启动命令" prop="command">
          <el-input v-model="configForm.command" placeholder="如 npx" maxlength="100" />
        </el-form-item>
        <el-form-item label="参数">
          <el-input
            v-model="configForm.argsText"
            type="textarea"
            :rows="3"
            :placeholder="'每行一个参数，如 -y\n@modelcontextprotocol/server-everything'"
          />
        </el-form-item>
        <el-form-item label="环境变量(JSON)" :error="envError">
          <el-input
            v-model="configForm.env"
            type="textarea"
            :rows="3"
            :placeholder="'如 ' + JSON.stringify({ API_KEY: 'xxx' })"
            maxlength="500"
          />
        </el-form-item>
        <el-form-item label="工作目录">
          <template #label>
            <Tooltip message="选填，如 /opt/server" title="工作目录" />
          </template>
          <el-input v-model="configForm.cwd" placeholder="请输入工作目录" maxlength="200" />
        </el-form-item>
      </template>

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
      <el-form-item label="请求超时（毫秒）" prop="requestTimeoutMs">
        <template #label>
          <Tooltip message="1000 ~ 600000，为空默认 60000" title="请求超时（毫秒）" />
        </template>
        <el-input-number
          v-model="formData.requestTimeoutMs"
          :min="1000"
          :max="600000"
          :step="1000"
          placeholder="默认 60000"
          class="!w-full"
        />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="2"
          placeholder="请输入描述"
          maxlength="500"
        />
      </el-form-item>
      <!-- MCP 配置预览 -->
      <el-form-item label="MCP 配置(生成)">
        <template #label>
          <Tooltip
            message="填写上方配置项后自动生成 MCP 配置 JSON（只读）"
            title="MCP 配置(生成)"
          />
        </template>
        <el-input
          :model-value="previewConfig"
          :input-style="{ resize: 'none', backgroundColor: 'var(--el-fill-color-light)' }"
          type="textarea"
          :rows="6"
          readonly
          placeholder="MCP 配置预览"
        />
      </el-form-item>

      <!-- 连接测试与工具授权：按当前表单试连，不保存配置 -->
      <el-divider content-position="left">连接测试与工具授权</el-divider>
      <el-form-item label="连接测试">
        <el-button v-if="checkPermi(['ai1:mcp:update'])" :loading="testing" @click="handleTest">
          <Icon icon="ep:connection" class="mr-5px" /> 测试连接
        </el-button>
        <span class="ml-12px text-12px text-[var(--el-text-color-secondary)]">
          按当前表单（含未保存的修改）试连，不保存配置
        </span>
        <template v-if="testResult">
          <el-alert
            :type="testResult.connectable ? 'success' : 'error'"
            :title="testResult.connectable ? '连接成功' : '连接失败'"
            :closable="false"
            show-icon
            class="mt-12px"
          />
          <el-descriptions :column="2" :label-width="100" border class="mt-12px w-full">
            <el-descriptions-item label="服务名称">
              {{ testResult.serverName || '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="服务版本">
              {{ testResult.serverVersion || '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="耗时">{{ testResult.elapsedMs }} ms</el-descriptions-item>
            <el-descriptions-item label="发现工具">
              {{ testResult.toolCount }} 个
            </el-descriptions-item>
            <el-descriptions-item label="测试过程" :span="2">
              <span class="whitespace-pre-wrap break-all">{{ testResult.message || '-' }}</span>
            </el-descriptions-item>
          </el-descriptions>
        </template>
      </el-form-item>
      <el-form-item label="允许的工具" :required="formType === 'create'">
        <el-alert
          v-if="toolsExpired"
          type="warning"
          :title="
            formType === 'create'
              ? '连接配置已修改，请重新测试连接，并至少勾选一个工具'
              : '连接配置已修改，请重新测试连接；直接保存将清空允许的工具'
          "
          :closable="false"
          show-icon
          class="mb-12px"
        />
        <div class="w-full text-12px text-[var(--el-text-color-secondary)]">
          勾选允许 Agent 使用的工具，已选 {{ toolsExpired ? 0 : selectedTools.length }} /
          {{ tools.length }}{{ formType === 'create' ? '；新增时至少勾选一个' : '' }}
        </div>
        <el-table
          ref="toolTableRef"
          :data="tools"
          :stripe="true"
          border
          max-height="340"
          :show-overflow-tooltip="true"
          row-key="name"
          class="mt-8px"
          @selection-change="handleToolSelectionChange"
        >
          <template #empty>
            <el-empty :description="toolsEmptyText" :image-size="60" />
          </template>
          <el-table-column
            type="selection"
            width="50"
            align="center"
            :selectable="() => !toolsExpired"
          />
          <el-table-column label="序号" type="index" width="60" align="center" />
          <el-table-column label="工具名称" prop="name" min-width="160" align="center" />
          <el-table-column label="介绍" prop="description" min-width="220" align="center" />
          <el-table-column label="调用前确认" width="110" align="center">
            <template #header>
              <Tooltip
                title="调用前确认"
                message="勾选后，Agent 调用该工具前需要用户在对话中确认；只对已允许的工具生效"
              />
            </template>
            <template #default="scope">
              <el-checkbox
                :model-value="confirmTools.includes(scope.row.name)"
                :disabled="toolsExpired || !selectedTools.includes(scope.row.name)"
                @change="(value) => handleToolConfirmChange(scope.row.name, !!value)"
              />
            </template>
          </el-table-column>
        </el-table>
      </el-form-item>
    </el-form>
    <template #footer>
      <span v-if="saveDisabled" class="mr-12px text-12px text-[var(--el-color-danger)]">
        请先测试连接，并至少勾选一个工具
      </span>
      <el-button
        @click="submitForm"
        type="primary"
        :disabled="formLoading || testing || saveDisabled"
      >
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
import { isEmpty } from '@/utils/is'
import { McpApi, Mcp, McpConnect, McpTool } from '@/api/ai1/mcp'
import { checkPermi } from '@/utils/permission'
import { AiMcpTransportEnum, AiMcpTransportOptions } from '@/views/ai1/utils/constants'

/** AI MCP 表单：位于“MCP 配置 → 个人”，保存为私有；公开、下架由管理员在控制台操作 */
defineOptions({ name: 'AiMcpForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const formData = ref<Partial<Mcp>>({
  id: undefined,
  name: undefined,
  transport: AiMcpTransportEnum.HTTP,
  url: undefined,
  status: CommonStatusEnum.ENABLE,
  description: undefined,
  requestTimeoutMs: undefined
})
// 配置项
const configForm = ref({
  headers: '', // 远程：请求头
  command: '', // 本地：启动命令
  argsText: '', // 本地：参数，每行一个
  env: '', // 本地：环境变量
  cwd: '' // 本地：工作目录
})
const formRules = reactive({
  name: [{ required: true, message: 'MCP 名称不能为空', trigger: 'blur' }],
  transport: [{ required: true, message: '传输方式不能为空', trigger: 'change' }],
  url: [{ required: true, message: '服务地址不能为空', trigger: 'blur' }],
  command: [
    {
      required: true,
      validator: (_rule: any, _value: any, callback: any) => {
        if (!configForm.value.command.trim()) {
          callback(new Error('本地类型必须填写启动命令（如 npx）'))
          return
        }
        callback()
      },
      trigger: 'blur'
    }
  ],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
  requestTimeoutMs: [
    {
      type: 'number',
      min: 1000,
      max: 600000,
      message: '请求超时需在 1000 ~ 600000 毫秒之间',
      trigger: 'change'
    }
  ]
})
/** 传输方式：没有 ai1:mcp:stdio 权限时不提供本地进程（服务端同样校验） */
const transportOptions = computed(() =>
  AiMcpTransportOptions.filter(
    (item) => item.value !== AiMcpTransportEnum.STDIO || checkPermi(['ai1:mcp:stdio'])
  )
)
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const formRef = ref() // 表单 Ref

const testing = ref(false) // 测试连接中
const testResult = ref<McpConnect>() // 本次打开后最近一次测试结果
const tools = ref<McpTool[]>([]) // 可勾选的工具：编辑时回显已保存的快照，测试成功后替换为本轮结果
const toolsConfig = ref<string>() // 工具列表对应的连接配置（MCP 配置预览）；新增未测试时为空
const selectedTools = ref<string[]>([]) // 勾选的工具
const confirmTools = ref<string[]>([]) // 调用前需要用户确认的工具
const toolTableRef = ref() // 工具表格 Ref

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
      const data = await McpApi.getMcpMy(id)
      formData.value = pick(data, Object.keys(formData.value))
      parseConfigForm(data)
      // 回显已保存的工具快照与允许的工具，对应当前（已保存的）连接配置
      tools.value = data.toolSchemas ?? []
      toolsConfig.value = previewConfig.value
      selectedTools.value = data.allowedTools ?? []
      confirmTools.value = data.confirmTools ?? []
      await syncToolSelection()
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 工具列表是否过期：测试成功（或打开回显）后，又修改了连接配置 */
const toolsExpired = computed(
  () => toolsConfig.value !== undefined && toolsConfig.value !== previewConfig.value
)

/** 新增时：最近一次测试（针对当前连接配置）成功，且至少勾选一个工具，才能保存 */
const saveDisabled = computed(
  () =>
    formType.value === 'create' &&
    (!testResult.value?.connectable ||
      toolsConfig.value === undefined ||
      toolsExpired.value ||
      selectedTools.value.length === 0)
)

/** 工具列表为空时的提示 */
const toolsEmptyText = computed(() => {
  if (testResult.value?.connectable && toolsConfig.value === previewConfig.value) {
    return '未发现可用工具'
  }
  return formType.value === 'create'
    ? '请先测试连接，成功后至少勾选一个工具'
    : '暂无已发现的工具，请先测试连接'
})

/** 勾选工具 */
const handleToolSelectionChange = (rows: McpTool[]) => {
  selectedTools.value = rows.map((tool) => tool.name)
}

/** 勾选调用前确认 */
const handleToolConfirmChange = (name: string, checked: boolean) => {
  confirmTools.value = checked
    ? [...confirmTools.value, name]
    : confirmTools.value.filter((item) => item !== name)
}

/** 按 selectedTools 回显表格的勾选 */
const syncToolSelection = async () => {
  const selected = [...selectedTools.value] // 先复制：clearSelection 会触发 selection-change
  await nextTick()
  toolTableRef.value?.clearSelection()
  tools.value.forEach((tool) => {
    if (selected.includes(tool.name)) {
      toolTableRef.value?.toggleRowSelection(tool, true)
    }
  })
  selectedTools.value = selected.filter((name) => tools.value.some((tool) => tool.name === name))
}

/** 测试连接：按当前表单（含未保存的修改）的连接配置试连，不保存配置 */
const handleTest = async () => {
  const data = await buildSubmitData(true)
  if (!data) {
    return
  }
  const config = previewConfig.value // 测试期间修改了连接配置，结果按测试时的配置判定过期
  // 先清空上次结果：本次失败或请求异常时，不沿用旧的成功结果启用新增保存
  testResult.value = undefined
  testing.value = true
  try {
    // TODO @AI：是不是直接 data 反正参数 整体是一致的。
    testResult.value = await McpApi.testMcp(
      pick(data, ['transport', 'url', 'headers', 'config', 'requestTimeoutMs'])
    )
    if (!testResult.value.connectable) {
      return
    }
    // 连通成功：本轮工具替换列表；连接配置未变时保留仍存在的勾选，变化时需重新勾选
    if (toolsConfig.value !== config) {
      selectedTools.value = []
    }
    tools.value = testResult.value.tools ?? []
    toolsConfig.value = config
    await syncToolSelection()
  } finally {
    testing.value = false
  }
}

/** 解析配置项 */
const parseConfigForm = (data: Mcp) => {
  const config = jsonParseObject(data.config) ?? {}
  formData.value.url = config.url || data.url
  const headers = isEmpty(config.headers) ? data.headers : config.headers
  configForm.value = {
    headers: isEmpty(headers) ? '' : JSON.stringify(headers, null, 2),
    command: config.command ?? '',
    argsText: Array.isArray(config.args) ? config.args.join('\n') : '',
    env: isEmpty(config.env) ? '' : JSON.stringify(config.env, null, 2),
    cwd: config.cwd ?? ''
  }
}

/** 请求头的校验提示 */
const headersError = computed(() => {
  const text = configForm.value.headers
  return text.trim() && !jsonParseObject(text) ? '请求头需为合法 JSON 对象' : ''
})

/** 环境变量的校验提示 */
const envError = computed(() => {
  const text = configForm.value.env
  return text.trim() && !jsonParseObject(text) ? '环境变量需为合法 JSON 对象' : ''
})

/** 组装 MCP 配置 */
const buildConfig = (): Record<string, any> | undefined => {
  const config: Record<string, any> = { transport: formData.value.transport }
  if (formData.value.transport === AiMcpTransportEnum.STDIO) {
    const command = configForm.value.command.trim()
    if (!command) {
      return undefined
    }
    config.command = command
    const args = configForm.value.argsText
      .split('\n')
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
    if (args.length > 0) {
      config.args = args
    }
    const env = jsonParseObject(configForm.value.env)
    if (!isEmpty(env)) {
      config.env = env
    }
    const cwd = configForm.value.cwd.trim()
    if (cwd) {
      config.cwd = cwd
    }
  } else {
    const url = formData.value.url?.trim()
    if (!url) {
      return undefined
    }
    config.url = url
    const headers = jsonParseObject(configForm.value.headers)
    if (!isEmpty(headers)) {
      config.headers = headers
    }
  }
  return config
}

/** MCP 配置预览 */
const previewConfig = computed(() => {
  const config = buildConfig()
  return config ? JSON.stringify(config, null, 2) : ''
})

/** 校验并组装请求：保存、测试连接共用；connectOnly 为 true 时（测试连接）只校验连接字段；校验不通过时返回 undefined */
const buildSubmitData = async (connectOnly = false): Promise<Mcp | undefined> => {
  // 1.1 校验表单：测试连接不要求名称、状态等保存字段
  if (connectOnly) {
    await formRef.value.validateField(['transport', 'url', 'command', 'requestTimeoutMs'])
  } else {
    await formRef.value.validate()
  }
  // 1.2 校验 JSON 字段
  const isStdio = formData.value.transport === AiMcpTransportEnum.STDIO
  if (!isStdio && headersError.value) {
    message.warning(headersError.value)
    return undefined
  }
  if (isStdio && envError.value) {
    message.warning(envError.value)
    return undefined
  }

  // 2. 组装请求
  const config = buildConfig()
  const headers = isStdio ? undefined : jsonParseObject(configForm.value.headers)
  // 只提交表单字段：回显的 toolSchemas 等不随表单保存，工具快照由后端按连接配置实时获取
  return {
    ...formData.value,
    url: isStdio ? undefined : config?.url,
    headers: headers ?? {}, // 传空对象，确保能清空请求头
    config: JSON.stringify(config)
  } as Mcp
}

/** 提交表单 */
const submitForm = async () => {
  // 1. 校验并组装请求
  const data = await buildSubmitData()
  if (!data) {
    return
  }
  if (saveDisabled.value) {
    message.warning('请先测试连接，并至少勾选一个允许 Agent 使用的工具')
    return
  }
  // 2.1 允许的工具：连接配置修改后未重新测试（工具已过期）时提交空列表，由后端清空；否则提交勾选
  data.allowedTools = toolsExpired.value ? [] : selectedTools.value
  // 2.2 调用前确认的工具：只保留仍被允许的工具
  data.confirmTools = confirmTools.value.filter((name) => data.allowedTools!.includes(name))

  // 3. 提交请求
  formLoading.value = true
  try {
    if (formType.value === 'create') {
      await McpApi.createMcpMy(data)
      message.success(t('common.createSuccess'))
    } else {
      await McpApi.updateMcpMy(data)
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
    transport: AiMcpTransportEnum.HTTP,
    url: undefined,
    status: CommonStatusEnum.ENABLE,
    description: undefined,
    requestTimeoutMs: undefined
  }
  configForm.value = {
    headers: '',
    command: '',
    argsText: '',
    env: '',
    cwd: ''
  }
  testResult.value = undefined
  tools.value = []
  toolsConfig.value = undefined
  selectedTools.value = []
  confirmTools.value = []
  formRef.value?.resetFields()
}
</script>
