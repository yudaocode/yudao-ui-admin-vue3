<!-- 沙箱配置新增和编辑表单：Docker、本机 Runner（宿主机执行）与远程 Runner（SSH），执行后端创建后不能修改 -->
<script setup lang="ts">
import type { AiSandboxConfigSaveReqVO, AiSandboxConfigTestRespVO } from '@/api/ai/sandbox'
import type { FormInstance } from 'element-plus'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getIntDictOptions } from '@/utils/dict'
import {
  DICT_TYPE,
  CommonStatusEnum,
  AiSandboxBackendTypeEnum,
  AiSandboxSshAuthTypeEnum
} from '@/utils/constants'
import { formatMsDuration } from '@/utils/date'
import {
  cancelTestSandboxConfig,
  createSandboxConfig,
  getSandboxConfig,
  testSandboxConfig,
  updateSandboxConfig
} from '@/api/ai/sandbox'
import { getSimpleUserList } from '@/api/system/user'

defineOptions({ name: 'AiSandboxForm' })

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}沙箱配置`)
const formLoading = ref(false)
/** 默认表单数据 */
function createFormData(): AiSandboxConfigSaveReqVO {
  return {
    id: undefined,
    name: '',
    backendType: AiSandboxBackendTypeEnum.DOCKER,
    workspaceRoot: '',
    idleTimeoutSeconds: 1200,
    reuseEnabled: false,
    backendConfig: {
      image: undefined,
      cpus: undefined,
      memoryMb: undefined,
      pidsLimit: undefined,
      networkEnabled: false,
      host: undefined,
      port: 22,
      username: undefined,
      authType: AiSandboxSshAuthTypeEnum.PASSWORD,
      password: undefined,
      privateKey: undefined,
      hostKeyFingerprint: undefined
    },
    userIds: [],
    status: CommonStatusEnum.DISABLE, // 新增默认关闭：选择可用用户、测试通过后再开启
    shellEnabled: true,
    readEnabled: true,
    writeEnabled: true,
    allowedShellCommands: []
  }
}
const formData = ref<AiSandboxConfigSaveReqVO>(createFormData())
const isDocker = computed(() => formData.value.backendType === AiSandboxBackendTypeEnum.DOCKER)
const isRemote = computed(
  () => formData.value.backendType === AiSandboxBackendTypeEnum.RUNNER_REMOTE
)
const isPasswordAuth = computed(
  () => formData.value.backendConfig!.authType === AiSandboxSshAuthTypeEnum.PASSWORD
)
const formRules = reactive({
  name: [{ required: true, whitespace: true, message: '配置名称不能为空', trigger: 'blur' }],
  backendType: [{ required: true, message: '执行后端不能为空', trigger: 'change' }],
  'backendConfig.image': [{ required: true, message: '容器镜像不能为空', trigger: 'blur' }],
  'backendConfig.host': [
    { required: true, whitespace: true, message: '远程主机不能为空', trigger: 'blur' },
    { pattern: /^[A-Za-z0-9._:-]+$/, message: '远程主机只能是主机名或 IP', trigger: 'blur' }
  ],
  'backendConfig.port': [{ required: true, message: 'SSH 端口不能为空', trigger: 'blur' }],
  'backendConfig.username': [
    { required: true, whitespace: true, message: 'SSH 用户名不能为空', trigger: 'blur' }
  ],
  'backendConfig.authType': [{ required: true, message: '认证方式不能为空', trigger: 'change' }],
  'backendConfig.password': [{ required: true, message: 'SSH 口令不能为空', trigger: 'blur' }],
  'backendConfig.privateKey': [{ required: true, message: 'SSH 私钥不能为空', trigger: 'blur' }],
  'backendConfig.hostKeyFingerprint': [
    { required: true, whitespace: true, message: '主机指纹不能为空', trigger: 'blur' },
    {
      pattern: /^SHA256:[A-Za-z0-9+/]{43}=?$/,
      message: '主机指纹应为 SHA256: 开头的 OpenSSH 指纹',
      trigger: 'blur'
    }
  ],
  workspaceRoot: [
    { required: true, message: '工作目录根不能为空', trigger: 'blur' },
    {
      validator: (_rule: any, value: string, callback: any) => {
        // 绝对路径：Linux、macOS 以 / 开头；Runner 部署在 Windows 时为盘符或 UNC 路径
        if (value && !/^(\/|[A-Za-z]:[\\/]|\\\\)/.test(value.trim())) {
          callback(new Error('工作目录根必须是绝对路径'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  idleTimeoutSeconds: [{ required: true, message: '闲置回收时间不能为空', trigger: 'blur' }],
  allowedShellCommands: [
    {
      validator: (_rule: any, value: string[], callback: any) => {
        const invalid = value?.find((command) => !/^[A-Za-z0-9._+-]{1,64}$/.test(command))
        if (invalid !== undefined) {
          callback(
            new Error(`「${invalid}」不是命令名：只能由字母、数字、点、下划线、加号、减号组成`)
          )
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ],
  userIds: [
    {
      validator: (_rule: any, value: number[], callback: any) => {
        if (formData.value.status === CommonStatusEnum.ENABLE && !value?.length) {
          callback(new Error('开启前请至少选择一个可用用户'))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const userList = ref<UserSimpleRespVO[]>([]) // 可选用户：本租户
const testLoading = ref(false)
const testResult = ref<AiSandboxConfigTestRespVO>()
let loadedCredential: { password?: string; privateKey?: string } | undefined // 编辑时回显的口令、私钥

/** 用户修改主机、端口、用户名、认证方式或主机指纹时，清掉仍是回显值的口令、私钥，避免旧凭据提交到新目标 */
function clearLoadedCredential() {
  if (!loadedCredential) {
    return
  }
  const config = formData.value.backendConfig!
  if (config.password === loadedCredential.password) {
    config.password = undefined
  }
  if (config.privateKey === loadedCredential.privateKey) {
    config.privateKey = undefined
  }
  loadedCredential = undefined
}

/** 配置修改后，旧测试结果不再适用：清掉结果并取消进行中的测试 */
watch(
  formData,
  () => {
    testResult.value = undefined
    cancelTestSandboxConfig()
  },
  { deep: true }
)

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  formLoading.value = true
  try {
    userList.value = await getSimpleUserList()
    // 修改时，设置数据
    if (id) {
      formData.value.id = id
      const data = await getSandboxConfig(id)
      formData.value = {
        ...data,
        workspaceRoot: data.workspaceRoot!,
        // 后端参数只覆盖有值的项：未保存的项（如端口、认证方式、允许外网）保留表单默认值
        backendConfig: {
          ...createFormData().backendConfig,
          ...Object.fromEntries(
            Object.entries(data.backendConfig ?? {}).filter(([, value]) => value != null)
          )
        },
        userIds: data.userIds ?? [],
        allowedShellCommands: data.allowedShellCommands ?? []
      }
      loadedCredential = {
        password: data.backendConfig?.password,
        privateKey: data.backendConfig?.privateKey
      }
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 按执行后端组装请求：只带该后端的参数；口令、私钥只带当前认证方式的一项，留空不带 */
function buildRequestData(): AiSandboxConfigSaveReqVO {
  const { backendConfig, ...data } = formData.value
  const config = backendConfig!
  if (isDocker.value) {
    const { image, cpus, memoryMb, pidsLimit, networkEnabled } = config
    return {
      ...data,
      backendConfig: { image, cpus, memoryMb, pidsLimit, networkEnabled }
    }
  }
  if (isRemote.value) {
    return {
      ...data,
      backendConfig: {
        host: config.host,
        port: config.port,
        username: config.username,
        authType: config.authType,
        password: isPasswordAuth.value ? config.password || undefined : undefined,
        privateKey: isPasswordAuth.value ? undefined : config.privateKey || undefined,
        hostKeyFingerprint: config.hostKeyFingerprint
      }
    }
  }
  return data
}

/** 测试：按表单校验工作目录根可写；Docker 用临时容器验证镜像可启动、/workspace 可读写，本机 Runner 验证宿主 Shell 可执行，远程 Runner 验证 SSH 连接与 SFTP 读写；不保存 */
async function handleTest() {
  const fields = ['name', 'backendType', 'workspaceRoot']
  if (isDocker.value) {
    fields.push('backendConfig.image', 'idleTimeoutSeconds')
  } else if (isRemote.value) {
    fields.push(
      'backendConfig.host',
      'backendConfig.port',
      'backendConfig.username',
      'backendConfig.authType',
      isPasswordAuth.value ? 'backendConfig.password' : 'backendConfig.privateKey',
      'backendConfig.hostKeyFingerprint'
    )
  }
  const valid = await formRef.value?.validateField(fields, () => undefined)
  if (!valid) {
    return
  }
  testLoading.value = true
  testResult.value = undefined
  try {
    testResult.value = await testSandboxConfig(buildRequestData())
  } finally {
    testLoading.value = false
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
    const data = buildRequestData()
    // 关闭命令执行时不保留命令限制
    if (!data.shellEnabled) {
      data.allowedShellCommands = []
    }
    if (!formData.value.id) {
      await createSandboxConfig(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateSandboxConfig(data)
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
  loadedCredential = undefined
  testResult.value = undefined
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="720px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <ElFormItem label="配置名称" prop="name">
        <ElInput
          v-model="formData.name"
          placeholder="请输入配置名称，例如：Python 沙箱"
          maxlength="64"
        />
      </ElFormItem>
      <ElFormItem label="执行后端" prop="backendType">
        <template #label>
          <span>执行后端</span>
          <ElTooltip placement="top" :trigger="['hover', 'focus']">
            <template #content>
              <div class="max-w-320px leading-20px">
                创建后不能修改。本机、远程 Runner
                直接在主机上执行命令，不做容器隔离，只授权给受信用户
              </div>
            </template>
            <span tabindex="0" aria-label="执行后端说明" class="ml-1px cursor-help">
              <Icon icon="ep:question-filled" class="relative top-1px" />
            </span>
          </ElTooltip>
        </template>
        <ElRadioGroup v-model="formData.backendType" :disabled="!!formData.id">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_SANDBOX_BACKEND_TYPE)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem v-if="isDocker" label="容器镜像" prop="backendConfig.image">
        <ElInput
          v-model="formData.backendConfig!.image"
          placeholder="请输入容器镜像，例如：python:3.12-slim"
          maxlength="255"
        />
      </ElFormItem>
      <template v-if="isRemote">
        <ElRow>
          <ElCol :span="16">
            <ElFormItem label="远程主机" prop="backendConfig.host">
              <ElInput
                v-model="formData.backendConfig!.host"
                placeholder="Linux 或 Windows 主机的域名或 IP，例如：10.0.0.8"
                maxlength="255"
                @input="clearLoadedCredential"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="端口" prop="backendConfig.port" label-width="60px">
              <ElInputNumber
                v-model="formData.backendConfig!.port"
                :min="1"
                :max="65535"
                :precision="0"
                controls-position="right"
                class="!w-1/1"
                @change="clearLoadedCredential"
              />
            </ElFormItem>
          </ElCol>
        </ElRow>
        <ElFormItem label="用户名" prop="backendConfig.username">
          <ElInput
            v-model="formData.backendConfig!.username"
            placeholder="SSH 登录用户，建议使用专用的非 root、非管理员用户"
            maxlength="64"
            @input="clearLoadedCredential"
          />
        </ElFormItem>
        <ElFormItem label="认证方式" prop="backendConfig.authType">
          <ElRadioGroup v-model="formData.backendConfig!.authType" @change="clearLoadedCredential">
            <ElRadio :value="AiSandboxSshAuthTypeEnum.PASSWORD">口令</ElRadio>
            <ElRadio :value="AiSandboxSshAuthTypeEnum.PRIVATE_KEY">私钥</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="isPasswordAuth" label="口令" prop="backendConfig.password">
          <ElInput
            v-model="formData.backendConfig!.password"
            type="password"
            show-password
            autocomplete="new-password"
            placeholder="请输入 SSH 口令"
            maxlength="256"
          />
        </ElFormItem>
        <ElFormItem v-else label="私钥" prop="backendConfig.privateKey">
          <ElInput
            v-model="formData.backendConfig!.privateKey"
            type="textarea"
            :rows="4"
            autocomplete="off"
            placeholder="粘贴无口令保护的私钥，以 -----BEGIN 开头的完整内容"
            maxlength="16384"
          />
        </ElFormItem>
        <ElFormItem label="主机指纹" prop="backendConfig.hostKeyFingerprint">
          <template #label>
            <span>主机指纹</span>
            <ElTooltip placement="top" :trigger="['hover', 'focus']">
              <template #content>
                <div class="max-w-320px leading-20px">
                  连接时校验远程主机的公钥，不一致即拒绝连接。可在远程主机执行 ssh-keygen -lf
                  /etc/ssh/ssh_host_ed25519_key.pub（Windows 为
                  C:\ProgramData\ssh\ssh_host_ed25519_key.pub）获取 SHA256: 开头的指纹。
                  系统自动识别：Linux 用 bash，Windows 需 OpenSSH 服务端与 PowerShell 5.1
                </div>
              </template>
              <span tabindex="0" aria-label="主机指纹说明" class="ml-1px cursor-help">
                <Icon icon="ep:question-filled" class="relative top-1px" />
              </span>
            </ElTooltip>
          </template>
          <ElInput
            v-model="formData.backendConfig!.hostKeyFingerprint"
            placeholder="例如：SHA256:uNiVztksCsDhcc0u9e8BujQXVUpKZIDTMczCvj3tD2s"
            maxlength="64"
            @input="clearLoadedCredential"
          />
        </ElFormItem>
      </template>
      <ElFormItem label="工作目录根" prop="workspaceRoot">
        <ElInput
          v-model="formData.workspaceRoot"
          placeholder="部署配置的工作目录基准下直属的目录，例如：/data/ai-sandbox/dev"
          maxlength="512"
        />
      </ElFormItem>
      <template v-if="isDocker">
        <ElFormItem label="闲置回收" prop="idleTimeoutSeconds">
          <ElInputNumber
            v-model="formData.idleTimeoutSeconds"
            :min="1"
            :step="60"
            controls-position="right"
            class="!w-200px"
          />
          <span class="ml-8px text-[var(--el-text-color-secondary)]">秒</span>
        </ElFormItem>
        <ElFormItem label="复用容器" prop="reuseEnabled">
          <template #label>
            <span>复用容器</span>
            <ElTooltip placement="top" :trigger="['hover', 'focus']">
              <template #content>
                <div class="max-w-320px leading-20px">
                  同一用户在同一 Agent
                  下的会话共用容器，会话之间不隔离，命令可以访问彼此的目录与进程
                </div>
              </template>
              <span tabindex="0" aria-label="复用容器说明" class="ml-1px cursor-help">
                <Icon icon="ep:question-filled" class="relative top-1px" />
              </span>
            </ElTooltip>
          </template>
          <ElSwitch v-model="formData.reuseEnabled" />
        </ElFormItem>
        <ElRow>
          <ElCol :span="12">
            <ElFormItem label="CPU 上限" prop="backendConfig.cpus">
              <ElInputNumber
                v-model="formData.backendConfig!.cpus"
                :min="0.1"
                :max="64"
                :step="0.5"
                :precision="1"
                placeholder="默认 1"
                controls-position="right"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="内存上限（MB）" prop="backendConfig.memoryMb">
              <ElInputNumber
                v-model="formData.backendConfig!.memoryMb"
                :min="64"
                :max="262144"
                :step="256"
                placeholder="默认 1024"
                controls-position="right"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="进程数上限" prop="backendConfig.pidsLimit">
              <ElInputNumber
                v-model="formData.backendConfig!.pidsLimit"
                :min="16"
                :max="65536"
                :step="16"
                placeholder="默认 256"
                controls-position="right"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="允许外网" prop="backendConfig.networkEnabled">
              <ElSwitch v-model="formData.backendConfig!.networkEnabled" />
            </ElFormItem>
          </ElCol>
        </ElRow>
      </template>
      <ElFormItem label="提供的工具" required>
        <ElCheckbox v-model="formData.shellEnabled">命令执行</ElCheckbox>
        <ElCheckbox v-model="formData.readEnabled">文件读取</ElCheckbox>
        <ElCheckbox v-model="formData.writeEnabled">文件写入</ElCheckbox>
      </ElFormItem>
      <ElFormItem v-if="formData.shellEnabled" label="允许的命令" prop="allowedShellCommands">
        <template #label>
          <span>允许的命令</span>
          <ElTooltip placement="top" :trigger="['hover', 'focus']">
            <template #content>
              <div class="max-w-320px leading-20px">
                这只是对模型的约束，不是安全边界：加入 bash、sh、env、xargs
                这类可以再执行其它命令的程序，等于不限制
              </div>
            </template>
            <span tabindex="0" aria-label="允许的命令说明" class="ml-1px cursor-help">
              <Icon icon="ep:question-filled" class="relative top-1px" />
            </span>
          </ElTooltip>
        </template>
        <ElSelect
          v-model="formData.allowedShellCommands"
          multiple
          filterable
          allow-create
          default-first-option
          clearable
          :reserve-keyword="false"
          :multiple-limit="50"
          placeholder="输入命令名后回车；为空表示不限制"
          no-data-text="输入命令名后回车"
          class="!w-1/1"
        />
      </ElFormItem>
      <ElFormItem label="可用用户" prop="userIds">
        <ElSelect
          v-model="formData.userIds"
          multiple
          filterable
          clearable
          placeholder="请选择本租户的用户；为空表示不授权任何用户"
          class="!w-1/1"
        >
          <ElOption
            v-for="user in userList"
            :key="user.id"
            :label="user.nickname"
            :value="user.id"
          />
        </ElSelect>
      </ElFormItem>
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
      <ElFormItem v-if="testResult" label="测试结果">
        <ElAlert
          :type="testResult.success ? 'success' : 'error'"
          :title="testResult.success ? '测试通过' : '测试未通过'"
          :description="`${testResult.message}（耗时 ${formatMsDuration(testResult.elapsedMs)}）`"
          :closable="false"
          show-icon
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="handleTest" :loading="testLoading" :disabled="formLoading">
        测 试
      </ElButton>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
