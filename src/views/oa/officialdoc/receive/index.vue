<!-- 公文收文列表页 -->
<script setup lang="ts">
import type { OaOfficialDocReceiveRespVO } from '@/api/oa/officialdoc/receive'
import type { FormInstance } from 'element-plus'
import {
  cancelOfficialDocReceive,
  claimOfficialDocReceive,
  deleteOfficialDocReceive,
  getOfficialDocReceivePage,
  submitOfficialDocReceive
} from '@/api/oa/officialdoc/receive'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { BpmProcessInstanceStatus, DICT_TYPE, OaOfficialDocHandleStatus } from '@/utils/constants'
import { useUserStore } from '@/store/modules/user'

import OaOfficialDocReceiveForm from './modules/oa-official-doc-receive-form.vue'
import OaOfficialDocReceiveDetail from './modules/oa-official-doc-receive-detail.vue'

defineOptions({ name: 'OaOfficialDocReceive' })

const message = useMessage() // 消息弹窗
const router = useRouter() // 路由
const { t } = useI18n() // 国际化
const userStore = useUserStore() // 当前用户

const loading = ref(true) // 列表加载中
const list = ref<OaOfficialDocReceiveRespVO[]>([]) // 列表数据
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
    const data = await getOfficialDocReceivePage(queryParams)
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

const formRef = ref<InstanceType<typeof OaOfficialDocReceiveForm>>() // 表单 Ref
/** 新增或编辑收文 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

const detailRef = ref<InstanceType<typeof OaOfficialDocReceiveDetail>>() // 详情 Ref
/** 查看收文详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 删除收文 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteOfficialDocReceive(id)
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
  await submitOfficialDocReceive(id)
  message.success('提交成功')
  await handleRefresh()
}

/** 查看审批进度 */
function handleProcessDetail(row: OaOfficialDocReceiveRespVO) {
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
  await cancelOfficialDocReceive(id)
  message.success('撤销成功')
  // 刷新列表
  await handleRefresh()
}

/** 签收公文 */
async function handleClaim(id: number) {
  await claimOfficialDocReceive(id)
  message.success('签收成功')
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
      <ElFormItem label="来文字号" prop="documentNo">
        <ElInput
          v-model="queryParams.documentNo"
          placeholder="请输入来文字号"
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
          v-hasPermi="['oa:officialdoc-receive:create']"
          type="primary"
          plain
          @click="handleForm()"
        >
          <Icon icon="ep:plus" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 公文收文列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="单据编号" min-width="190">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.no }}</ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="公文标题" prop="title" min-width="190" show-overflow-tooltip />
      <ElTableColumn label="来文字号" prop="documentNo" min-width="190" />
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
      <ElTableColumn label="收文类型" min-width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_OFFICIAL_DOC_RECEIVE_TYPE" :value="row.receiveType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="收文部门" prop="receiveDeptName" min-width="120" />
      <ElTableColumn label="主办人" prop="handlerName" min-width="120" />
      <ElTableColumn label="办理状态" min-width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_OFFICIAL_DOC_HANDLE_STATUS" :value="row.handleStatus" />
        </template>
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
            v-hasPermi="['oa:officialdoc-receive:query']"
            link
            type="primary"
            @click="handleProcessDetail(row)"
          >
            审批进度
          </ElButton>
          <ElButton
            v-if="
              row.status === BpmProcessInstanceStatus.NOT_START &&
              row.receiveType === 0 &&
              row.creator === String(userStore.getUser.id)
            "
            v-hasPermi="['oa:officialdoc-receive:update']"
            link
            type="primary"
            @click="handleSubmit(row.id)"
          >
            提交
          </ElButton>
          <ElButton
            v-if="
              row.sendId &&
              !row.creator &&
              row.handleStatus === OaOfficialDocHandleStatus.WAIT_CLAIM
            "
            v-hasPermi="['oa:officialdoc-receive:update']"
            link
            type="primary"
            @click="handleClaim(row.id)"
          >
            签收
          </ElButton>
          <ElButton
            v-if="
              row.sendId && row.creator && row.handleStatus !== OaOfficialDocHandleStatus.WAIT_CLAIM
            "
            link
            disabled
          >
            已签收
          </ElButton>
          <ElButton
            v-if="
              row.status === BpmProcessInstanceStatus.NOT_START &&
              row.receiveType === 0 &&
              row.creator === String(userStore.getUser.id)
            "
            v-hasPermi="['oa:officialdoc-receive:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            修改
          </ElButton>
          <ElButton
            v-if="
              row.status === BpmProcessInstanceStatus.RUNNING &&
              row.creator === String(userStore.getUser.id)
            "
            v-hasPermi="['oa:officialdoc-receive:update']"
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
              ].includes(row.status) && row.creator === String(userStore.getUser.id)
            "
            v-hasPermi="['oa:officialdoc-receive:delete']"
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
  <OaOfficialDocReceiveForm ref="formRef" @success="handleRefresh" />
  <!-- 详情弹窗 -->
  <OaOfficialDocReceiveDetail ref="detailRef" />
</template>
