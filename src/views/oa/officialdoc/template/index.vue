<!-- 套红模板列表页 -->
<script setup lang="ts">
import type { OaOfficialDocTemplateRespVO } from '@/api/oa/officialdoc/template'
import type { FormInstance } from 'element-plus'
import {
  deleteOfficialDocTemplate,
  getOfficialDocTemplatePage
} from '@/api/oa/officialdoc/template'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import OaOfficialDocTemplateForm from './modules/oa-official-doc-template-form.vue'

defineOptions({ name: 'OaOfficialDocTemplate' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表加载中
const list = ref<OaOfficialDocTemplateRespVO[]>([]) // 列表数据
const total = ref(0) // 列表总数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined as string | undefined,
  status: undefined as number | undefined
})
const queryFormRef = ref<FormInstance>() // 搜索表单

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getOfficialDocTemplatePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

const formRef = ref<InstanceType<typeof OaOfficialDocTemplateForm>>() // 表单 Ref
/** 新增或编辑套红模板 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除套红模板 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteOfficialDocTemplate(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【流程】公文管理" url="https://doc.iocoder.cn/oa/official-doc/" />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :model="queryParams"
      :inline="true"
      label-width="80px"
      class="-mb-15px"
    >
      <ElFormItem label="模板名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入模板名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
        <ElButton
          v-hasPermi="['oa:officialdoc-template:create']"
          type="primary"
          plain
          @click="handleForm()"
        >
          <Icon icon="ep:plus" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="ID" prop="id" width="80" />
      <ElTableColumn label="模板名称" prop="name" min-width="120" />
      <ElTableColumn label="机关/公司名称" prop="authorityName" min-width="160" />
      <ElTableColumn label="字号前缀" prop="noPrefix" min-width="120" />
      <ElTableColumn label="分隔线样式" min-width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_OFFICIAL_DOC_SEPARATOR_TYPE" :value="row.separatorType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" min-width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="排序" prop="sort" min-width="120" />
      <ElTableColumn
        label="创建时间"
        prop="createTime"
        min-width="190"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" fixed="right" width="140">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['oa:officialdoc-template:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            修改
          </ElButton>
          <ElButton
            v-hasPermi="['oa:officialdoc-template:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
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
  <OaOfficialDocTemplateForm ref="formRef" @success="handleRefresh" />
</template>
