<!-- 抄送我的流程列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { BpmProcessInstanceCopyRespVO } from '@/api/bpm/process-instance'

import { getProcessInstanceCopyPage } from '@/api/bpm/process-instance'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'BpmProcessInstanceCopy' })

const { push } = useRouter()

const loading = ref(false)
const total = ref(0)
const list = ref<BpmProcessInstanceCopyRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  processInstanceName: '',
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProcessInstanceCopyPage(queryParams)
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
function handleDetail(row: BpmProcessInstanceCopyRespVO) {
  const query: { id: string; activityId?: string } = {
    id: row.processInstanceId,
    activityId: undefined
  }
  if (row.activityId) {
    query.activityId = row.activityId
  }
  push({
    name: 'BpmProcessInstanceDetail',
    query: query
  })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="审批转办、委派、抄送" url="https://doc.iocoder.cn/bpm/task-delegation-and-cc/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="流程名称" prop="processInstanceName">
        <ElInput
          v-model="queryParams.processInstanceName"
          @keyup.enter="handleQuery"
          class="!w-240px"
          clearable
          placeholder="请输入流程名称"
        />
      </ElFormItem>
      <ElFormItem label="抄送时间" prop="createTime">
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
      <!-- TODO 芋艿：增加摘要 -->
      <ElTableColumn align="center" label="流程名" prop="processInstanceName" min-width="180" />
      <ElTableColumn label="摘要" prop="summary" min-width="180">
        <template #default="scope">
          <div class="flex flex-col" v-if="scope.row.summary && scope.row.summary.length > 0">
            <div v-for="(item, index) in scope.row.summary" :key="index">
              <ElText type="info"> {{ item.key }} : {{ item.value }} </ElText>
            </div>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="流程发起人" prop="startUser.nickname" min-width="100" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="流程发起时间"
        prop="processInstanceStartTime"
        width="180"
      />
      <ElTableColumn align="center" label="抄送节点" prop="activityName" min-width="180" />
      <ElTableColumn align="center" label="抄送人" min-width="100">
        <template #default="scope"> {{ scope.row.createUser?.nickname || '系统' }} </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="抄送意见" prop="reason" width="150" />
      <ElTableColumn
        align="center"
        label="抄送时间"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn align="center" label="操作" fixed="right" width="80">
        <template #default="scope">
          <ElButton link type="primary" @click="handleDetail(scope.row)">详情</ElButton>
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
