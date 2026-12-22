<!-- 领用申请列表页 -->
<script setup lang="ts">
import type { OaSupplyApplyRespVO } from '@/api/oa/supply/apply'
import type { FormInstance } from 'element-plus'
import {
  cancelSupplyApply,
  deleteSupplyApply,
  getSupplyApplyPage,
  submitSupplyApply
} from '@/api/oa/supply/apply'
import { getIntDictOptions } from '@/utils/dict'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DeptSelect } from '@/views/system/dept/components'

import OaSupplyApplyForm from './modules/oa-supply-apply-form.vue'
import OaSupplyApplyDetail from './modules/oa-supply-apply-detail.vue'

defineOptions({ name: 'OaSupplyApply' })

const message = useMessage()
const { t } = useI18n()
const router = useRouter()
const loading = ref(true)
const list = ref<OaSupplyApplyRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  status: undefined,
  deptId: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof OaSupplyApplyForm>>()
const detailRef = ref<InstanceType<typeof OaSupplyApplyDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSupplyApplyPage(queryParams)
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

/** 新增或编辑领用申请 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 查看领用申请详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 删除领用申请 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deleteSupplyApply(id)
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 提交按钮操作 */
async function handleSubmit(id: number) {
  try {
    await message.confirm('确定提交该领用申请吗？')
  } catch {
    return
  }
  await submitSupplyApply(id)
  message.success('提交成功')
  await handleRefresh()
}

/** 取消按钮操作 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确定取消该领用申请吗？')
  } catch {
    return
  }
  await cancelSupplyApply(id)
  message.success('取消成功')
  await handleRefresh()
}

/** 查看审批进度 */
function handleProcessDetail(id: string) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: { id }
  })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【行政】办公用品、用印管理"
    url="https://doc.iocoder.cn/oa/administration/supply-seal/"
  />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :model="queryParams"
      :inline="true"
      label-width="80px"
      class="-mb-15px"
    >
      <ElFormItem label="单据编号" prop="no">
        <ElInput
          v-model="queryParams.no"
          placeholder="请输入单据编号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="单据状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择单据状态"
          clearable
          class="!w-240px"
        >
          <ElOption label="未提交" :value="-1" />
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="申请部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" placeholder="请选择申请部门" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          range-separator="至"
          value-format="YYYY-MM-DD HH:mm:ss"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
        <ElButton
          v-hasPermi="['oa:supply-apply:create']"
          type="primary"
          plain
          @click="handleForm('create')"
        >
          <Icon icon="ep:plus" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>
  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="单据编号" min-width="210">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.no }}</ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="单据状态" width="120">
        <template #default="{ row }">
          <ElTag v-if="row.status === BpmProcessInstanceStatus.NOT_START" type="info">
            未提交
          </ElTag>
          <DictTag v-else :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="申请事由" prop="reason" min-width="200" show-overflow-tooltip />
      <ElTableColumn label="申请人" prop="creatorName" min-width="100" />
      <ElTableColumn label="申请部门" prop="deptName" min-width="120" />
      <ElTableColumn
        label="创建时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="操作" fixed="right" width="175">
        <template #default="{ row }">
          <template v-if="[-1, 3, 4].includes(row.status)">
            <ElButton
              v-hasPermi="['oa:supply-apply:update']"
              link
              type="primary"
              @click="handleForm('update', row.id)"
            >
              修改
            </ElButton>
            <ElButton
              v-hasPermi="['oa:supply-apply:create']"
              link
              type="primary"
              @click="handleSubmit(row.id)"
            >
              提交
            </ElButton>
            <ElButton
              v-hasPermi="['oa:supply-apply:delete']"
              link
              type="danger"
              @click="handleDelete(row.id)"
            >
              删除
            </ElButton>
          </template>
          <ElButton
            v-if="row.processInstanceId"
            link
            type="primary"
            @click="handleProcessDetail(row.processInstanceId)"
          >
            进度
          </ElButton>
          <ElButton
            v-if="row.status === BpmProcessInstanceStatus.RUNNING"
            v-hasPermi="['oa:supply-apply:update']"
            link
            type="danger"
            @click="handleCancel(row.id)"
          >
            取消
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
  <!-- 表单与详情 -->
  <OaSupplyApplyForm ref="formRef" @success="handleRefresh" />
  <OaSupplyApplyDetail ref="detailRef" />
</template>
