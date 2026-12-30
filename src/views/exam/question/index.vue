<!-- 试题管理页 -->
<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'

import type { ExamBankRespVO } from '@/api/exam/bank'
import type { ExamQuestionPageReqVO, ExamQuestionRespVO } from '@/api/exam/question'

import {
  deleteQuestion,
  exportQuestion,
  getQuestionPage,
  updateQuestionStatusList
} from '@/api/exam/question'
import { parseId } from '@/utils'
import { CommonStatusEnum, DICT_TYPE, ExamCategoryTypeEnum } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { ExamBankTree } from '@/views/exam/bank/components'
import { ExamCategorySelect } from '@/views/exam/category/components'

import QuestionDetail from './modules/detail.vue'
import QuestionExcelImport from './modules/excel-import.vue'
import QuestionForm from './modules/form.vue'
import QuestionMoveForm from './modules/move-form.vue'
import QuestionTextImport from './modules/text-import.vue'

defineOptions({ name: 'ExamQuestion' })

const route = useRoute()
const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<ExamQuestionRespVO[]>([])
const queryParams = reactive<ExamQuestionPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  bankId: undefined,
  stem: undefined,
  type: undefined,
  difficulty: undefined,
  knowledgeId: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const statusLoading = ref(false) // 批量启用、停用的加载中
const checkedIds = ref<number[]>([])
const tableRef = ref<TableInstance>()

const bank = ref<ExamBankRespVO>() // 左侧选中的题库
const enableBankId = computed(() =>
  bank.value?.status === CommonStatusEnum.ENABLE ? bank.value.id : undefined
) // 新增、导入时带入的题库：左侧选中的题库已停用时不带入

const formRef = ref<InstanceType<typeof QuestionForm>>()
const detailRef = ref<InstanceType<typeof QuestionDetail>>()
const moveFormRef = ref<InstanceType<typeof QuestionMoveForm>>()
const textImportRef = ref<InstanceType<typeof QuestionTextImport>>()
const excelImportRef = ref<InstanceType<typeof QuestionExcelImport>>()

/**
 * 按路由设置题库编号
 *
 * @returns 是否合法；带了无法解析的编号时提示，避免误查全部题库的试题
 */
function setBankIdByRoute(value: unknown) {
  const bankId = parseId(value)
  if (bankId === undefined && value !== undefined && value !== null && value !== '') {
    message.error('题库编号不正确')
    return false
  }
  queryParams.bankId = bankId
  return true
}

