<!-- AI Hook 管理：内置 Hook 的开启、停用，自定义 Hook 的增删改查 -->
<!-- TODO @AI：hook 要不要也做成市场这种形式？？？ -->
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
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="openForm('create')"
          v-hasPermi="['ai1:hook:create']"
        >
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
          <dict-tag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="scope.row.type" />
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
            :disabled="!checkPermi(['ai1:hook:update'])"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <template v-if="scope.row.type === AiScriptTypeEnum.GROOVY">
            <el-button
              link
              type="primary"
              @click="openForm('update', scope.row.id)"
              v-hasPermi="['ai1:hook:update']"
            >
              编辑
            </el-button>
            <el-button
              link
              type="danger"
              @click="handleDelete(scope.row)"
              v-hasPermi="['ai1:hook:delete']"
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
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <HookForm ref="formRef" @success="getList" />
</template>

<script setup lang="ts">
import { getIntDictOptions, DICT_TYPE } from '@/utils/dict'
import { dateFormatter } from '@/utils/formatTime'
import { checkPermi } from '@/utils/permission'
import { CommonStatusEnum } from '@/utils/constants'
import { HookApi, Hook } from '@/api/ai1/hook'
import { AiScriptTypeEnum, AI_HOOK_SCRIPT_TYPES } from '@/views/ai1/utils/constants'
import HookForm from './HookForm.vue'

/** AI Hook 管理：开启、停用 Hook，维护自定义 Hook；Agent 表单选用已开启的 Hook */
defineOptions({ name: 'AiHook' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const scriptTypeOptions = computed(() =>
  getIntDictOptions(DICT_TYPE.AI_SCRIPT_TYPE).filter((dict) =>
    AI_HOOK_SCRIPT_TYPES.includes(dict.value)
  )
) // Hook 支持的脚本类型
const loading = ref(true) // 列表的加载中
const list = ref<Hook[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined as string | undefined,
  type: undefined as number | undefined,
  status: undefined as number | undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await HookApi.getHookPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 添加/修改操作 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

/** 开启、停用：停用后 Agent 下拉不再显示，已选用的 Agent 不再执行 */
const handleStatusChange = async (row: Hook) => {
  const enable = row.status === CommonStatusEnum.ENABLE
  try {
    await message.confirm(
      enable
        ? `确认要开启 Hook【${row.name}】吗？`
        : `确认要停用 Hook【${row.name}】吗？停用后 Agent 下拉不再显示，已选用的 Agent 不再执行，重新开启即恢复。`
    )
    await HookApi.updateHookStatus(row.id!, row.status)
    message.success(t('common.updateSuccess'))
    await getList()
  } catch {
    // 取消或失败后，恢复开关
    row.status = enable ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  }
}

/** 删除按钮操作：仍被 Agent 选用时由后端拒绝 */
const handleDelete = async (row: Hook) => {
  try {
    await message.delConfirm()
    await HookApi.deleteHook(row.id!)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
