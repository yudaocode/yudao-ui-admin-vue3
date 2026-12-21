<!-- AI 短剧制作管理：生成任务（出图、镜头视频、成片合成） -->
<script setup lang="ts">
import type { AiDramaTaskRespVO } from '@/api/ai/creation/drama/task'
import type { AiModelRespVO } from '@/api/ai/model'
import type { FormInstance } from 'element-plus'

import { DICT_TYPE, AiDramaStatusEnum, isAiDramaRunning } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import {
  getDramaTaskPage,
  resubmitDramaTask,
  syncDramaTask,
  updateDramaTaskFail
} from '@/api/ai/creation/drama/task'
import { UserSelect } from '@/views/system/user/components'
import { ModelSelect } from '@/views/ai/model/components'

defineOptions({ name: 'AiDramaTaskList' })

const STORYBOARD_TASK_TYPE = 4 // 镜头视频：唯一支持同步的任务类型
const COMPOSE_TASK_TYPE = 5 // 成片合成：重新提交不保留原合成的参数

const message = useMessage()

const loading = ref(true)
const list = ref<AiDramaTaskRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  type: undefined,
  status: undefined,
  userId: undefined,
  projectId: undefined,
  modelId: undefined,
  updateTime: []
})
const queryFormRef = ref<FormInstance>()
const models = ref<AiModelRespVO[]>([]) // 模型列表，由 ModelSelect 加载，用于展示模型名

/** 按编号查找模型名 */
function getModelName(modelId?: number) {
  if (!modelId) {
    return '-'
  }
  return models.value.find((item) => item.id === modelId)?.name || modelId
}

/** 转存中、生成中的镜头视频可同步 */
function isSyncable(status: number) {
  return status === AiDramaStatusEnum.IN_PROGRESS || status === AiDramaStatusEnum.SAVING
}

/** 查询列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDramaTaskPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置按钮操作 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

const ACTIONS = {
  resubmit: { text: '重新提交', api: resubmitDramaTask },
  sync: { text: '同步状态', api: syncDramaTask },
  updateFail: { text: '标记失败', api: updateDramaTaskFail }
}

/** 任务操作：重新提交、同步状态、标记失败 */
async function handleAction(action: keyof typeof ACTIONS, row: AiDramaTaskRespVO) {
  const { text, api } = ACTIONS[action]
  // 成片合成没有保存原来的镜头选择、画幅、旁白、水印：明确告知按什么重新合成
  const tip =
    action === 'resubmit' && row.type === COMPOSE_TASK_TYPE
      ? '将使用全部已完成的镜头、项目画幅与转场重新合成，不含旁白和水印，可能与原合成不同。'
      : ''
  try {
    await message.confirm(`${tip}确认要"${text}"该任务吗?`)
  } catch {
    return
  }
  await api({ type: row.type, id: row.id })
  message.success(`${text}成功`)
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="任务类型" prop="type">
        <ElSelect v-model="queryParams.type" placeholder="全部类型" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_DRAMA_TASK_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_DRAMA_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="用户" prop="userId">
        <UserSelect v-model="queryParams.userId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="项目编号" prop="projectId">
        <ElInput
          v-model="queryParams.projectId"
          placeholder="请输入项目编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="模型" prop="modelId">
        <ModelSelect
          v-model="queryParams.modelId"
          clearable
          class="!w-240px"
          @loaded="(data) => (models = data)"
        />
      </ElFormItem>
      <ElFormItem label="更新时间" prop="updateTime">
        <ElDatePicker
          v-model="queryParams.updateTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
    <div class="mt-15px text-12px text-[var(--el-text-color-secondary)]">
      按模型筛选时，不含成片合成（合成不使用模型）
    </div>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="类型" align="center" prop="type" width="100" fixed="left">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.AI_DRAMA_TASK_TYPE" :value="row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="编号" align="center" prop="id" width="90" />
      <ElTableColumn label="项目" min-width="150">
        <template #default="{ row }">{{ row.projectName }}（{{ row.projectId }}）</template>
      </ElTableColumn>
      <ElTableColumn label="用户" align="center" prop="userNickname" min-width="110" />
      <ElTableColumn label="名称" prop="title" min-width="140" />
      <ElTableColumn label="状态" align="center" prop="status" width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.AI_DRAMA_STATUS" :value="row.status" />
          <ElTag v-if="row.timeout" type="danger" size="small" class="ml-4px">超时</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="模型" align="center" min-width="140">
        <template #default="{ row }">{{ getModelName(row.modelId) }}</template>
      </ElTableColumn>
      <ElTableColumn label="提示词" prop="prompt" min-width="200" />
      <ElTableColumn label="服务商任务" prop="taskId" min-width="160" />
      <ElTableColumn label="结果" align="center" width="90" :show-overflow-tooltip="false">
        <template #default="{ row }">
          <ElLink v-if="row.resultUrl" type="primary" :href="row.resultUrl" target="_blank">
            查看
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="失败原因" prop="errorMessage" min-width="200">
        <template #default="{ row }">
          <span v-if="row.status === AiDramaStatusEnum.FAIL" class="text-[var(--el-color-danger)]">
            {{ row.errorMessage }}
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="right" width="180" fixed="right">
        <template #default="{ row }">
          <template v-if="checkPermi(['ai:drama:task'])">
            <ElButton
              v-if="row.status === AiDramaStatusEnum.FAIL"
              link
              type="primary"
              @click="handleAction('resubmit', row)"
            >
              重新提交
            </ElButton>
            <ElButton
              v-if="row.type === STORYBOARD_TASK_TYPE && isSyncable(row.status)"
              link
              type="primary"
              @click="handleAction('sync', row)"
            >
              同步状态
            </ElButton>
            <ElButton
              v-if="isAiDramaRunning(row.status)"
              link
              type="danger"
              @click="handleAction('updateFail', row)"
            >
              标记失败
            </ElButton>
          </template>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
