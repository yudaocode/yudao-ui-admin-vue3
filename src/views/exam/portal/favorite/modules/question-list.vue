<!-- 收藏的试题列表 -->
<script lang="ts" setup>
import type {
  ExamPortalUserQuestionPageReqVO,
  ExamPortalUserQuestionRespVO
} from '@/api/exam/portal/user-question'
import type { FormInstance } from 'element-plus'

import { getPracticeBankList } from '@/api/exam/portal/practice'
import { getUserQuestionPage, updateFavorite } from '@/api/exam/portal/user-question'
import { DICT_TYPE, ExamPracticeModeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { ExamBankSelect } from '@/views/exam/bank/components'
import { ExamQuestionView } from '@/views/exam/question/components'

defineOptions({ name: 'ExamFavoriteQuestionList' })

const message = useMessage() // 消息弹窗
const router = useRouter()

const loading = ref(true) // 列表的加载中
const list = ref<ExamPortalUserQuestionRespVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总数
const queryParams = reactive<ExamPortalUserQuestionPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  favorite: true,
  bankId: undefined,
  questionType: undefined,
  keyword: undefined
}) // 查询参数
const queryFormRef = ref<FormInstance>()
const detailVisible = ref(false) // 试题弹窗是否展示
const detail = ref<ExamPortalUserQuestionRespVO>() // 试题详情
let deactivated = false // 是否离开过页面

/** 查询列表 */
async function getList() {
  loading.value = true
  try {
    const data = await getUserQuestionPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  void getList()
}

/** 重置按钮操作 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 查看试题 */
function handleDetail(row: ExamPortalUserQuestionRespVO) {
  detail.value = row
  detailVisible.value = true
}

/** 取消收藏 */
async function handleCancel(questionId: number) {
  await updateFavorite(questionId, false)
  message.success('已取消收藏')
  // 当前页只剩这一题时，返回上一页
  const pageNo = queryParams.pageNo ?? 1
  if (list.value.length === 1 && pageNo > 1) {
    queryParams.pageNo = pageNo - 1
  }
  await getList()
}

/** 收藏专项练习；题库编号为 0 表示全部收藏的试题 */
function handleStart() {
  void router.push({
    name: 'ExamPortalPracticeDetail',
    query: { id: queryParams.bankId ?? 0, mode: ExamPracticeModeEnum.FAVORITE },
    // 刷题页只使用一次；刷新页面时不再重新开始
    state: { practiceStart: 'new' }
  })
}

/** 从其它页面返回后，刷新列表 */
onActivated(() => {
  if (deactivated) {
    void getList()
  }
  deactivated = false
})
onDeactivated(() => (deactivated = true))

/** 初始化 */
onMounted(getList)
</script>

<template>
  <!-- 搜索 -->
  <ElForm ref="queryFormRef" :inline="true" :model="queryParams" label-width="68px">
    <ElFormItem label="题库" prop="bankId">
      <ExamBankSelect
        v-model="queryParams.bankId"
        :load-list="getPracticeBankList"
        class="!w-240px"
      />
    </ElFormItem>
    <ElFormItem label="题型" prop="questionType">
      <ElSelect
        v-model="queryParams.questionType"
        class="!w-240px"
        clearable
        placeholder="请选择题型"
      >
        <ElOption
          v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_QUESTION_TYPE)"
          :key="dict.value"
          :label="dict.label"
          :value="dict.value"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem label="题干" prop="keyword">
      <ElInput
        v-model="queryParams.keyword"
        class="!w-240px"
        clearable
        placeholder="请输入题干关键字"
        @keyup.enter="handleQuery"
      />
    </ElFormItem>
    <ElFormItem>
      <ElButton @click="handleQuery"><Icon class="mr-5px" icon="ep:search" />搜索</ElButton>
      <ElButton @click="handleReset"><Icon class="mr-5px" icon="ep:refresh" />重置</ElButton>
      <ElButton :disabled="total === 0" type="primary" @click="handleStart">
        {{ queryParams.bankId ? '练习本题库收藏' : '收藏专项练习' }}
      </ElButton>
    </ElFormItem>
  </ElForm>

  <!-- 列表 -->
  <ElTable v-loading="loading" :data="list">
    <ElTableColumn align="center" label="题型" width="90">
      <template #default="scope">
        <DictTag :type="DICT_TYPE.EXAM_QUESTION_TYPE" :value="scope.row.questionType" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="题干" min-width="260">
      <template #default="scope">
        <ElButton
          v-if="scope.row.stemText"
          class="!whitespace-normal text-left !leading-22px"
          link
          type="primary"
          @click="handleDetail(scope.row)"
        >
          {{ scope.row.stemText }}
        </ElButton>
        <span v-else class="text-[var(--el-text-color-secondary)]">试题已删除</span>
      </template>
    </ElTableColumn>
    <ElTableColumn label="题库" min-width="140" prop="bankName" show-overflow-tooltip />
    <ElTableColumn align="center" fixed="right" label="操作" width="160">
      <template #default="scope">
        <ElButton v-if="scope.row.stemText" link type="primary" @click="handleDetail(scope.row)">
          查看解析
        </ElButton>
        <ElButton link type="primary" @click="handleCancel(scope.row.questionId)">
          取消收藏
        </ElButton>
      </template>
    </ElTableColumn>
  </ElTable>
  <Pagination
    v-model:limit="queryParams.pageSize"
    v-model:page="queryParams.pageNo"
    :total="total"
    @pagination="getList"
  />

  <!-- 试题弹窗 -->
  <Dialog v-model="detailVisible" title="试题详情" width="700px">
    <ExamQuestionView
      v-if="detail"
      :analysis="detail.analysis"
      :options="detail.options"
      :standard-answer="detail.standardAnswer"
      :stem="detail.stem"
      :media-config="detail.mediaConfig"
      :type="detail.questionType"
    />
    <div
      v-if="detail && !detail.standardAnswer"
      class="mt-10px text-[var(--el-text-color-secondary)]"
    >
      答案与解析将在考试公布答案后可见
    </div>
  </Dialog>
</template>
