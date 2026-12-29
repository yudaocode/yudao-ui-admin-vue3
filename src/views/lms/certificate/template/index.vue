<!-- 证书模板页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  LmsCertificateTemplateListReqVO,
  LmsCertificateTemplateRespVO
} from '@/api/lms/certificate/template'

import {
  deleteCertificateTemplate,
  getCertificateTemplateList
} from '@/api/lms/certificate/template'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { CertificateCard } from '@/views/lms/certificate/components'

import TemplateForm from './modules/form.vue'

defineOptions({ name: 'LmsCertificateTemplate' })

const message = useMessage()

const loading = ref(true)
const list = ref<LmsCertificateTemplateRespVO[]>([])
const queryParams = reactive<LmsCertificateTemplateListReqVO>({ name: undefined })
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof TemplateForm>>()
const certificateCardRef = ref<InstanceType<typeof CertificateCard>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getCertificateTemplateList(queryParams)
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑模板 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 预览模板 */
function handlePreview(row: LmsCertificateTemplateRespVO) {
  certificateCardRef.value?.openPreview(row)
}

/** 删除模板 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deleteCertificateTemplate(id)
  message.success('删除成功')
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
      @submit.prevent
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
          v-hasPermi="['lms:certificate-template:create']"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <ContentWrap>
    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="模板名称" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">
          <ElLink
            v-if="checkPermi(['lms:certificate-template:query'])"
            type="primary"
            underline="never"
            @click="handlePreview(row)"
          >
            {{ row.name }}
          </ElLink>
          <span v-else>{{ row.name }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="证书主标题" min-width="160" prop="title" show-overflow-tooltip />
      <ElTableColumn label="颁发机构" min-width="160" prop="issuerName" show-overflow-tooltip />
      <ElTableColumn label="签发人" min-width="140" prop="signerName" show-overflow-tooltip />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="170"
      />
      <ElTableColumn align="center" fixed="right" label="操作" width="120">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['lms:certificate-template:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['lms:certificate-template:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 表单弹窗：新增或编辑证书模板 -->
  <TemplateForm ref="formRef" @success="handleRefresh" />
  <!-- 预览弹窗 -->
  <CertificateCard ref="certificateCardRef" />
</template>
