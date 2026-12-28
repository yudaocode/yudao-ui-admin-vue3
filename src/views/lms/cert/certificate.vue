<!-- 证书记录页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsCertificatePageReqVO, LmsCertificateRespVO } from '@/api/lms/cert/certificate'

import {
  getCertificatePage,
  restoreCertificate,
  revokeCertificate
} from '@/api/lms/cert/certificate'
import { LMS_DICT_TYPE } from '@/utils/constants'
import { DEFAULT_TIME_RANGE, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'
import { CertCard } from '@/views/lms/cert/components'
import { ReasonForm } from '@/views/lms/components'
import { CourseSelect } from '@/views/lms/course/components'

defineOptions({ name: 'LmsCertificate' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<LmsCertificateRespVO[]>([])
const queryParams = reactive<LmsCertificatePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userName: undefined,
  courseId: undefined,
  status: undefined,
  issueTime: undefined
})
const queryFormRef = ref<FormInstance>()
const certCardRef = ref<InstanceType<typeof CertCard>>()
const revokeFormRef = ref<InstanceType<typeof ReasonForm>>()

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

/** 查看证书 */
function handlePreview(row: LmsCertificateRespVO) {
  certCardRef.value?.open(row)
}

/** 撤销证书 */
function handleRevoke(row: LmsCertificateRespVO) {
  revokeFormRef.value?.open((reason) => revokeCertificate({ id: row.id, reason }))
}

/** 恢复已撤销的证书 */
async function handleRestore(row: LmsCertificateRespVO) {
  try {
    await message.confirm(`确认恢复“${row.userName}”的证书？恢复后原验真码继续有效。`)
  } catch {
    return
  }
  await restoreCertificate(row.id)
  message.success('恢复成功')
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <ContentWrap>
    <!-- 搜索栏 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="持证人" prop="userName">
        <ElInput
          v-model="queryParams.userName"
          class="!w-240px"
          clearable
          placeholder="请输入持证人姓名"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem v-if="checkPermi(['lms:course:query'])" label="课程" prop="courseId">
        <CourseSelect v-model="queryParams.courseId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="证书状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择证书状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(LMS_DICT_TYPE.CERTIFICATE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="发证时间" prop="issueTime">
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
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <ContentWrap>
    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="持证人" min-width="100" prop="userName" />
      <ElTableColumn align="center" label="部门" min-width="110" prop="deptName" />
      <ElTableColumn label="课程 / 计划" min-width="180" show-overflow-tooltip>
        <template #default="{ row }">
          <ElLink
            v-if="checkPermi(['lms:certificate:query'])"
            type="primary"
            underline="never"
            @click="handlePreview(row)"
          >
            {{ row.courseTitle || row.planTitle }}
          </ElLink>
          <span v-else>{{ row.courseTitle || row.planTitle }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="验真码" min-width="260" prop="verifyCode" />
      <ElTableColumn align="center" label="发证时间" width="170">
        <template #default="{ row }">{{ formatDateTime(row.issueTime) }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="到期时间" width="170">
        <template #default="{ row }">{{ formatDateTime(row.expireTime, '永久有效') }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" width="90">
        <template #default="{ row }">
          <ElTooltip :content="row.revokeReason" :disabled="!row.revokeReason">
            <DictTag :type="LMS_DICT_TYPE.CERTIFICATE_STATUS" :value="row.status" />
          </ElTooltip>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="90">
        <template #default="{ row }">
          <ElButton
            v-if="!row.revoked"
            v-hasPermi="['lms:certificate:revoke']"
            link
            type="danger"
            @click="handleRevoke(row)"
          >
            撤销
          </ElButton>
          <ElButton
            v-else
            v-hasPermi="['lms:certificate:revoke']"
            link
            type="primary"
            @click="handleRestore(row)"
          >
            恢复
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 证书弹窗 -->
  <CertCard ref="certCardRef" />
  <!-- 表单弹窗：撤销证书 -->
  <!-- TODO @AI：这种是不是不应该用通用组件噢，还是独立会好点噢。 -->
  <ReasonForm
    ref="revokeFormRef"
    label="撤销原因"
    tip="撤销后证书不能打印，验真页显示已撤销"
    title="撤销证书"
    @success="handleRefresh"
  />
</template>
