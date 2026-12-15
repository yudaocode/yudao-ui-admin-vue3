<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="720px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <el-form-item label="配置名称" prop="name">
        <el-input
          v-model="formData.name"
          placeholder="Agent 下拉直接显示，例如：Python 沙箱"
          maxlength="64"
        />
      </el-form-item>
      <el-form-item label="执行后端" prop="backendType">
        <template #label>
          <span>执行后端</span>
          <el-tooltip placement="top" :trigger="['hover', 'focus']">
            <template #content>
              <div class="max-w-320px leading-20px">
                <!-- TODO @AI：类似这种提示，是不是界面不要有噢？其它地方也看看呢。 -->
                <template v-if="isDocker">命令与文件读写都在容器内以非 root 用户执行。</template>
                <template v-else-if="isRemote">
                  远程 Runner 经 SSH 在远程 Linux 主机的临时目录执行命令，执行前后通过 SFTP
                  同步本地持久目录中的工作文件与技能；文件工具和面板访问本地持久目录。须由部署管理员开启
                  yudao.ai1.sandbox.runner-enabled，远端不可用时直接报错，不回退本机执行。
                </template>
                <template v-else>
                  本机 Runner 在服务所在主机上直接执行（Linux、macOS 用 bash，Windows 用
                  cmd.exe），不做容器隔离；须由部署管理员开启
                  yudao.ai1.sandbox.runner-enabled，只授权给受信用户。
                </template>
                创建后不能修改执行后端。
              </div>
            </template>
            <span tabindex="0" aria-label="执行后端说明" class="ml-1px cursor-help">
              <Icon icon="ep:question-filled" class="relative top-1px" />
            </span>
          </el-tooltip>
        </template>
        <el-radio-group v-model="formData.backendType" :disabled="formType === 'update'">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_SANDBOX_BACKEND_TYPE)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="isDocker" label="容器镜像" prop="backendConfig.image">
        <el-input
          v-model="formData.backendConfig!.image"
          placeholder="需提供 /bin/sh、sleep 与 realpath，建议带 digest 固定版本，例如：python:3.12-slim"
          maxlength="255"
        />
      </el-form-item>
      <template v-if="isRemote">
        <el-row>
          <el-col :span="16">
            <el-form-item label="远程主机" prop="backendConfig.host">
              <el-input
                v-model="formData.backendConfig!.host"
                placeholder="Linux 主机的域名或 IP，例如：10.0.0.8"
                maxlength="255"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="端口" prop="backendConfig.port" label-width="60px">
              <el-input-number
                v-model="formData.backendConfig!.port"
                :min="1"
                :max="65535"
                :precision="0"
                controls-position="right"
                class="!w-1/1"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="用户名" prop="backendConfig.username">
          <el-input
            v-model="formData.backendConfig!.username"
            placeholder="SSH 登录用户，建议使用专用的非 root 用户"
            maxlength="64"
          />
        </el-form-item>
        <el-form-item label="认证方式" prop="backendConfig.authType">
          <el-radio-group v-model="formData.backendConfig!.authType">
            <el-radio :value="AiSandboxSshAuthTypeEnum.PASSWORD">口令</el-radio>
            <el-radio :value="AiSandboxSshAuthTypeEnum.PRIVATE_KEY">私钥</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item
          v-if="isPasswordAuth"
          label="口令"
          prop="backendConfig.password"
          :required="!credentialReusable"
        >
          <el-input
            v-model="formData.backendConfig!.password"
            type="password"
            show-password
            autocomplete="new-password"
            :placeholder="credentialReusable ? '留空沿用已保存的口令' : '请输入 SSH 口令'"
            maxlength="256"
          />
        </el-form-item>
        <el-form-item
          v-else
          label="私钥"
          prop="backendConfig.privateKey"
          :required="!credentialReusable"
        >
          <el-input
            v-model="formData.backendConfig!.privateKey"
            type="textarea"
            :rows="4"
            autocomplete="off"
            :placeholder="
              credentialReusable
                ? '留空沿用已保存的私钥'
                : '粘贴无口令保护的私钥，以 -----BEGIN 开头的完整内容'
            "
            maxlength="16384"
          />
        </el-form-item>
        <el-form-item label="主机指纹" prop="backendConfig.hostKeyFingerprint">
          <template #label>
            <span>主机指纹</span>
            <el-tooltip placement="top" :trigger="['hover', 'focus']">
              <template #content>
                <div class="max-w-320px leading-20px">
                  连接时校验远程主机的公钥，不一致即拒绝连接。可在远程主机执行 ssh-keygen -lf
                  /etc/ssh/ssh_host_ed25519_key.pub 获取 SHA256: 开头的指纹。编辑时修改主机、端口、用户名、认证方式或指纹，须重新填写口令或私钥
                </div>
              </template>
              <span tabindex="0" aria-label="主机指纹说明" class="ml-1px cursor-help">
                <Icon icon="ep:question-filled" class="relative top-1px" />
              </span>
            </el-tooltip>
          </template>
          <el-input
            v-model="formData.backendConfig!.hostKeyFingerprint"
            placeholder="例如：SHA256:uNiVztksCsDhcc0u9e8BujQXVUpKZIDTMczCvj3tD2s"
            maxlength="64"
          />
        </el-form-item>
      </template>
      <el-form-item label="工作目录根" prop="workspaceRoot">
        <template #label>
          <span>工作目录根</span>
          <el-tooltip placement="top" :trigger="['hover', 'focus']">
            <template #content>
              <div class="max-w-320px leading-20px">
                须是服务配置 yudao.ai1.sandbox.workspace-base
                下直属的真实目录（不能是符号链接、不能嵌套）；在其下建「租户/实例编号」等会话目录<template
                  v-if="isDocker"
                  >，挂载到容器的 /workspace</template
                ><template v-else-if="isRemote"
                  >，作为本地持久目录，执行命令时经 SFTP 与远端临时目录同步</template
                >；修改只影响之后新建的实例
              </div>
            </template>
            <span tabindex="0" aria-label="工作目录根说明" class="ml-1px cursor-help">
              <Icon icon="ep:question-filled" class="relative top-1px" />
            </span>
          </el-tooltip>
        </template>
        <el-input
          v-model="formData.workspaceRoot"
          placeholder="部署配置的工作目录基准下直属的目录，例如：/data/ai1-sandbox/dev"
          maxlength="512"
        />
      </el-form-item>
      <template v-if="isDocker">
        <el-form-item label="闲置回收" prop="idleTimeoutSeconds">
          <template #label>
            <span>闲置回收</span>
            <el-tooltip placement="top" :trigger="['hover', 'focus']">
              <template #content>
                <div class="max-w-320px leading-20px">
                  执行结束后闲置超过该时间回收容器，会话与文件保留
                </div>
              </template>
              <span tabindex="0" aria-label="闲置回收说明" class="ml-1px cursor-help">
                <Icon icon="ep:question-filled" class="relative top-1px" />
              </span>
            </el-tooltip>
          </template>
          <el-input-number
            v-model="formData.idleTimeoutSeconds"
            :min="1"
            :step="60"
            controls-position="right"
            class="!w-200px"
          />
          <span class="ml-8px text-[var(--el-text-color-secondary)]">秒</span>
        </el-form-item>
        <el-form-item label="复用容器" prop="reuseEnabled">
          <template #label>
            <span>复用容器</span>
            <el-tooltip placement="top" :trigger="['hover', 'focus']">
              <template #content>
                <div class="max-w-320px leading-20px">
                  开启后，同一用户在同一 Agent 下的新会话复用已有容器，各用 /workspace/会话编号
                  子目录；同一容器内的会话之间不隔离，命令可以访问彼此的目录与进程。修改只影响之后首次使用沙箱的会话，已关联的会话沿用原容器
                </div>
              </template>
              <span tabindex="0" aria-label="复用容器说明" class="ml-1px cursor-help">
                <Icon icon="ep:question-filled" class="relative top-1px" />
              </span>
            </el-tooltip>
          </template>
          <el-switch v-model="formData.reuseEnabled" />
        </el-form-item>
        <el-row>
          <el-col :span="12">
            <el-form-item label="CPU 上限" prop="backendConfig.cpus">
              <el-input-number
                v-model="formData.backendConfig!.cpus"
                :min="0.1"
                :max="64"
                :step="0.5"
                :precision="1"
                placeholder="默认 1"
                controls-position="right"
                class="!w-1/1"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="内存上限（MB）" prop="backendConfig.memoryMb">
              <el-input-number
                v-model="formData.backendConfig!.memoryMb"
                :min="64"
                :max="262144"
                :step="256"
                placeholder="默认 1024"
                controls-position="right"
                class="!w-1/1"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="进程数上限" prop="backendConfig.pidsLimit">
              <el-input-number
                v-model="formData.backendConfig!.pidsLimit"
                :min="16"
                :max="65536"
                :step="16"
                placeholder="默认 256"
                controls-position="right"
                class="!w-1/1"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="允许外网" prop="backendConfig.networkEnabled">
              <el-switch v-model="formData.backendConfig!.networkEnabled" />
            </el-form-item>
          </el-col>
        </el-row>
      </template>
      <el-form-item label="提供的工具" required>
        <template #label>
          <span>提供的工具</span>
          <el-tooltip placement="top" :trigger="['hover', 'focus']">
            <template #content>
              <div class="max-w-320px leading-20px">
                按需关闭 Agent
                用不到的工具：命令执行（Bash、BashOutput、KillShell）、文件读取（Read）、文件写入（Write、Edit）。关闭文件读取后，技能不再同步到沙箱，改由
                read_skill 读取。修改后，进行中的回复下一次调用工具时即生效
              </div>
            </template>
            <span tabindex="0" aria-label="提供的工具说明" class="ml-1px cursor-help">
              <Icon icon="ep:question-filled" class="relative top-1px" />
            </span>
          </el-tooltip>
        </template>
        <el-checkbox v-model="formData.shellEnabled">命令执行</el-checkbox>
        <el-checkbox v-model="formData.readEnabled">文件读取</el-checkbox>
        <el-checkbox v-model="formData.writeEnabled">文件写入</el-checkbox>
      </el-form-item>
      <el-form-item v-if="formData.shellEnabled" label="允许的命令" prop="allowedShellCommands">
        <template #label>
          <span>允许的命令</span>
          <el-tooltip placement="top" :trigger="['hover', 'focus']">
            <template #content>
              <div class="max-w-320px leading-20px">
                只填命令名（例如：python3、ls），不带路径与参数；为空表示不限制。命令行里用
                ;、&amp;&amp;、| 等连接的每一段都要在列表里，cd、export
                等内建命令也需要填写，不允许命令替换。这只是对模型的约束，不是安全边界：加入
                bash、sh、env、xargs 这类可以再执行其它命令的程序，等于不限制
              </div>
            </template>
            <span tabindex="0" aria-label="允许的命令说明" class="ml-1px cursor-help">
              <Icon icon="ep:question-filled" class="relative top-1px" />
            </span>
          </el-tooltip>
        </template>
        <el-select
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
      </el-form-item>
      <el-form-item label="可用用户" prop="userIds">
        <template #label>
          <span>可用用户</span>
          <el-tooltip placement="top" :trigger="['hover', 'focus']">
            <template #content>
              <div class="max-w-320px leading-20px">
                同时限制 Agent 编辑人能否绑定、会话的实际用户能否使用；公开或转用的 Agent
                不授予沙箱权限
              </div>
            </template>
            <span tabindex="0" aria-label="可用用户说明" class="ml-1px cursor-help">
              <Icon icon="ep:question-filled" class="relative top-1px" />
            </span>
          </el-tooltip>
        </template>
        <el-select
          v-model="formData.userIds"
          multiple
          filterable
          clearable
          placeholder="请选择本租户的用户；为空表示不授权任何用户"
          class="!w-1/1"
        >
          <el-option
            v-for="user in userList"
            :key="user.id"
            :label="user.nickname"
            :value="user.id"
          />
        </el-select>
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
      <el-form-item v-if="testResult" label="测试结果">
        <el-alert
          :type="testResult.success ? 'success' : 'error'"
          :title="testResult.success ? '测试通过' : '测试未通过'"
          :description="`${testResult.message}（耗时 ${testResult.elapsedMs} ms）`"
          :closable="false"
          show-icon
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="handleTest" :loading="testLoading" :disabled="formLoading">
        测 试
      </el-button>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import {
  SandboxApi,
  SandboxBackendConfig,
  SandboxConfig,
  SandboxConfigTest
} from '@/api/ai1/sandbox'
import { AiSandboxBackendTypeEnum, AiSandboxSshAuthTypeEnum } from '@/views/ai1/utils/constants'
import * as UserApi from '@/api/system/user'

