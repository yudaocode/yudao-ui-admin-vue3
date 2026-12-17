<!-- AI 沙箱配置：管理员登记执行后端（Docker、本机 Runner、远程 Runner），Agent 选择后在会话内执行命令、读写文件；配置的增删改查，查看容器时切到沙箱实例页签 -->
<script setup lang="ts">
import type { AiSandboxConfigRespVO } from '@/api/ai1/sandbox'
import type { FormInstance } from 'element-plus'

import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import {
  deleteSandboxConfig,
  getSandboxConfigPage,
  updateSandboxConfigStatus
} from '@/api/ai1/sandbox'
import { getSimpleUserList } from '@/api/system/user'

import SandboxForm from './modules/form.vue'

defineOptions({ name: 'AiSandboxConfigList' })

const emit = defineEmits<{
  openInstance: [config: AiSandboxConfigRespVO] // 查看容器：切到沙箱实例页签，按该配置筛选
}>()

const message = useMessage()
const { t } = useI18n()
const router = useRouter()

const loading = ref(true)
const list = ref<AiSandboxConfigRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined as string | undefined,
  backendType: undefined as number | undefined,
  status: undefined as number | undefined
})
const queryFormRef = ref<FormInstance>()
const userMap = ref<Map<number, string>>(new Map()) // 用户编号 → 昵称

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSandboxConfigPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 用户昵称：用户已删除时显示编号 */
const getUserNickname = (userId: number) => userMap.value.get(userId) || `用户#${userId}`

const formRef = ref<InstanceType<typeof SandboxForm>>()
/** 添加/修改操作 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 开启、停用：停用后下拉不再显示，已绑定的 Agent 执行时不挂沙箱工具，执行结束的容器随即回收 */
async function handleStatusChange(row: AiSandboxConfigRespVO) {
  const enable = row.status === CommonStatusEnum.ENABLE
  try {
    await message.confirm(
      enable
        ? `确认要开启沙箱配置【${row.name}】吗？`
        : `确认要停用沙箱配置【${row.name}】吗？停用后 Agent 下拉不再显示；已绑定的 Agent 执行时不挂沙箱工具，执行结束的容器随即回收，会话与文件保留，重新开启即恢复。`
    )
    await updateSandboxConfigStatus(row.id!, row.status)
    message.success(t('common.updateSuccess'))
    await handleRefresh()
  } catch {
    // 取消或失败后，恢复开关
    row.status = enable ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  }
}

/** 删除按钮操作：仍被 Agent 绑定、或仍有未回收的容器时由后端拒绝 */
async function handleDelete(row: AiSandboxConfigRespVO) {
  try {
    await message.delConfirm()
    await deleteSandboxConfig(row.id!)
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } catch {}
}

/** 查看容器：切到沙箱实例页签，按该配置筛选 */
function openInstance(row: AiSandboxConfigRespVO) {
  emit('openInstance', row)
}

/** 查看会话：在会话管理中预填沙箱配置 */
function openSession(row: AiSandboxConfigRespVO) {
  router.push({ name: 'AiSessionManager', query: { sandboxConfigId: String(row.id) } })
}

/** 初始化 */
onMounted(async () => {
  handleRefresh()
  const users = await getSimpleUserList()
  userMap.value = new Map(users.map((user) => [user.id, user.nickname]))
})
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="配置名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入配置名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="执行后端" prop="backendType">
        <el-select
          v-model="queryParams.backendType"
          placeholder="请选择执行后端"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_SANDBOX_BACKEND_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['ai1:sandbox:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
    >
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column label="配置名称" align="center" prop="name" min-width="140" />
      <el-table-column label="执行后端" align="center" prop="backendType" width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_SANDBOX_BACKEND_TYPE" :value="scope.row.backendType" />
        </template>
      </el-table-column>
      <el-table-column label="容器镜像" align="center" prop="backendConfig.image" min-width="160" />
      <el-table-column label="远程主机" align="center" min-width="180">
        <template #default="scope">
          <template v-if="scope.row.backendConfig?.host">
            {{ scope.row.backendConfig.username }}@{{ scope.row.backendConfig.host }}:{{
              scope.row.backendConfig.port
            }}
          </template>
        </template>
      </el-table-column>
      <el-table-column label="可用用户" align="center" min-width="180">
        <template #default="scope">
          <template v-if="scope.row.userIds?.length">
            <el-tag
              v-for="userId in scope.row.userIds.slice(0, 2)"
              :key="userId"
              type="info"
              class="mr-4px"
            >
              {{ getUserNickname(userId) }}
            </el-tag>
            <el-tooltip
              v-if="scope.row.userIds.length > 2"
              :content="scope.row.userIds.map(getUserNickname).join('、')"
              placement="top"
            >
              <el-tag type="info">+{{ scope.row.userIds.length - 2 }}</el-tag>
            </el-tooltip>
          </template>
          <span v-else class="text-[var(--el-color-warning)]">未授权任何用户</span>
        </template>
      </el-table-column>
      <el-table-column label="绑定 Agent" align="center" min-width="180">
        <template #default="scope">
          <template v-if="scope.row.agentNames?.length">
            <el-tag
              v-for="name in scope.row.agentNames.slice(0, 2)"
              :key="name"
              type="info"
              class="mr-4px"
            >
              {{ name }}
            </el-tag>
            <el-tooltip
              v-if="scope.row.agentNames.length > 2"
              :content="scope.row.agentNames.join('、')"
              placement="top"
            >
              <el-tag type="info">+{{ scope.row.agentNames.length - 2 }}</el-tag>
            </el-tooltip>
          </template>
        </template>
      </el-table-column>
      <el-table-column label="复用容器" align="center" prop="reuseEnabled" width="90">
        <template #default="scope">
          <el-tag v-if="scope.row.reuseEnabled" type="warning" size="small">复用</el-tag>
          <el-tag v-else type="info" size="small">独立</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="未回收容器" align="center" prop="activeInstanceCount" width="100" />
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <el-switch
            v-model="scope.row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :inactive-value="CommonStatusEnum.DISABLE"
            :disabled="!checkPermi(['ai1:sandbox:update'])"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="right" width="250" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openInstance(scope.row)"
            v-hasPermi="['ai1:sandbox:query']"
          >
            查看容器
          </el-button>
          <el-button
            link
            type="primary"
            @click="openSession(scope.row)"
            v-hasPermi="['ai1:session:query']"
          >
            查看会话
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['ai1:sandbox:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['ai1:sandbox:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <SandboxForm ref="formRef" @success="handleRefresh" />
</template>
