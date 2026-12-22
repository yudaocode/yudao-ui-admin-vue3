<!-- 流程任务管理列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { BpmTaskPageReqVO, BpmTaskRespVO } from '@/api/bpm/task'

import { getTaskManagerPage } from '@/api/bpm/task'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter, durationColumnFormatter } from '@/utils/date'
import { TaskEvidenceCell } from '@/views/bpm/task/components'

// 它和【待办任务】【已办任务】的差异是，该菜单可以看全部的流程任务
defineOptions({ name: 'BpmManagerTask' })

const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<BpmTaskRespVO[]>([])
const queryParams = reactive<BpmTaskPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: '',
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTaskManagerPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 查看流程实例详情 */
function handleDetail(row: BpmTaskRespVO) {
  push({
    name: 'BpmProcessInstanceDetail',
    query: {
      id: row.processInstanceId
    }
  })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="工作流手册" url="https://doc.iocoder.cn/bpm/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="任务名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入任务名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn align="center" label="流程" prop="processInstance.name" width="180" />
      <ElTableColumn
        align="center"
        label="发起人"
        prop="processInstance.startUser.nickname"
        width="100"
      />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="发起时间"
        prop="createTime"
        width="180"
      />
      <ElTableColumn align="center" label="当前任务" prop="name" width="180" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="任务开始时间"
        prop="createTime"
        width="180"
      />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="任务结束时间"
        prop="endTime"
        width="180"
      />
      <ElTableColumn align="center" label="审批人" prop="assigneeUser.nickname" width="100" />
      <ElTableColumn align="center" label="审批状态" prop="status" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.BPM_TASK_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="审批建议" prop="reason" min-width="180" />
      <ElTableColumn align="center" label="附件/签名" min-width="180">
        <template #default="scope">
          <TaskEvidenceCell
            :attachments="scope.row.attachments"
            :sign-pic-url="scope.row.signPicUrl"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn
        align="center"
        label="耗时"
        prop="durationInMillis"
        width="160"
        :formatter="durationColumnFormatter"
      />
      <ElTableColumn
        align="center"
        label="流程编号"
        prop="processInstanceId"
        :show-overflow-tooltip="true"
      />
      <ElTableColumn align="center" label="任务编号" prop="id" :show-overflow-tooltip="true" />
      <ElTableColumn align="center" label="操作" fixed="right" width="80">
        <template #default="scope">
          <ElButton link type="primary" @click="handleDetail(scope.row)">历史</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
