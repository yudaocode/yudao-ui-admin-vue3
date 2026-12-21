<!-- 加班申请列表页 -->
<script setup lang="ts">
import type { OaOvertimeApplyRespVO } from '@/api/oa/overtime'
import type { FormInstance } from 'element-plus'
import { getOvertimeApplyPage, submitOvertimeApply } from '@/api/oa/overtime'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

import OaOvertimeApplyForm from './modules/oa-overtime-apply-form.vue'
import OaOvertimeApplyDetail from './modules/oa-overtime-apply-detail.vue'

defineOptions({ name: 'OaOvertimeApply' })

const router = useRouter() // 路由
const message = useMessage() // 消息弹窗

const loading = ref(false) // 列表的加载中
const list = ref<OaOvertimeApplyRespVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总条数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  title: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>() // 搜索的表单
const formRef = ref<InstanceType<typeof OaOvertimeApplyForm>>() // 添加、修改表单 Ref
const detailRef = ref<InstanceType<typeof OaOvertimeApplyDetail>>() // 详情 Ref

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getOvertimeApplyPage(queryParams)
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

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑加班申请 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 查看加班申请详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 查看审批进度 */
function handleProcessDetail(id: string) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: {
      id
    }
  })
}

/** 提交审批 */
async function handleSubmit(id: number) {
  try {
    // 提交二次确认
    await message.confirm('确认提交申请？')
  } catch {
    return
  }
  // 发起审批
  await submitOvertimeApply(id, {})
  message.success('提交成功')
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【流程】考勤、请假、加班、转正与离职"
    url="https://doc.iocoder.cn/oa/attendance-application/"
  />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :model="queryParams"
      :inline="true"
      label-width="68px"
      class="-mb-15px"
    >
      <ElFormItem label="标题" prop="title">
        <ElInput
          v-model="queryParams.title"
          placeholder="请输入标题"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="审批状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择审批状态"
          clearable
          class="!w-240px"
        >
          <ElOption label="未提交" :value="BpmProcessInstanceStatus.NOT_START" />
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS).filter(
              (item) => item.value !== BpmProcessInstanceStatus.NOT_START
            )"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
        <ElButton
          v-hasPermi="['oa:overtime-apply:create']"
          type="primary"
          plain
          @click="handleForm()"
        >
          <Icon icon="ep:plus" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>
  <!-- 本人申请列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="标题" min-width="240">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.title }}</ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="紧急程度" width="110">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_APPLY_URGENCY" :value="row.urgency" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="申请人" prop="creatorName" width="120" />
      <ElTableColumn
        label="申请时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="审批状态" width="110">
        <template #default="{ row }">
          <ElTag v-if="row.status === BpmProcessInstanceStatus.NOT_START" type="info">
            未提交
          </ElTag>
          <DictTag v-else :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <ElButton
            v-if="row.status === BpmProcessInstanceStatus.NOT_START"
            v-hasPermi="['oa:overtime-apply:create']"
            link
            type="primary"
            @click="handleSubmit(row.id)"
          >
            提交
          </ElButton>
          <ElButton
            v-if="row.status === BpmProcessInstanceStatus.NOT_START"
            v-hasPermi="['oa:overtime-apply:create']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            修改
          </ElButton>
          <ElButton
            v-if="row.processInstanceId"
            link
            type="primary"
            @click="handleProcessDetail(row.processInstanceId)"
          >
            审批进度
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
  <!-- 添加或修改加班申请弹窗 -->
  <OaOvertimeApplyForm ref="formRef" @success="handleRefresh" />
  <!-- 加班申请详情弹窗 -->
  <OaOvertimeApplyDetail ref="detailRef" />
</template>
