<!-- 公文发文列表页 -->
<script setup lang="ts">
import type { OaOfficialDocSendRespVO } from '@/api/oa/officialdoc/send'
import type { FormInstance } from 'element-plus'
import {
  cancelOfficialDocSend,
  deleteOfficialDocSend,
  getOfficialDocSendPage,
  submitOfficialDocSend
} from '@/api/oa/officialdoc/send'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

import OaOfficialDocSendForm from './oa-official-doc-send-form.vue'
import OaOfficialDocSendDetail from './oa-official-doc-send-detail.vue'

defineOptions({ name: 'OaOfficialDocSend' })

const message = useMessage() // 消息弹窗
const router = useRouter() // 路由
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表加载中
const list = ref<OaOfficialDocSendRespVO[]>([]) // 列表数据
const total = ref(0) // 列表总数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  title: undefined as string | undefined,
  documentNo: undefined as string | undefined,
  status: undefined as number | undefined
})
const queryFormRef = ref<FormInstance>() // 搜索表单

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getOfficialDocSendPage(queryParams)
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

const formRef = ref<InstanceType<typeof OaOfficialDocSendForm>>() // 表单 Ref
/** 新增或编辑发文 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

const detailRef = ref<InstanceType<typeof OaOfficialDocSendDetail>>() // 详情 Ref
/** 查看发文详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 删除发文 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteOfficialDocSend(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 提交审批 */
async function handleSubmit(id: number) {
  try {
    await message.confirm('确认提交当前公文？')
  } catch {
    return
  }
  await submitOfficialDocSend(id)
  message.success('提交成功')
  await handleRefresh()
}

/** 查看审批进度 */
function handleProcessDetail(row: OaOfficialDocSendRespVO) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: { id: row.processInstanceId }
  })
}

/** 撤销审批 */
async function handleCancel(id: number) {
  try {
    // 撤销的二次确认
    await message.confirm('确认撤销审批吗？')
  } catch {
    return
  }
  // 发起撤销
  await cancelOfficialDocSend(id)
  message.success('撤销成功')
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
      <ElFormItem label="公文标题" prop="title">
        <ElInput
          v-model="queryParams.title"
          placeholder="请输入公文标题"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="发文字号" prop="documentNo">
        <ElInput
          v-model="queryParams.documentNo"
          placeholder="请输入发文字号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="流程状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择流程状态"
          clearable
          class="!w-240px"
        >
          <ElOption label="未提交" :value="BpmProcessInstanceStatus.NOT_START" />
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS)"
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
          v-hasPermi="['oa:officialdoc-send:create']"
          type="primary"
          plain
          @click="handleForm()"
        >
          <Icon icon="ep:plus" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>
  <!-- 公文发文列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="单据编号" min-width="190">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.no }}</ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="公文标题" prop="title" min-width="190" show-overflow-tooltip />
      <ElTableColumn label="发文字号" prop="documentNo" min-width="190" />
      <ElTableColumn label="密级" min-width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_OFFICIAL_DOC_SECRET_LEVEL" :value="row.secrecyLevel" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="紧急程度" min-width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_OFFICIAL_DOC_URGENCY_LEVEL" :value="row.urgencyLevel" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="发文部门" prop="sendDeptName" min-width="120" />
      <ElTableColumn label="主送部门" min-width="120">
        <template #default="{ row }">{{ row.mainDeptNames?.join('、') }}</template>
      </ElTableColumn>
      <ElTableColumn label="流程状态" min-width="120">
        <template #default="{ row }">
          <ElTag v-if="row.status === BpmProcessInstanceStatus.NOT_START" type="info">
            未提交
          </ElTag>
          <DictTag v-else :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        prop="createTime"
        min-width="190"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" fixed="right" width="180">
        <template #default="{ row }">
          <ElButton
            v-if="row.processInstanceId"
            v-hasPermi="['oa:officialdoc-send:query']"
            link
            type="primary"
            @click="handleProcessDetail(row)"
          >
            审批进度
          </ElButton>
          <ElButton
            v-if="row.status === BpmProcessInstanceStatus.NOT_START"
            v-hasPermi="['oa:officialdoc-send:update']"
            link
            type="primary"
            @click="handleSubmit(row.id)"
          >
            提交
          </ElButton>
          <ElButton
            v-if="row.status === BpmProcessInstanceStatus.NOT_START"
            v-hasPermi="['oa:officialdoc-send:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            修改
          </ElButton>
          <ElButton
            v-if="row.status === BpmProcessInstanceStatus.RUNNING"
            v-hasPermi="['oa:officialdoc-send:update']"
            link
            type="primary"
            @click="handleCancel(row.id)"
          >
            撤销
          </ElButton>
          <ElButton
            v-if="
              [
                BpmProcessInstanceStatus.NOT_START,
                BpmProcessInstanceStatus.REJECT,
                BpmProcessInstanceStatus.CANCEL
              ].includes(row.status)
            "
            v-hasPermi="['oa:officialdoc-send:delete']"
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
  <OaOfficialDocSendForm ref="formRef" @success="handleRefresh" />
  <!-- 详情弹窗 -->
  <OaOfficialDocSendDetail ref="detailRef" />
</template>
