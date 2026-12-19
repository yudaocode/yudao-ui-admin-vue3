<!-- 场景联动列表页 -->
<script setup lang="ts">
import type { IotSceneRulePageReqVO, IotSceneRuleRespVO } from '@/api/iot/rule/scene'

import { deleteSceneRule, getSceneRulePage, updateSceneRuleStatus } from '@/api/iot/rule/scene'
import { ContentWrap } from '@/components/content-wrap'
import { DICT_TYPE, CommonStatusEnum, IotRuleSceneTriggerTypeEnum } from '@/utils/constants'
import { CronUtils } from '@/utils/cron'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import { formatDateTime } from '@/utils/date'
import { getActionTypeLabel, getTriggerTypeLabel } from '@/views/iot/utils'

import RuleSceneForm from './modules/form.vue'

defineOptions({ name: 'IoTSceneRule' })

const message = useMessage()
const { t } = useI18n()

const queryParams = reactive<IotSceneRulePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: '',
  status: undefined,
  createTime: []
})
const loading = ref(true)
const list = ref<IotSceneRuleRespVO[]>([])
const total = ref(0)
const selectedRows = ref<IotSceneRuleRespVO[]>([])

const formVisible = ref(false) // 表单弹窗的显示状态和当前编辑的规则
const currentRule = ref<IotSceneRuleRespVO>()

