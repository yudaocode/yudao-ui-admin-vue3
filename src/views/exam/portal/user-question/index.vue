<!-- 我的题本：错题本、我的收藏 -->
<script lang="ts" setup>
import type {
  ExamPortalUserQuestionPageReqVO,
  ExamPortalUserQuestionRespVO
} from '@/api/exam/portal/user-question'
import type { FormInstance } from 'element-plus'

import { getPracticeBankList } from '@/api/exam/portal/practice'
import {
  getUserQuestionPage,
  removeWrongQuestion,
  updateFavorite
} from '@/api/exam/portal/user-question'
import { DICT_TYPE, ExamPracticeModeEnum, ExamUserQuestionWrongOptions } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { ExamBankSelect } from '@/views/exam/bank/components'
import { ExamQuestionView } from '@/views/exam/question/components'

defineOptions({ name: 'ExamPortalUserQuestion' })

const message = useMessage() // 消息弹窗
const router = useRouter()

const loading = ref(true) // 列表的加载中
const list = ref<ExamPortalUserQuestionRespVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总数
const isWrong = ref(true) // 是否查看错题本；否则查看我的收藏
const queryParams = reactive<ExamPortalUserQuestionPageReqVO>({
  pageNo: 1,
  pageSize: 10,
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
    const data = await getUserQuestionPage({
      ...queryParams,
      wrong: isWrong.value || undefined,
      favorite: !isWrong.value || undefined
    })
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
  isWrong.value = true
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 查看试题 */
function handleDetail(row: ExamPortalUserQuestionRespVO) {
  detail.value = row
  detailVisible.value = true
}

/** 收藏、取消收藏 */
async function handleFavorite(row: ExamPortalUserQuestionRespVO) {
  await updateFavorite(row.questionId, !row.favorite)
  message.success(row.favorite ? '已取消收藏' : '已收藏')
  await getList()
}

/** 移出错题 */
async function handleRemove(questionId: number) {
  try {
    // 二次确认
    await message.confirm('是否把这道题移出错题本？收藏会保留。')
  } catch {
    return
  }
  await removeWrongQuestion(questionId)
  message.success('已移出错题本')
  await getList()
}

/** 错题重练、收藏专项练习；题库编号为 0 表示全部错题、全部收藏的试题 */
function handleStart() {
  void router.push({
    name: 'ExamPortalPracticeDetail',
    query: {
      id: queryParams.bankId ?? 0,
      mode: isWrong.value ? ExamPracticeModeEnum.WRONG : ExamPracticeModeEnum.FAVORITE
    },
    // 刷题页只使用一次；刷新页面时不再重新开始
    state: { practiceStart: 'new' }
  })
}

/** 刷题返回后，刷新列表 */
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
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="类型">
        <ElRadioGroup v-model="isWrong" @change="handleQuery">
          <ElRadioButton
            v-for="item in ExamUserQuestionWrongOptions"
            :key="String(item.value)"
            :value="item.value"
          >
            {{ item.label }}
          </ElRadioButton>
        </ElRadioGroup>
      </ElFormItem>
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
        <ElButton v-if="isWrong" :disabled="total === 0" plain type="danger" @click="handleStart">
          {{ queryParams.bankId ? '重练本题库错题' : '重练全部错题' }}
        </ElButton>
        <ElButton v-else :disabled="total === 0" type="primary" @click="handleStart">
          {{ queryParams.bankId ? '练习本题库收藏' : '收藏专项练习' }}
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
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
      <ElTableColumn v-if="isWrong" align="center" label="答错次数" prop="wrongCount" width="90" />
      <ElTableColumn v-if="isWrong" align="center" label="连对" width="80">
        <template #default="scope">
          {{ scope.row.rightStreak }} / {{ scope.row.wrongRemoveStreak }}
        </template>
      </ElTableColumn>
      <ElTableColumn
        v-if="isWrong"
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="最近答错"
        prop="lastWrongTime"
        width="180"
      />
      <ElTableColumn align="center" fixed="right" label="操作" width="150">
        <template #default="scope">
          <ElButton
            v-if="scope.row.stemText || scope.row.favorite"
            link
            type="primary"
            @click="handleFavorite(scope.row)"
          >
            {{ scope.row.favorite ? '取消收藏' : '收藏' }}
          </ElButton>
          <ElButton
            v-if="scope.row.wrong"
            link
            type="danger"
            @click="handleRemove(scope.row.questionId)"
          >
            移出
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
  </ContentWrap>

  <!-- 试题弹窗 -->
  <Dialog v-model="detailVisible" title="试题详情" width="700px">
    <ExamQuestionView
      v-if="detail"
      :analysis="detail.analysis"
      :standard-answer="detail.standardAnswer"
      :options="detail.options"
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
