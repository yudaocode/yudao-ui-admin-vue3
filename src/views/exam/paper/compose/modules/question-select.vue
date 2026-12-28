<!-- 从题库挑题的弹窗：已在试卷中的试题不能重复选择 -->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type { ExamQuestionPageReqVO, ExamQuestionRespVO } from '@/api/exam/question'

import { getQuestionPage } from '@/api/exam/question'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { ExamBankSelect } from '@/views/exam/bank/components'

defineOptions({ name: 'ExamPaperQuestionSelect' })
const emit = defineEmits<{ confirm: [questions: ExamQuestionRespVO[]] }>()

const dialogVisible = ref(false)
const loading = ref(false)
const total = ref(0)
const list = ref<ExamQuestionRespVO[]>([])
const queryParams = reactive<ExamQuestionPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  bankId: undefined,
  stem: undefined,
  type: undefined,
  difficulty: undefined,
  status: CommonStatusEnum.ENABLE
})
const existIds = ref<number[]>([]) // 已在试卷中的试题编号
const checkedRows = ref<ExamQuestionRespVO[]>([])
const tableRef = ref<TableInstance>()

/** 打开弹窗 */
async function open(ids: number[]) {
  existIds.value = ids
  checkedRows.value = []
  tableRef.value?.clearSelection()
  dialogVisible.value = true
  await handleQuery()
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

/** 是否可以选择 */
function isSelectable(row: ExamQuestionRespVO) {
  return !existIds.value.includes(row.id)
}

/** 确认选择 */
function handleConfirm() {
  emit('confirm', checkedRows.value)
  dialogVisible.value = false
}

/** 供父组件打开挑题弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="从题库挑题" width="960">
    <!-- 搜索 -->
    <ContentWrap>
      <ElForm
        class="-mb-15px"
        :model="queryParams"
        :inline="true"
        label-width="68px"
        @submit.prevent
      >
        <ElFormItem label="题库">
          <ExamBankSelect v-model="queryParams.bankId" class="!w-240px" @change="handleQuery" />
        </ElFormItem>
        <ElFormItem label="题型">
          <ElSelect
            v-model="queryParams.type"
            clearable
            placeholder="请选择题型"
            class="!w-240px"
            @change="handleQuery"
          >
            <ElOption
              v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_QUESTION_TYPE)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="难度">
          <ElSelect
            v-model="queryParams.difficulty"
            clearable
            placeholder="请选择难度"
            class="!w-240px"
            @change="handleQuery"
          >
            <ElOption
              v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_QUESTION_DIFFICULTY)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="题干">
          <ElInput
            v-model="queryParams.stem"
            clearable
            placeholder="请输入题干关键字"
            class="!w-240px"
            @change="handleQuery"
          />
        </ElFormItem>
      </ElForm>
    </ContentWrap>
    <!-- 列表 -->
    <ContentWrap>
      <ElTable
        ref="tableRef"
        v-loading="loading"
        :data="list"
        row-key="id"
        @selection-change="checkedRows = $event"
      >
        <ElTableColumn type="selection" width="45" reserve-selection :selectable="isSelectable" />
        <ElTableColumn label="题干" min-width="300" show-overflow-tooltip>
          <template #default="scope">
            <ElTag v-if="!isSelectable(scope.row)" class="mr-6px" size="small" type="info">
              已选
            </ElTag>
            {{ scope.row.stemText }}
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
        <ElTableColumn label="分值" align="center" prop="defaultScore" width="70" />
      </ElTable>
      <!-- 分页 -->
      <Pagination
        v-model:page="queryParams.pageNo"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </ContentWrap>
    <template #footer>
      <ElButton :disabled="checkedRows.length === 0" type="primary" @click="handleConfirm">
        添加 {{ checkedRows.length }} 题
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
