<!-- 沙箱配置新增和编辑表单：Docker 与 Runner（宿主机执行），执行后端创建后不能修改 -->
<script setup lang="ts">
import type { AiSandboxConfigSaveReqVO, AiSandboxConfigTestRespVO } from '@/api/ai1/sandbox'
import type { FormInstance } from 'element-plus'

import { getIntDictOptions } from '@/utils/dict'
import { DICT_TYPE, CommonStatusEnum, AiSandboxBackendTypeEnum } from '@/utils/constants'
import { formatMsDuration } from '@/utils/date'
import {
  createSandboxConfig,
  getSandboxConfig,
  testSandboxConfig,
  updateSandboxConfig
} from '@/api/ai1/sandbox'
import type { UserSimpleRespVO } from '@/api/system/user'
import { getSimpleUserList } from '@/api/system/user'

defineOptions({ name: 'AiSandboxForm' })

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const title = computed(() => `${formType.value === 'update' ? '编辑' : '新增'}沙箱配置`)
const createFormData = (): AiSandboxConfigSaveReqVO => ({
  id: undefined,
  name: '',
  backendType: AiSandboxBackendTypeEnum.DOCKER,
  image: undefined,
  workspaceRoot: '',
  idleTimeoutSeconds: 1200,
  reuseEnabled: false,
  backendConfig: {
    cpus: undefined,
    memoryMb: undefined,
    pidsLimit: undefined,
    networkEnabled: false
  },
  userIds: [],
  status: CommonStatusEnum.DISABLE // 新增默认关闭：选择可用用户、测试通过后再开启
})
const formData = ref<AiSandboxConfigSaveReqVO>(createFormData())
const isDocker = computed(() => formData.value.backendType === AiSandboxBackendTypeEnum.DOCKER)
const formRules = reactive({
  name: [{ required: true, message: '配置名称不能为空', trigger: 'blur' }],
  backendType: [{ required: true, message: '执行后端不能为空', trigger: 'change' }],
  image: [{ required: true, message: '容器镜像不能为空', trigger: 'blur' }],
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

/** 打开弹窗 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  formLoading.value = true
  try {
    userList.value = await getSimpleUserList()
    // 修改时，设置数据
    if (id) {
      const data = await getSandboxConfig(id)
      formData.value = {
        ...data,
        workspaceRoot: data.workspaceRoot!,
        backendConfig: { ...createFormData().backendConfig, ...data.backendConfig },
        userIds: data.userIds ?? []
      }
    }
  } finally {
    formLoading.value = false
  }
}

/** 测试：按表单校验工作目录根可写；Docker 用临时容器验证镜像可启动、/workspace 可读写，Runner 验证宿主 Shell 可执行；不保存 */
async function handleTest() {
  if (!formRef.value) return
  await formRef.value.validateField(
    isDocker.value
      ? ['name', 'backendType', 'image', 'workspaceRoot', 'idleTimeoutSeconds']
      : ['name', 'backendType', 'workspaceRoot']
  )
  testLoading.value = true
  testResult.value = undefined
  try {
    testResult.value = await testSandboxConfig({ ...formData.value })
  } finally {
    testLoading.value = false
  }
}

const emit = defineEmits<{ success: [] }>()
/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) return
  await formRef.value.validate()
  // 提交请求
  formLoading.value = true
  try {
    const data = { ...formData.value }
    if (formType.value === 'create') {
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
  testResult.value = undefined
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="720px">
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
                <template v-if="isDocker">命令与文件读写都在容器内以非 root 用户执行。</template>
                <template v-else>
                  Runner 在服务所在主机上直接执行（Linux、macOS 用 bash，Windows 用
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
      <el-form-item v-if="isDocker" label="容器镜像" prop="image">
        <el-input
          v-model="formData.image"
          placeholder="需提供 /bin/sh、sleep 与 realpath，建议带 digest 固定版本，例如：python:3.12-slim"
          maxlength="255"
        />
      </el-form-item>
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
          :description="`${testResult.message}（耗时 ${formatMsDuration(testResult.elapsedMs)}）`"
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
