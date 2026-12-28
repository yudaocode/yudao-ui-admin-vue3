<!-- 证书模板页 -->
<script lang="ts" setup>
// TODO @AI：有点不太对，应该有个 index.ts？然后 template 可以放到 /Users/yunai/Java/yudao-lms/yudao-ui-admin-vue3/src/views/lms/cert/template 里？index 对应的是 /Users/yunai/Java/yudao-lms/yudao-ui-admin-vue3/src/views/lms/cert/certificate.vue？
// TODO @AI：cert 是不是应该全称噢。我们项目，貌似缩写的比较少噢；
import type { FormInstance } from 'element-plus'

import type { LmsCertTemplateRespVO } from '@/api/lms/cert/template'

import { deleteCertTemplate, getCertTemplateList } from '@/api/lms/cert/template'
import { formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { CertCard } from '@/views/lms/cert/components'

import TemplateForm from './modules/template-form.vue'

defineOptions({ name: 'LmsCertTemplate' })

const message = useMessage()

const loading = ref(true)
const list = ref<LmsCertTemplateRespVO[]>([])
const queryParams = reactive<{ name?: string }>({ name: undefined })
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof TemplateForm>>()
const certCardRef = ref<InstanceType<typeof CertCard>>()

/** 查询模板列表 */
async function getList() {
  loading.value = true
  try {
    list.value = await getCertTemplateList(queryParams.name)
  } finally {
    loading.value = false
  }
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await getList()
}

/** 新增或编辑模板 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 预览模板 */
function handlePreview(row: LmsCertTemplateRespVO) {
  certCardRef.value?.openPreview(row)
}

/** 删除模板 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deleteCertTemplate(id)
  message.success('删除成功')
  await getList()
}

/** 初始化 */
onMounted(getList)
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
          @keyup.enter="getList"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="getList">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton
          v-hasPermi="['lms:cert-template:create']"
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
            v-if="checkPermi(['lms:cert-template:query'])"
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
      <ElTableColumn align="center" label="创建时间" width="170">
        <template #default="{ row }">{{ formatDateTime(row.createTime) }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="120">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['lms:cert-template:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['lms:cert-template:delete']"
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

  <!-- 表单弹窗 -->
  <TemplateForm ref="formRef" @success="getList" />
  <!-- 预览弹窗 -->
  <CertCard ref="certCardRef" />
</template>