/** AI 沙箱配置表单：Docker、本机 Runner（宿主机执行）与远程 Runner（SSH），执行后端创建后不能修改 */
defineOptions({ name: 'AiSandboxForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const createFormData = (): SandboxConfig => ({
  id: undefined,
  name: '',
  backendType: AiSandboxBackendTypeEnum.DOCKER,
  workspaceRoot: undefined,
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
})
const formData = ref<SandboxConfig>(createFormData())
const isDocker = computed(() => formData.value.backendType === AiSandboxBackendTypeEnum.DOCKER)
const isRemote = computed(
  () => formData.value.backendType === AiSandboxBackendTypeEnum.RUNNER_REMOTE
)
const isPasswordAuth = computed(
  () => formData.value.backendConfig!.authType === AiSandboxSshAuthTypeEnum.PASSWORD
)
const savedConnection = ref<SandboxBackendConfig>() // 编辑远程 Runner 时已保存的连接，不含口令、私钥
/** 编辑时主机、端口、用户名、认证方式、指纹都未改，口令或私钥才能留空沿用 */
const credentialReusable = computed(() => {
  const saved = savedConnection.value
  const current = formData.value.backendConfig!
  return (
    !!saved &&
    (['host', 'port', 'username', 'authType', 'hostKeyFingerprint'] as const).every(
      (key) => String(current[key] ?? '').trim() === String(saved[key] ?? '').trim()
    )
  )
})
const formRules = reactive({
  name: [{ required: true, message: '配置名称不能为空', trigger: 'blur' }],
  backendType: [{ required: true, message: '执行后端不能为空', trigger: 'change' }],
  'backendConfig.image': [{ required: true, message: '容器镜像不能为空', trigger: 'blur' }],
  'backendConfig.host': [
    { required: true, whitespace: true, message: '远程主机不能为空', trigger: 'blur' },
    { pattern: /^\s*[A-Za-z0-9._:-]+\s*$/, message: '远程主机只能是主机名或 IP', trigger: 'blur' }
  ],
  'backendConfig.port': [{ required: true, message: 'SSH 端口不能为空', trigger: 'blur' }],
  'backendConfig.username': [
    { required: true, whitespace: true, message: 'SSH 用户名不能为空', trigger: 'blur' }
  ],
  'backendConfig.authType': [{ required: true, message: '认证方式不能为空', trigger: 'change' }],
  // 口令、私钥是否必填由表单项的 required 按 credentialReusable 切换
  'backendConfig.password': [{ required: true, message: 'SSH 口令不能为空', trigger: 'blur' }],
  'backendConfig.privateKey': [{ required: true, message: 'SSH 私钥不能为空', trigger: 'blur' }],
  'backendConfig.hostKeyFingerprint': [
    { required: true, whitespace: true, message: '主机指纹不能为空', trigger: 'blur' },
    {
      pattern: /^\s*SHA256:[A-Za-z0-9+/]{43}=?\s*$/,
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
const formRef = ref() // 表单 Ref
const userList = ref<UserApi.UserVO[]>([]) // 可选用户：本租户
const testLoading = ref(false) // 测试中
const testResult = ref<SandboxConfigTest>() // 测试结果

/** 切换执行后端、认证方式时，清掉不再使用的口令、私钥 */
watch(
  [() => formData.value.backendType, () => formData.value.backendConfig!.authType],
  () => {
    formData.value.backendConfig!.password = undefined
    formData.value.backendConfig!.privateKey = undefined
  }
)

/** 配置修改后，旧测试结果不再适用：清掉结果并取消进行中的测试 */
watch(
  formData,
  () => {
    testResult.value = undefined
    SandboxApi.cancelTestSandboxConfig()
  },
  { deep: true }
)

/** 打开弹窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  formLoading.value = true
  try {
    userList.value = await UserApi.getSimpleUserList()
    // 修改时，设置数据
    if (id) {
      const data = await SandboxApi.getSandboxConfig(id)
      formData.value = {
        ...data,
        backendConfig: {
          ...createFormData().backendConfig,
          ...data.backendConfig,
          password: undefined,
          privateKey: undefined
        },
        userIds: data.userIds ?? [],
        allowedShellCommands: data.allowedShellCommands ?? []
      }
      if (data.backendType === AiSandboxBackendTypeEnum.RUNNER_REMOTE) {
        savedConnection.value = { ...formData.value.backendConfig }
      }
    }
  } finally {
    formLoading.value = false
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 按执行后端组装请求：只带该后端的参数；口令、私钥只带当前认证方式的一项，留空不带 */
const buildRequestData = (): SandboxConfig => {
  const { backendConfig, ...data } = formData.value
  const config = backendConfig!
  if (isDocker.value) {
    const { image, cpus, memoryMb, pidsLimit, networkEnabled } = config
    return { ...data, backendConfig: { image, cpus, memoryMb, pidsLimit, networkEnabled } }
  }
  if (isRemote.value) {
    return {
      ...data,
      backendConfig: {
        host: config.host?.trim(),
        port: config.port,
        username: config.username?.trim(),
        authType: config.authType,
        password: isPasswordAuth.value ? config.password || undefined : undefined,
        privateKey: isPasswordAuth.value ? undefined : config.privateKey || undefined,
        hostKeyFingerprint: config.hostKeyFingerprint?.trim()
      }
    }
  }
  return data
}

/** 测试：按表单校验工作目录根可写；Docker 用临时容器验证镜像可启动、/workspace 可读写，本机 Runner 验证宿主 Shell 可执行，远程 Runner 验证 SSH 连接与 SFTP 读写；不保存 */
const handleTest = async () => {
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
  await formRef.value.validateField(fields)
  testLoading.value = true
  testResult.value = undefined
  try {
    testResult.value = await SandboxApi.testSandboxConfig(buildRequestData())
  } finally {
    testLoading.value = false
  }
}

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  await formRef.value.validate()
  // 提交请求
  formLoading.value = true
  try {
    const data = buildRequestData()
    // 关闭命令执行时不保留命令限制
    if (!data.shellEnabled) {
      data.allowedShellCommands = []
    }
    if (formType.value === 'create') {
      await SandboxApi.createSandboxConfig(data)
      message.success(t('common.createSuccess'))
    } else {
      await SandboxApi.updateSandboxConfig(data)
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
  savedConnection.value = undefined
  testResult.value = undefined
  formRef.value?.resetFields()
}
</script>