/** 查询列表 */
async function getList() {
  loading.value = true
  try {
    const data = await getQuestionPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await getList()
}

/** 重置搜索条件 */
async function resetQuery() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑试题 */
function handleForm(id?: number) {
  return formRef.value?.open(id, enableBankId.value)
}

/** 查看试题 */
function handleDetail(id: number) {
  return detailRef.value?.open(id)
}

/** 删除试题 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteQuestion(id)
  message.success('删除成功')
  // 刷新列表
  await getList()
}

/** 记录勾选的试题编号 */
function handleRowCheckboxChange(rows: ExamQuestionRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量启用、停用试题 */
async function handleStatusBatch(status: number) {
  const text = status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm(`确认要${text}选中的 ${checkedIds.value.length} 道试题吗？`)
  } catch {
    return
  }
  statusLoading.value = true
  try {
    // 发起修改
    await updateQuestionStatusList({ ids: checkedIds.value, status })
    message.success('操作成功')
    // 清空勾选，并刷新列表
    checkedIds.value = []
    tableRef.value?.clearSelection()
    await getList()
  } finally {
    statusLoading.value = false
  }
}

/** 导出试题 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportQuestion(queryParams)
    download.excel(data, '试题列表.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 页面已缓存时，从题库页再次跳转进来，需要切换到对应的题库 */
watch(
  () => route.query.bankId,
  async (value) => {
    if (route.name !== 'ExamQuestion' || value === undefined || !setBankIdByRoute(value)) {
      return
    }
    await handleQuery()
  }
)

/** 初始化 */
onMounted(async () => {
  if (!setBankIdByRoute(route.query.bankId)) {
    loading.value = false
    return
  }
  await handleQuery()
})
</script>

<template>
  <ElRow :gutter="16">
    <!-- 左侧题库 -->
    <ElCol :span="5" :xs="24">
      <ContentWrap>
        <ExamBankTree v-model="queryParams.bankId" v-model:bank="bank" @change="handleQuery" />
      </ContentWrap>
    </ElCol>
    <ElCol :span="19" :xs="24">
      <!-- 搜索 -->
      <ContentWrap>
        <ElForm
          ref="queryFormRef"
          class="-mb-15px"
          :model="queryParams"
          :inline="true"
          label-width="68px"
        >
          <ElFormItem label="题干" prop="stem">
            <ElInput
              v-model="queryParams.stem"
              placeholder="请输入题干关键字"
              clearable
              class="!w-240px"
              @keyup.enter="handleQuery"
            />
          </ElFormItem>
          <ElFormItem label="题型" prop="type">
            <ElSelect
              v-model="queryParams.type"
              placeholder="请选择题型"
              clearable
              class="!w-240px"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_QUESTION_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="难度" prop="difficulty">
            <ElSelect
              v-model="queryParams.difficulty"
              placeholder="请选择难度"
              clearable
              class="!w-240px"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_QUESTION_DIFFICULTY)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="知识点" prop="knowledgeId">
            <ExamCategorySelect
              v-model="queryParams.knowledgeId"
              :type="ExamCategoryTypeEnum.KNOWLEDGE"
              :clear-to-zero="false"
              placeholder="请选择知识点"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem label="状态" prop="status">
            <ElSelect
              v-model="queryParams.status"
              placeholder="请选择状态"
              clearable
              class="!w-240px"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem>
            <ElButton @click="handleQuery">
              <Icon icon="ep:search" class="mr-5px" />
              搜索
            </ElButton>
            <ElButton @click="resetQuery">
              <Icon icon="ep:refresh" class="mr-5px" />
              重置
            </ElButton>
          </ElFormItem>
        </ElForm>
        <div class="mt-5px flex flex-wrap gap-y-10px">
          <ElButton
            v-hasPermi="['exam:question:create']"
            type="primary"
            plain
            @click="handleForm()"
          >
            <Icon icon="ep:plus" class="mr-5px" />
            新增
          </ElButton>
          <ElButton
            v-hasPermi="['exam:question:import']"
            type="primary"
            plain
            @click="textImportRef?.open(enableBankId)"
          >
            <Icon icon="ep:edit" class="mr-5px" />
            极速录题
          </ElButton>
          <ElButton
            v-hasPermi="['exam:question:import']"
            type="warning"
            plain
            @click="excelImportRef?.open(enableBankId)"
          >
            <Icon icon="ep:upload" class="mr-5px" />
            Excel 导入
          </ElButton>
          <ElButton
            v-hasPermi="['exam:question:export']"
            type="success"
            plain
            :loading="exportLoading"
            @click="handleExport"
          >
            <Icon icon="ep:download" class="mr-5px" />
            导出
          </ElButton>
          <ElButton
            v-hasPermi="['exam:question:update']"
            plain
            :disabled="checkedIds.length === 0"
            :loading="statusLoading"
            @click="handleStatusBatch(CommonStatusEnum.ENABLE)"
          >
            批量启用
          </ElButton>
          <ElButton
            v-hasPermi="['exam:question:update']"
            plain
            :disabled="checkedIds.length === 0"
            :loading="statusLoading"
            @click="handleStatusBatch(CommonStatusEnum.DISABLE)"
          >
            批量停用
          </ElButton>
          <ElButton
            v-hasPermi="['exam:question:update']"
            plain
            :disabled="checkedIds.length === 0"
            @click="moveFormRef?.open(checkedIds)"
          >
            移动题库
          </ElButton>
        </div>
      </ContentWrap>

      <!-- 列表 -->
      <ContentWrap>
        <ElTable
          ref="tableRef"
          v-loading="loading"
          :data="list"
          @selection-change="handleRowCheckboxChange"
        >
          <ElTableColumn type="selection" width="45" />
          <ElTableColumn label="题干" min-width="280" show-overflow-tooltip>
            <template #default="scope">
              <!-- 放在题干前面，避免题干过长时被省略 -->
              <ElTag v-if="scope.row.mediaConfig?.audioUrl" class="mr-6px" size="small">音频</ElTag>
              <ElTag
                v-if="scope.row.mediaConfig?.videoUrl"
                class="mr-6px"
                size="small"
                type="success"
              >
                视频
              </ElTag>
              <ElButton link type="primary" @click="handleDetail(scope.row.id)">
                {{ scope.row.stemText }}
              </ElButton>
            </template>
          </ElTableColumn>
          <ElTableColumn label="题型" align="center" width="90">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.EXAM_QUESTION_TYPE" :value="scope.row.type" />
            </template>
          </ElTableColumn>
          <ElTableColumn label="难度" align="center" width="80">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.EXAM_QUESTION_DIFFICULTY" :value="scope.row.difficulty" />
            </template>
          </ElTableColumn>
          <ElTableColumn
            label="题库"
            align="center"
            prop="bankName"
            width="150"
            show-overflow-tooltip
          />
          <ElTableColumn label="知识点" align="center" prop="knowledgeName" width="110" />
          <ElTableColumn label="默认分值" align="center" prop="defaultScore" width="90" />
          <ElTableColumn label="状态" align="center" width="80">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
            </template>
          </ElTableColumn>
          <ElTableColumn
            label="创建时间"
            align="center"
            prop="createTime"
            width="180"
            :formatter="dateTimeColumnFormatter"
          />
          <ElTableColumn label="操作" align="center" width="120" fixed="right">
            <template #default="scope">
              <ElButton
                v-hasPermi="['exam:question:update']"
                link
                type="primary"
                @click="handleForm(scope.row.id)"
              >
                编辑
              </ElButton>
              <ElButton
                v-hasPermi="['exam:question:delete']"
                link
                type="danger"
                @click="handleDelete(scope.row.id)"
              >
                删除
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
        <!-- 分页 -->
        <Pagination
          v-model:page="queryParams.pageNo"
          v-model:limit="queryParams.pageSize"
          :total="total"
          @pagination="getList"
        />
      </ContentWrap>
    </ElCol>
  </ElRow>

  <!-- 表单弹窗 -->
  <QuestionForm ref="formRef" @success="getList" />
  <!-- 详情弹窗 -->
  <QuestionDetail ref="detailRef" />
  <!-- 移动题库弹窗 -->
  <QuestionMoveForm ref="moveFormRef" @success="getList" />
  <!-- 极速录题弹窗 -->
  <QuestionTextImport ref="textImportRef" @success="getList" />
  <!-- Excel 导入弹窗 -->
  <QuestionExcelImport ref="excelImportRef" @success="getList" />
</template>
