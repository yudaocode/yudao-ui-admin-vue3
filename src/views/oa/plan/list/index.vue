<!-- 工作计划列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'
import type { OaPlanRespVO } from '@/api/oa/plan'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { deletePlan, getPlanPage } from '@/api/oa/plan'
import { dateTimeColumnFormatter } from '@/utils/date'

import OaPlanForm from './modules/oa-plan-form.vue'

defineOptions({ name: 'OaPlanList' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗
const loading = ref(true) // 列表加载中
const list = ref<OaPlanRespVO[]>([]) // 工作计划列表
const total = ref(0) // 列表总数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  title: undefined,
  label: undefined,
  type: undefined,
  status: undefined,
  createTime: undefined
}) // 查询参数
const queryFormRef = ref<FormInstance>() // 搜索表单 Ref
const formRef = ref<InstanceType<typeof OaPlanForm>>() // 工作计划表单 Ref

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPlanPage(queryParams)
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

/** 新增或编辑工作计划 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除工作计划 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deletePlan(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【协作】日程、任务、计划与汇报"
    url="https://doc.iocoder.cn/oa/collaboration/work/"
  />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="计划标题" prop="title">
        <ElInput
          v-model="queryParams.title"
          clearable
          class="!w-240px"
          placeholder="请输入计划标题"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="计划标签" prop="label">
        <ElInput
          v-model="queryParams.label"
          clearable
          class="!w-240px"
          placeholder="请输入计划标签"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="计划类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择计划类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="item in getIntDictOptions(DICT_TYPE.OA_PLAN_TYPE)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="计划状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择计划状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="item in getIntDictOptions(DICT_TYPE.OA_PLAN_STATUS)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="发布时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
        <ElButton type="primary" plain v-hasPermi="['oa:plan:create']" @click="handleForm()">
          <Icon icon="ep:plus" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 工作计划列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="计划标题" prop="title" min-width="180" show-overflow-tooltip />
      <ElTableColumn label="标签" prop="label" width="120" show-overflow-tooltip />
      <ElTableColumn label="类型" prop="type" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.OA_PLAN_TYPE" :value="scope.row.type ?? ''" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" prop="status" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.OA_PLAN_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="开始时间"
        prop="startTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn
        label="结束时间"
        prop="endTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn
        label="发布时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="发布人" prop="userName" width="110" />
      <ElTableColumn label="部门" prop="deptName" width="120" />
      <ElTableColumn label="点评" min-width="180">
        <template #default="scope">
          <div class="whitespace-pre-line">{{ scope.row.comment }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="附件" width="80" align="center">
        <template #default="scope">
          <span v-if="scope.row.fileUrls?.length">{{ scope.row.fileUrls.length }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" width="140" fixed="right">
        <template #default="scope">
          <ElButton
            type="primary"
            link
            v-hasPermi="['oa:plan:update']"
            @click="handleForm(scope.row.id)"
          >
            修改
          </ElButton>
          <ElButton
            type="danger"
            link
            v-hasPermi="['oa:plan:delete']"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </ElButton>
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
  <!-- 工作计划表单 -->
  <OaPlanForm ref="formRef" @success="handleRefresh" />
</template>
