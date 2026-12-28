<!-- 请假申请列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { BpmOALeavePageReqVO, BpmOALeaveRespVO } from '@/api/bpm/oa/leave'

import { ElMessageBox } from 'element-plus'

import { getLeavePage } from '@/api/bpm/oa/leave'
import { cancelProcessInstanceByStartUser } from '@/api/bpm/process-instance'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'BpmOALeave' })

const message = useMessage()
const router = useRouter()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<BpmOALeaveRespVO[]>([])
const queryParams = reactive<BpmOALeavePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  type: undefined,
  status: undefined,
  reason: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getLeavePage(queryParams)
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

/** 发起请假 */
function handleCreate() {
  router.push({ name: 'OALeaveCreate' })
}

/** 查看请假详情 */
function handleDetail(row: BpmOALeaveRespVO) {
  router.push({
    name: 'OALeaveDetail',
    query: {
      id: row.id
    }
  })
}

/** 重新发起请假 */
function handleReCreate(row: BpmOALeaveRespVO) {
  router.push({
    name: 'OALeaveCreate',
    query: {
      id: row.id
    }
  })
}

/** 取消请假 */
async function handleCancel(row: BpmOALeaveRespVO) {
  let reason: string
  try {
    const { value } = await ElMessageBox.prompt('请输入取消原因', '取消流程', {
      confirmButtonText: t('common.ok'),
      cancelButtonText: t('common.cancel'),
      inputPattern: /^[\s\S]*.*\S[\s\S]*$/, // 判断非空，且非空格
      inputErrorMessage: '取消原因不能为空'
    })
    reason = value
  } catch {
    return
  }
  // 发起取消
  await cancelProcessInstanceByStartUser(row.processInstanceId, reason)
  message.success('取消成功')
  // 刷新列表
  await handleRefresh()
}

/** 查看审批进度 */
function handleProcessDetail(row: BpmOALeaveRespVO) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: {
      id: row.processInstanceId
    }
  })
}

/** 从其它页面返回时刷新列表 */
watch(
  () => router.currentRoute.value,
  () => {
    handleRefresh()
  }
)

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="审批接入（业务表单）" url="https://doc.iocoder.cn/bpm/use-business-form/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="请假类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          class="!w-240px"
          clearable
          placeholder="请选择请假类型"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.BPM_OA_LEAVE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="申请时间" prop="createTime">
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
      <ElFormItem label="审批结果" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择审批结果"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="原因" prop="reason">
        <ElInput
          v-model="queryParams.reason"
          class="!w-240px"
          clearable
          placeholder="请输入原因"
          @keyup.enter="handleQuery"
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
        <ElButton plain type="primary" @click="handleCreate()">
          <Icon class="mr-5px" icon="ep:plus" />
          发起请假
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn align="center" label="申请编号" prop="id" />
      <ElTableColumn align="center" label="状态" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="开始时间"
        prop="startTime"
        width="180"
      />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="结束时间"
        prop="endTime"
        width="180"
      />
      <ElTableColumn align="center" label="请假类型" prop="type">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.BPM_OA_LEAVE_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="原因" prop="reason" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="申请时间"
        prop="createTime"
        width="180"
      />
      <ElTableColumn align="center" label="操作" width="200">
        <template #default="scope">
          <ElButton
            v-hasPermi="['bpm:oa-leave:query']"
            link
            type="primary"
            @click="handleDetail(scope.row)"
          >
            详情
          </ElButton>
          <ElButton
            v-hasPermi="['bpm:oa-leave:query']"
            link
            type="primary"
            @click="handleProcessDetail(scope.row)"
          >
            进度
          </ElButton>
          <ElButton
            v-if="scope.row.status === BpmProcessInstanceStatus.RUNNING"
            v-hasPermi="['bpm:process-instance:cancel']"
            link
            type="danger"
            @click="handleCancel(scope.row)"
          >
            取消
          </ElButton>
          <ElButton
            v-if="scope.row.status !== 1"
            v-hasPermi="['bpm:oa-leave:create']"
            link
            type="primary"
            @click="handleReCreate(scope.row)"
          >
            重新发起
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