const statistics = ref({
  total: 0,
  enabled: 0,
  disabled: 0,
  timerRules: 0 // 定时规则数量
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSceneRulePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    // 更新统计数据
    updateStatistics()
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
  queryParams.name = ''
  queryParams.status = undefined
  queryParams.createTime = []
  handleQuery()
}

/** 新增或编辑场景联动 */
function handleForm(row?: IotSceneRuleRespVO) {
  currentRule.value = row
  formVisible.value = true
}

/** 删除场景联动 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteSceneRule(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 切换场景联动状态 */
async function handleToggleStatus(row: IotSceneRuleRespVO) {
  try {
    // 修改状态的二次确认
    const text = row.status === CommonStatusEnum.ENABLE ? '禁用' : '启用'
    await message.confirm('确认要' + text + '"' + row.name + '"吗?')
    // 发起修改状态
    await updateSceneRuleStatus(
      row.id!,
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    )
    message.success(text + '成功')
    // 刷新列表
    await handleRefresh()
  } catch {
    // 取消后，进行恢复按钮
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  }
}

/** 记录勾选的规则 */
function handleSelectionChange(selection: IotSceneRuleRespVO[]) {
  selectedRows.value = selection
}

/** 更新统计数据 */
function updateStatistics() {
  statistics.value = {
    total: list.value.length,
    enabled: list.value.filter((item) => item.status === CommonStatusEnum.ENABLE).length,
    disabled: list.value.filter((item) => item.status === CommonStatusEnum.DISABLE).length,
    timerRules: list.value.filter((item) => hasTimerTrigger(item)).length
  }
}

/** 获取规则摘要信息 */
function getRuleSceneSummary(rule: IotSceneRuleRespVO) {
  const triggerSummary =
    rule.triggers?.map((trigger: any) => {
      // 构建基础描述
      let description = getTriggerTypeLabel(trigger.type)
      switch (trigger.type) {
        case IotRuleSceneTriggerTypeEnum.DEVICE_STATE_UPDATE:
          break
        case IotRuleSceneTriggerTypeEnum.DEVICE_PROPERTY_POST:
        case IotRuleSceneTriggerTypeEnum.DEVICE_EVENT_POST:
        case IotRuleSceneTriggerTypeEnum.DEVICE_SERVICE_INVOKE:
          if (trigger.identifier) {
            description += ` (${trigger.identifier})`
          }
          break
        case IotRuleSceneTriggerTypeEnum.TIMER:
          description = `${getTriggerTypeLabel(trigger.type)} (${CronUtils.format(trigger.cronExpression || '')})`
          break
        default:
          description = getTriggerTypeLabel(trigger.type)
      }
      // 添加设备信息（如果有）
      if (trigger.deviceId) {
        description += ` [设备 ID: ${trigger.deviceId}]`
      } else if (trigger.productId) {
        description += ` [产品 ID: ${trigger.productId}]`
      }
      return description
    }) || []

  const actionSummary =
    rule.actions?.map((action: any) => {
      // 构建基础描述
      let description = getActionTypeLabel(action.type)
      // 添加设备信息（如果有）
      if (action.deviceId) {
        description += ` [设备 ID: ${action.deviceId}]`
      } else if (action.productId) {
        description += ` [产品 ID: ${action.productId}]`
      }
      // 添加告警配置信息（如果有）
      if (action.alertConfigId) {
        description += ` [告警配置 ID: ${action.alertConfigId}]`
      }
      return description
    }) || []

  return {
    triggerSummary: triggerSummary.join(', ') || '无触发器',
    actionSummary: actionSummary.join(', ') || '无执行器'
  }
}

/** 获取触发器摘要 */
function getTriggerSummary(rule: IotSceneRuleRespVO) {
  return getRuleSceneSummary(rule).triggerSummary
}

/** 获取执行器摘要 */
function getActionSummary(rule: IotSceneRuleRespVO) {
  return getRuleSceneSummary(rule).actionSummary
}

/** 检查规则是否包含定时触发器 */
function hasTimerTrigger(rule: IotSceneRuleRespVO): boolean {
  return (
    rule.triggers?.some((trigger) => trigger.type === IotRuleSceneTriggerTypeEnum.TIMER) || false
  )
}

/** 获取 CRON 表达式的执行频率描述 */
function getCronFrequency(rule: IotSceneRuleRespVO): string {
  const timerTrigger = rule.triggers?.find(
    (trigger) => trigger.type === IotRuleSceneTriggerTypeEnum.TIMER
  )
  if (timerTrigger?.cronExpression) {
    return CronUtils.getFrequencyDescription(timerTrigger.cronExpression)
  }
  return ''
}

/** 获取下次执行时间 */
function getNextExecutionTime(rule: IotSceneRuleRespVO): Date | null {
  const timerTrigger = rule.triggers?.find(
    (trigger) => trigger.type === IotRuleSceneTriggerTypeEnum.TIMER
  )
  if (timerTrigger?.cronExpression) {
    return CronUtils.getNextExecutionTime(timerTrigger.cronExpression)
  }
  return null
}

/** 获取 CRON 表达式原始值 */
function getCronExpression(rule: IotSceneRuleRespVO): string {
  const timerTrigger = rule.triggers?.find(
    (trigger) => trigger.type === IotRuleSceneTriggerTypeEnum.TIMER
  )
  return timerTrigger?.cronExpression || ''
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <!-- 页面头部 -->
    <div class="flex justify-between items-start mb-20px">
      <div class="flex-1">
        <h2 class="flex items-center m-0 mb-8px text-24px font-600 text-[#303133]">
          <Icon icon="ep:connection" class="ml-5px mr-12px text-[#409eff]" />
          场景联动规则
        </h2>
        <p class="m-0 text-[#606266] text-14px">
          通过配置触发条件和执行动作，实现设备间的智能联动控制
        </p>
      </div>
      <div>
        <el-button type="primary" @click="handleForm()" v-hasPermi="['iot:scene-rule:create']">
          <Icon icon="ep:plus" />
          新增规则
        </el-button>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <el-card class="mb-16px" shadow="never">
      <el-form
        ref="queryFormRef"
        :model="queryParams"
        :inline="true"
        label-width="80px"
        @submit.prevent
      >
        <el-form-item label="规则名称">
          <el-input
            v-model="queryParams.name"
            placeholder="请输入规则名称"
            clearable
            @keyup.enter="handleQuery"
            class="!w-240px"
          />
        </el-form-item>
        <el-form-item label="规则状态">
          <el-select
            v-model="queryParams.status"
            placeholder="请选择状态"
            clearable
            class="!w-240px"
          >
            <el-option
              v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="创建时间">
          <el-date-picker
            v-model="queryParams.createTime"
            value-format="YYYY-MM-DD HH:mm:ss"
            type="daterange"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
            class="!w-240px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">
            <Icon icon="ep:search" />
            搜索
          </el-button>
          <el-button @click="handleReset">
            <Icon icon="ep:refresh" />
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 统计卡片 -->
    <el-row :gutter="16" class="mb-16px">
      <el-col :span="6">
        <el-card
          class="cursor-pointer transition-all duration-300 hover:transform hover:-translate-y-2px"
          shadow="hover"
        >
          <div class="flex items-center">
            <div
              class="w-48px h-48px rounded-8px flex items-center justify-center text-24px text-white mr-16px bg-gradient-to-br from-[#667eea] to-[#764ba2]"
            >
              <Icon icon="ep:document" />
            </div>
            <div>
              <div class="text-24px font-600 text-[#303133] leading-none">
                {{ statistics.total }}
              </div>
              <div class="text-14px text-[#909399] mt-4px">总规则数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card
          class="cursor-pointer transition-all duration-300 hover:transform hover:-translate-y-2px"
          shadow="hover"
        >
          <div class="flex items-center">
            <div
              class="w-48px h-48px rounded-8px flex items-center justify-center text-24px text-white mr-16px bg-gradient-to-br from-[#f093fb] to-[#f5576c]"
            >
              <Icon icon="ep:check" />
            </div>
            <div>
              <div class="text-24px font-600 text-[#303133] leading-none">
                {{ statistics.enabled }}
              </div>
              <div class="text-14px text-[#909399] mt-4px">启用规则</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card
          class="cursor-pointer transition-all duration-300 hover:transform hover:-translate-y-2px"
          shadow="hover"
        >
          <div class="flex items-center">
            <div
              class="w-48px h-48px rounded-8px flex items-center justify-center text-24px text-white mr-16px bg-gradient-to-br from-[#4facfe] to-[#00f2fe]"
            >
              <Icon icon="ep:close" />
            </div>
            <div>
              <div class="text-24px font-600 text-[#303133] leading-none">
                {{ statistics.disabled }}
              </div>
              <div class="text-14px text-[#909399] mt-4px">禁用规则</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card
          class="cursor-pointer transition-all duration-300 hover:transform hover:-translate-y-2px"
          shadow="hover"
        >
          <div class="flex items-center">
            <div
              class="w-48px h-48px rounded-8px flex items-center justify-center text-24px text-white mr-16px bg-gradient-to-br from-[#43e97b] to-[#38f9d7]"
            >
              <Icon icon="ep:timer" />
            </div>
            <div>
              <div class="text-24px font-600 text-[#303133] leading-none">
                {{ statistics.timerRules }}
              </div>
              <div class="text-14px text-[#909399] mt-4px">定时规则</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 数据表格 -->
    <el-card class="mb-20px" shadow="never">
      <el-table v-loading="loading" :data="list" stripe @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" />
        <el-table-column label="规则名称" prop="name" min-width="200">
          <template #default="{ row }">
            <div class="flex items-center gap-8px">
              <span class="font-500 text-[#303133]">{{ row.name }}</span>
              <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="row.status" />
            </div>
            <div v-if="row.description" class="text-12px text-[#909399] mt-4px">
              {{ row.description }}
            </div>
          </template>
        </el-table-column>
        <!-- 触发条件列 -->
        <el-table-column label="触发条件" min-width="280">
          <template #default="{ row }">
            <div class="space-y-4px">
              <div class="flex flex-wrap gap-4px">
                <el-tag type="primary" size="small" class="m-0">
                  {{ getTriggerSummary(row) }}
                </el-tag>
              </div>
              <!-- 显示定时触发器的额外信息 -->
              <div v-if="hasTimerTrigger(row)" class="mt-4px">
                <el-tooltip :content="getCronExpression(row)" placement="top">
                  <el-tag size="small" type="info" class="mr-4px">
                    <Icon icon="ep:timer" class="mr-2px" />
                    {{ getCronFrequency(row) }}
                  </el-tag>
                </el-tooltip>
                <div v-if="getNextExecutionTime(row)" class="text-12px text-[#909399] mt-2px">
                  <Icon icon="ep:clock" class="mr-2px" />
                  下次执行: {{ formatDateTime(getNextExecutionTime(row)!) }}
                </div>
              </div>
            </div>
          </template>
        </el-table-column>
        <!-- 执行动作列 -->
        <el-table-column label="执行动作" min-width="250">
          <template #default="{ row }">
            <div class="flex flex-wrap gap-4px">
              <el-tag type="success" size="small" class="m-0">
                {{ getActionSummary(row) }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="最近触发" prop="lastTriggerTime" width="180">
          <template #default="{ row }">
            <span v-if="row.lastTriggerTime">
              {{ formatDateTime(row.lastTriggerTime) }}
            </span>
            <span v-else class="text-gray-400">未触发</span>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" prop="createTime" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.createTime) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="210" fixed="right">
          <template #default="{ row }">
            <div>
              <el-button
                type="primary"
                link
                @click="handleForm(row)"
                v-hasPermi="['iot:scene-rule:update']"
              >
                <Icon icon="ep:edit" />
                编辑
              </el-button>
              <el-button
                :type="row.status === 0 ? 'warning' : 'success'"
                link
                @click="handleToggleStatus(row)"
                v-hasPermi="['iot:scene-rule:update']"
              >
                <Icon :icon="row.status === 0 ? 'ep:video-pause' : 'ep:video-play'" />
                {{ getDictLabel(DICT_TYPE.COMMON_STATUS, row.status) }}
              </el-button>
              <el-button
                type="danger"
                class="!mr-10px"
                link
                @click="handleDelete(row.id)"
                v-hasPermi="['iot:scene-rule:delete']"
              >
                <Icon icon="ep:delete" />
                删除
              </el-button>
            </div>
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
    </el-card>

    <!-- 表单对话框 -->
    <RuleSceneForm v-model="formVisible" :rule-scene="currentRule" @success="handleRefresh" />
  </ContentWrap>
</template>
