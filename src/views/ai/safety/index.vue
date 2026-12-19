<!-- AI 内容安全：管理员维护敏感词配置，Agent 开启敏感词过滤后选用 -->
<script setup lang="ts">
import type { AiSensitiveWordConfigPageReqVO, AiSensitiveWordConfigRespVO } from '@/api/ai/safety'
import type { FormInstance } from 'element-plus'

import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { DICT_TYPE, CommonStatusEnum, AiSensitiveWordActionEnum } from '@/utils/constants'
import {
  deleteSensitiveWordConfig,
  getSensitiveWordConfigPage,
  updateSensitiveWordConfigStatus
} from '@/api/ai/safety'

import SensitiveWordConfigForm from './modules/form.vue'

defineOptions({ name: 'AiSafety' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiSensitiveWordConfigRespVO[]>([])
const total = ref(0)
const queryParams = reactive<AiSensitiveWordConfigPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  category: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSensitiveWordConfigPage(queryParams)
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

const formRef = ref<InstanceType<typeof SensitiveWordConfigForm>>()
/** 新增或编辑敏感词配置 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 开启、停用：停用后 Agent 下拉不再显示，已选用的 Agent 不再过滤 */
async function handleStatusChange(row: AiSensitiveWordConfigRespVO) {
  const enable = row.status === CommonStatusEnum.ENABLE
  try {
    await message.confirm(
      enable
        ? `确认要开启敏感词配置【${row.name}】吗？`
        : `确认要停用敏感词配置【${row.name}】吗？停用后 Agent 下拉不再显示，已选用的 Agent 不再过滤，重新开启即恢复。`
    )
    await updateSensitiveWordConfigStatus(row.id, row.status)
    message.success(t('common.updateSuccess'))
    await handleRefresh()
  } catch {
    // 取消或失败后，恢复开关
    row.status = enable ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  }
}

/** 删除敏感词配置：仍被 Agent 选用时由后端拒绝 */
async function handleDelete(row: AiSensitiveWordConfigRespVO) {
  try {
    await message.delConfirm()
    await deleteSensitiveWordConfig(row.id)
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="AI 内容安全" url="https://doc.iocoder.cn/ai/safety/" />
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
      <el-form-item label="分类" prop="category">
        <el-select
          v-model="queryParams.category"
          placeholder="请选择分类"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY)"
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
          v-hasPermi="['ai:sensitive-word-config:create']"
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
      <el-table-column label="配置名称" align="left" prop="name" min-width="200">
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
      <el-table-column label="分类" align="center" prop="category" min-width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY" :value="scope.row.category" />
        </template>
      </el-table-column>
      <el-table-column label="词条数" align="center" width="90">
        <template #default="scope">
          {{ scope.row.words?.length ?? 0 }}
        </template>
      </el-table-column>
      <el-table-column label="命中动作" align="center" prop="action" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_SENSITIVE_WORD_ACTION" :value="scope.row.action" />
        </template>
      </el-table-column>
      <el-table-column label="替换文本" align="center" prop="replacement" min-width="120">
        <template #default="scope">
          {{ scope.row.action === AiSensitiveWordActionEnum.REPLACE ? scope.row.replacement : '-' }}
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <el-switch
            v-model="scope.row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :inactive-value="CommonStatusEnum.DISABLE"
            :disabled="!checkPermi(['ai:sensitive-word-config:update'])"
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
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['ai:sensitive-word-config:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['ai:sensitive-word-config:delete']"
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
  <SensitiveWordConfigForm ref="formRef" @success="handleRefresh" />
</template>
