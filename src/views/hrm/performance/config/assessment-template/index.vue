<!-- 考核指标模板列表页 -->
<script lang="ts" setup>
import type {
  HrmPerformanceAssessmentTemplatePageReqVO,
  HrmPerformanceAssessmentTemplateRespVO
} from '@/api/hrm/performance/config/assessment-template'
import type { FormInstance } from 'element-plus'
import { dateTimeColumnFormatter } from '@/utils/date'
import {
  deletePerformanceAssessmentTemplate,
  deletePerformanceAssessmentTemplateList,
  getPerformanceAssessmentTemplatePage
} from '@/api/hrm/performance/config/assessment-template'

import PerformanceAssessmentTemplateForm from './modules/performance-assessment-template-form.vue'

defineOptions({ name: 'HrmPerformanceAssessmentTemplate' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const loading = ref(false) // 加载中
const total = ref(0) // 列表总数
const list = ref<HrmPerformanceAssessmentTemplateRespVO[]>([]) // 列表数据
const checkedIds = ref<number[]>([]) // 选中的编号
const queryFormRef = ref<FormInstance>() // 搜索表单 Ref
const formRef = ref<InstanceType<typeof PerformanceAssessmentTemplateForm>>() // 表单 Ref
const queryParams = reactive<HrmPerformanceAssessmentTemplatePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: ''
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPerformanceAssessmentTemplatePage(queryParams)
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

/** 新增或编辑考核模板 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除考核模板 */
async function handleDelete(id?: number) {
  if (!id) {
    return
  }
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deletePerformanceAssessmentTemplate(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 处理表格多选 */
function handleRowCheckboxChange(rows: HrmPerformanceAssessmentTemplateRespVO[]) {
  checkedIds.value = rows.map((row) => row.id).filter((id): id is number => !!id)
}

/** 批量删除考核模板 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deletePerformanceAssessmentTemplateList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【绩效】绩效模板、绩效计划"
    url="https://doc.iocoder.cn/hrm/performance/template-plan/"
  />

  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="76px"
    >
      <ElFormItem label="模板名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          clearable
          class="!w-220px"
          placeholder="请输入模板名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['hrm:performance:assessment-template:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          v-hasPermi="['hrm:performance:assessment-template:delete']"
          :disabled="!checkedIds.length"
          plain
          type="danger"
          @click="handleDeleteBatch"
        >
          <Icon icon="ep:delete" class="mr-5px" />批量删除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <ContentWrap>
    <ElTable v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <ElTableColumn type="selection" width="50" />
      <ElTableColumn label="模板名称" prop="name" min-width="180" show-overflow-tooltip />
      <ElTableColumn label="描述" prop="illustrate" min-width="200" show-overflow-tooltip />
      <ElTableColumn label="考核维度" align="center" prop="dimensionCount" width="100" />
      <ElTableColumn label="考核指标" align="center" prop="quotaCount" width="100" />
      <ElTableColumn label="总分" align="center" prop="upperLimitScore" width="90" />
      <ElTableColumn label="创建人" align="center" prop="creatorName" width="120" />
      <ElTableColumn
        label="最近更新时间"
        align="center"
        prop="updateTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="140" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['hrm:performance:assessment-template:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['hrm:performance:assessment-template:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <PerformanceAssessmentTemplateForm ref="formRef" @success="handleRefresh" />
</template>
