<!-- 手动颁证：选择已及格、没有证书的考生 -->
<script lang="ts" setup>
import type {
  ExamCertificatePendingUserPageReqVO,
  ExamCertificatePendingUserRespVO
} from '@/api/exam/certificate/record'
import type { ExamExaminationRespVO } from '@/api/exam/examination'

import { getPendingUserPage, issueCertificateList } from '@/api/exam/certificate/record'

defineOptions({ name: 'ExamCertificateIssueForm' })

defineProps<{
  exams: ExamExaminationRespVO[] // 考试列表
}>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const total = ref(0)
const list = ref<ExamCertificatePendingUserRespVO[]>([])
const checkedIds = ref<number[]>([])
const queryParams = reactive<Partial<ExamCertificatePendingUserPageReqVO> & PageParam>({
  pageNo: 1,
  pageSize: 10,
  examinationId: undefined,
  nickname: undefined
})

/** 打开弹窗 */
function open() {
  Object.assign(queryParams, { pageNo: 1, examinationId: undefined, nickname: undefined })
  list.value = []
  total.value = 0
  checkedIds.value = []
  dialogVisible.value = true
}

/** 刷新列表 */
async function handleRefresh() {
  checkedIds.value = []
  if (!queryParams.examinationId) {
    list.value = []
    total.value = 0
    return
  }
  loading.value = true
  try {
    const data = await getPendingUserPage(queryParams as ExamCertificatePendingUserPageReqVO)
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

/** 颁发证书 */
async function submitForm() {
  if (!queryParams.examinationId || checkedIds.value.length === 0) {
    return
  }
  loading.value = true
  try {
    const data = await issueCertificateList({
      examinationId: queryParams.examinationId!,
      userIds: checkedIds.value
    })
    if (data.failures.length > 0) {
      message.alertWarning(`颁发 ${data.successCount} 张，失败：${data.failures.join('；')}`)
    } else {
      message.success(`颁发 ${data.successCount} 张，跳过 ${data.skipCount} 张`)
    }
    // 发送操作成功的事件
    emit('success')
    await handleRefresh()
  } finally {
    loading.value = false
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="手动颁证" width="820">
    <!-- 搜索 -->
    <ContentWrap>
      <ElForm
        class="-mb-15px"
        :inline="true"
        :model="queryParams"
        label-width="68px"
        @submit.prevent
      >
        <ElFormItem label="考试">
          <ElSelect
            v-model="queryParams.examinationId"
            class="!w-240px"
            filterable
            placeholder="请选择考试"
            @change="handleQuery"
          >
            <ElOption
              v-for="item in exams.filter((exam) => exam.certificateTemplateId)"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="姓名">
          <ElInput
            v-model="queryParams.nickname"
            class="!w-240px"
            clearable
            placeholder="请输入姓名"
            @change="handleQuery"
          />
        </ElFormItem>
      </ElForm>
    </ContentWrap>
    <!-- 列表 -->
    <ContentWrap>
      <ElTable
        v-loading="loading"
        :data="list"
        :empty-text="queryParams.examinationId ? '没有已及格且未持证的考生' : '请先选择考试'"
        row-key="userId"
        @selection-change="
          (rows: ExamCertificatePendingUserRespVO[]) => (checkedIds = rows.map((row) => row.userId))
        "
      >
        <ElTableColumn type="selection" width="45" />
        <ElTableColumn label="姓名" prop="nickname" />
        <ElTableColumn label="部门" prop="deptName" />
        <ElTableColumn align="center" label="成绩" prop="finalScore" width="100" />
      </ElTable>
      <!-- 分页 -->
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </ContentWrap>
    <template #footer>
      <ElButton
        :disabled="loading || !queryParams.examinationId || checkedIds.length === 0"
        type="primary"
        @click="submitForm"
      >
        颁发 {{ checkedIds.length }} 张
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
