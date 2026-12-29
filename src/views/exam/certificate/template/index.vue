<!-- 证书模板页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  ExamCertificateTemplatePageReqVO,
  ExamCertificateTemplateRespVO
} from '@/api/exam/certificate/template'

import {
  deleteCertificateTemplate,
  getCertificateTemplatePage,
  updateCertificateTemplateStatus
} from '@/api/exam/certificate/template'
import { CommonStatusEnum, DICT_TYPE, ExamCertificateExampleTexts } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { ExamCertificateView } from '@/views/exam/certificate/components'

import TemplateForm from './modules/form.vue'

defineOptions({ name: 'ExamCertificateTemplate' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<ExamCertificateTemplateRespVO[]>([])
const queryParams = reactive<ExamCertificateTemplatePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof TemplateForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCertificateTemplatePage(queryParams)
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

/** 停用或启用 */
async function handleStatus(row: ExamCertificateTemplateRespVO) {
  const enable = row.status === CommonStatusEnum.DISABLE
  try {
    await message.confirm(
      enable
        ? `确认要启用「${row.name}」吗？`
        : `停用后，新的考试不能再选择「${row.name}」，已选择的考试仍可以颁证，确认停用吗？`
    )
  } catch {
    return
  }
  // 发起修改
  await updateCertificateTemplateStatus(
    row.id,
    enable ? CommonStatusEnum.ENABLE : CommonStatusEnum.DISABLE
  )
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
}

/** 删除模板 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteCertificateTemplate(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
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
      <ElFormItem label="模板名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入模板名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" class="!w-240px" clearable placeholder="请选择状态">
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
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton
          v-hasPermi="['exam:certificate-template:create']"
          plain
          type="primary"
          @click="formRef?.open()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="预览" align="center" width="190">
        <template #default="scope">
          <ExamCertificateView
            :background-key="scope.row.backgroundKey"
            :seal-url="scope.row.sealUrl"
            :texts="{
              ...ExamCertificateExampleTexts,
              certificateNo: `证书编号：${scope.row.noPrefix}20261224000001`,
              organizationName: scope.row.organizationName
            }"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="模板名称" min-width="160" prop="name" show-overflow-tooltip />
      <ElTableColumn
        label="发证机构"
        min-width="160"
        prop="organizationName"
        show-overflow-tooltip
      />
      <ElTableColumn label="编号前缀" align="center" prop="noPrefix" width="110" />
      <ElTableColumn label="有效期" align="center" width="100">
        <template #default="scope">
          {{ scope.row.validDays ? `${scope.row.validDays} 天` : '永久有效' }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" align="center" width="90">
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
      <ElTableColumn label="操作" align="center" width="200" fixed="right">
        <template #default="scope">
          <ElButton
            v-hasPermi="['exam:certificate-template:update']"
            link
            type="primary"
            @click="formRef?.open(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['exam:certificate-template:create']"
            link
            type="primary"
            @click="formRef?.open(scope.row.id, true)"
          >
            复制
          </ElButton>
          <ElButton
            v-hasPermi="['exam:certificate-template:update']"
            link
            :type="scope.row.status === CommonStatusEnum.ENABLE ? 'warning' : 'success'"
            @click="handleStatus(scope.row)"
          >
            {{ scope.row.status === CommonStatusEnum.ENABLE ? '停用' : '启用' }}
          </ElButton>
          <ElButton
            v-hasPermi="['exam:certificate-template:delete']"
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
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <TemplateForm ref="formRef" @success="handleRefresh" />
</template>
