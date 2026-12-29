<!-- 证书记录页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ExamCertificatePageReqVO, ExamCertificateRespVO } from '@/api/exam/certificate/record'
import type { ExamExaminationRespVO } from '@/api/exam/examination'

import {
  downloadCertificatePdf,
  downloadCertificateZip,
  exportCertificateExcel,
  getCertificatePage,
  reissueCertificate,
  revokeCertificate
} from '@/api/exam/certificate/record'
import { getSimpleExamList } from '@/api/exam/examination'
import { DICT_TYPE, ExamCertificateStatusEnum } from '@/utils/constants'
import { dateTimeColumnFormatter, DEFAULT_TIME_RANGE, formatDate } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { ExamCertificateDetail } from '@/views/exam/certificate/components'
import { DeptSelect } from '@/views/system/dept/components'

import IssueForm from './modules/issue-form.vue'

defineOptions({ name: 'ExamCertificate' })

const message = useMessage()

const loading = ref(true)
const exportLoading = ref(false)
const zipLoading = ref(false)
const total = ref(0)
const list = ref<ExamCertificateRespVO[]>([])
const exams = ref<ExamExaminationRespVO[]>([])
const queryParams = reactive<ExamCertificatePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  certificateNo: undefined,
  userName: undefined,
  deptId: undefined,
  examinationId: undefined,
  status: undefined,
  issueTime: undefined,
  expireTime: undefined
})
const queryFormRef = ref<FormInstance>()
const issueFormRef = ref<InstanceType<typeof IssueForm>>()
const detailRef = ref<InstanceType<typeof ExamCertificateDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCertificatePage(queryParams)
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

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 是否已过期；永久有效的证书不会过期 */
function isExpired(row: ExamCertificateRespVO) {
  return (
    row.status === ExamCertificateStatusEnum.VALID &&
    !!row.expireTime &&
    new Date(row.expireTime).getTime() < Date.now()
  )
}

/** 下载 PDF */
async function handleDownload(row: ExamCertificateRespVO) {
  const data = await downloadCertificatePdf(row.id)
  download.pdf(data, `${row.userName}_${row.certificateNo}.pdf`)
}

/** 打包下载；按考试与部门筛选 */
async function handleDownloadZip() {
  if (!queryParams.examinationId) {
    message.warning('请先选择考试')
    return
  }
  zipLoading.value = true
  try {
    const data = await downloadCertificateZip(queryParams.examinationId, queryParams.deptId)
    download.zip(data, '证书.zip')
  } finally {
    zipLoading.value = false
  }
}

/** 吊销证书 */
async function handleRevoke(row: ExamCertificateRespVO) {
  let reason = ''
  try {
    const result = await message.prompt(
      `吊销后，「${row.userName}」不能再下载该证书。请输入吊销原因`,
      '吊销证书'
    )
    reason = result.value?.trim() ?? ''
  } catch {
    return
  }
  if (!reason) {
    message.warning('吊销原因不能为空')
    return
  }
  if (reason.length > 255) {
    message.warning('吊销原因长度不能超过 255 个字符')
    return
  }
  // 发起吊销
  await revokeCertificate({ id: row.id, reason })
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
}

/** 补发证书 */
async function handleReissue(row: ExamCertificateRespVO) {
  try {
    await message.confirm(
      `补发后编号不变，按「${row.userName}」当前的成绩与考试的证书模板重新颁发，有效期重新起算，确认补发吗？`
    )
  } catch {
    return
  }
  // 发起补发
  await reissueCertificate(row.id)
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
}

/** 导出证书 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportCertificateExcel(queryParams)
    download.excel(data, '证书记录.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await handleQuery()
  exams.value = await getSimpleExamList()
})
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="证书编号" prop="certificateNo">
        <ElInput
          v-model="queryParams.certificateNo"
          class="!w-240px"
          clearable
          placeholder="请输入证书编号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="持证人" prop="userName">
        <ElInput
          v-model="queryParams.userName"
          class="!w-240px"
          clearable
          placeholder="请输入持证人"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="考试" prop="examinationId">
        <ElSelect
          v-model="queryParams.examinationId"
          class="!w-240px"
          clearable
          filterable
          placeholder="请选择考试"
        >
          <ElOption v-for="item in exams" :key="item.id" :label="item.name" :value="item.id" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" class="!w-240px" clearable placeholder="请选择状态">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_CERTIFICATE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="颁发时间" prop="issueTime">
        <ElDatePicker
          v-model="queryParams.issueTime"
          :default-time="DEFAULT_TIME_RANGE"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </ElFormItem>
      <ElFormItem label="到期时间" prop="expireTime">
        <ElDatePicker
          v-model="queryParams.expireTime"
          :default-time="DEFAULT_TIME_RANGE"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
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
        <ElButton
          v-hasPermi="['exam:certificate:issue']"
          plain
          type="primary"
          @click="issueFormRef?.open()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          颁证
        </ElButton>
        <ElButton
          v-hasPermi="['exam:certificate:download']"
          :loading="zipLoading"
          plain
          type="success"
          @click="handleDownloadZip"
        >
          打包下载
        </ElButton>
        <ElButton
          v-hasPermi="['exam:certificate:export']"
          :loading="exportLoading"
          plain
          type="success"
          @click="handleExport"
        >
          <Icon class="mr-5px" icon="ep:download" />
          导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="证书编号" min-width="200">
        <template #default="scope">
          <ElButton link type="primary" @click="detailRef?.open(scope.row)">
            {{ scope.row.certificateNo }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="持证人" align="center" min-width="130">
        <template #default="scope">
          {{ scope.row.userName }}
          <div class="text-12px text-[var(--el-text-color-secondary)]">
            {{ scope.row.deptName }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="考试" min-width="180" prop="examName" show-overflow-tooltip />
      <ElTableColumn label="成绩" align="center" prop="finalScore" width="80" />
      <ElTableColumn label="颁发方式" align="center" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.EXAM_CERTIFICATE_ISSUE_TYPE" :value="scope.row.issueType" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="颁发时间"
        align="center"
        prop="issueTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="到期日期" align="center" width="120">
        <template #default="scope">
          {{ formatDate(scope.row.expireTime, 'YYYY-MM-DD', '永久有效') }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" align="center" width="150">
        <template #default="scope">
          <ElTag v-if="isExpired(scope.row)" type="info">已过期</ElTag>
          <DictTag v-else :type="DICT_TYPE.EXAM_CERTIFICATE_STATUS" :value="scope.row.status" />
          <div
            v-if="scope.row.status === ExamCertificateStatusEnum.REVOKED"
            class="text-12px text-[var(--el-text-color-secondary)]"
          >
            {{ scope.row.revokeReason }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="150" fixed="right">
        <template #default="scope">
          <template v-if="scope.row.status === ExamCertificateStatusEnum.VALID">
            <ElButton
              v-hasPermi="['exam:certificate:download']"
              link
              type="primary"
              @click="handleDownload(scope.row)"
            >
              下载
            </ElButton>
            <ElButton
              v-hasPermi="['exam:certificate:revoke']"
              link
              type="danger"
              @click="handleRevoke(scope.row)"
            >
              吊销
            </ElButton>
          </template>
          <ElButton
            v-else
            v-hasPermi="['exam:certificate:issue']"
            link
            type="warning"
            @click="handleReissue(scope.row)"
          >
            补发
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

  <!-- 颁证弹窗 -->
  <IssueForm ref="issueFormRef" :exams="exams" @success="handleRefresh" />
  <!-- 证书弹窗 -->
  <ExamCertificateDetail ref="detailRef" />
</template>
