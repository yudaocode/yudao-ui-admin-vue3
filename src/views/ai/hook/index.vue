<!-- AI Hook 管理：内置 Hook 的开启、停用，自定义 Hook 的增删改查；Agent 表单选用已开启的 Hook -->
<!-- TODO @AI：hook 要不要也做成市场这种形式？？？ -->
<script setup lang="ts">
import type { AiHookRespVO } from '@/api/ai/hook'
import type { FormInstance } from 'element-plus'

import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import {
  DICT_TYPE,
  CommonStatusEnum,
  AiScriptTypeEnum,
  AI_HOOK_SCRIPT_TYPES
} from '@/utils/constants'
import { deleteHook, getHookPage, updateHookStatus } from '@/api/ai/hook'

import HookForm from './modules/form.vue'

defineOptions({ name: 'AiHook' })

const message = useMessage()
const { t } = useI18n()

const scriptTypeOptions = computed(() =>
  getIntDictOptions(DICT_TYPE.AI_SCRIPT_TYPE).filter((dict) =>
    AI_HOOK_SCRIPT_TYPES.includes(dict.value)
  )
) // Hook 支持的脚本类型
const loading = ref(true)
const list = ref<AiHookRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined as string | undefined,
  type: undefined as number | undefined,
  status: undefined as number | undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getHookPage(queryParams)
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

const formRef = ref<InstanceType<typeof HookForm>>()
/** 新增或编辑 Hook */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 开启、停用：停用后 Agent 下拉不再显示，已选用的 Agent 不再执行 */
async function handleStatusChange(row: AiHookRespVO) {
  const enable = row.status === CommonStatusEnum.ENABLE
  try {
    await message.confirm(
      enable
        ? `确认要开启 Hook【${row.name}】吗？`
        : `确认要停用 Hook【${row.name}】吗？停用后 Agent 下拉不再显示，已选用的 Agent 不再执行，重新开启即恢复。`
    )
    await updateHookStatus(row.id, row.status)
    message.success(t('common.updateSuccess'))
    await handleRefresh()
  } catch {
    // 取消或失败后，恢复开关
    row.status = enable ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  }
}

/** 删除 Hook：仍被 Agent 选用时由后端拒绝 */
async function handleDelete(row: AiHookRespVO) {
  try {
    await message.delConfirm()
    await deleteHook(row.id)
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="Agent Hook" url="https://doc.iocoder.cn/ai/hook/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入 Hook 名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="类型" prop="type">
        <el-select v-model="queryParams.type" placeholder="请选择类型" clearable class="!w-240px">
          <el-option
            v-for="dict in scriptTypeOptions"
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
        <el-button type="primary" plain @click="handleForm()" v-hasPermi="['ai:hook:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-alert
      class="!mb-15px"
      type="info"
      :closable="false"
      show-icon
      title="Hook 在 Agent 每条回复的模型执行前后、每次工具执行前后被调用。内置 Hook 是 Spring Bean，只能开启、停用；自定义 Hook 是与后端同进程执行的 Groovy 脚本，需要平台开启 groovy-enabled。"
    />
    <el-table
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
    >
      <el-table-column label="名称" align="left" prop="name" min-width="220">
        <template #default="scope">
          <div class="truncate">{{ scope.row.name }}</div>
          <div
            v-if="scope.row.description"
            class="truncate text-12px text-[var(--el-text-color-secondary)]"
          >
            {{ scope.row.description }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="类型" align="center" prop="type" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column label="实现" align="left" min-width="220">
        <template #default="scope">
          <span v-if="scope.row.type === AiScriptTypeEnum.BEAN" class="font-mono text-12px">
            {{ scope.row.className }}
          </span>
          <span v-else>Groovy 脚本</span>
        </template>
      </el-table-column>
      <el-table-column label="使用情况" align="center" width="150">
        <template #default="scope">
          <span v-if="scope.row.agentCount">被 {{ scope.row.agentCount }} 个 Agent 使用</span>
          <span v-else class="text-[var(--el-text-color-secondary)]">未使用</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <el-switch
            v-model="scope.row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :inactive-value="CommonStatusEnum.DISABLE"
            :disabled="!checkPermi(['ai:hook:update'])"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <template v-if="scope.row.type === AiScriptTypeEnum.GROOVY">
            <el-button
              link
              type="primary"
              @click="handleForm(scope.row.id)"
              v-hasPermi="['ai:hook:update']"
            >
              编辑
            </el-button>
            <el-button
              link
              type="danger"
              @click="handleDelete(scope.row)"
              v-hasPermi="['ai:hook:delete']"
            >
              删除
            </el-button>
          </template>
          <span v-else class="text-[var(--el-text-color-secondary)]">
            {{ scope.row.type === AiScriptTypeEnum.BEAN ? '内置只读' : '-' }}
          </span>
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
  <HookForm ref="formRef" @success="handleRefresh" />
</template>
