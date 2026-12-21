<!-- 流程监听器列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  BpmProcessListenerPageReqVO,
  BpmProcessListenerRespVO
} from '@/api/bpm/process-listener'

import { deleteProcessListener, getProcessListenerPage } from '@/api/bpm/process-listener'
import { DICT_TYPE } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import ProcessListenerForm from './modules/form.vue'

defineOptions({ name: 'BpmProcessListener' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<BpmProcessListenerRespVO[]>([])
const total = ref(0)
const queryParams = reactive<BpmProcessListenerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  type: undefined,
  event: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof ProcessListenerForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProcessListenerPage(queryParams)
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
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑流程监听器 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除流程监听器 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteProcessListener(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="执行监听器、任务监听器" url="https://doc.iocoder.cn/bpm/listener/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="85px"
    >
      <ElFormItem label="名字" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入名字"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="类型" prop="type">
        <ElSelect v-model="queryParams.type" placeholder="请选择类型" clearable class="!w-240px">
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.BPM_PROCESS_LISTENER_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['bpm:process-listener:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="编号" align="center" prop="id" />
      <ElTableColumn label="名字" align="center" prop="name" />
      <ElTableColumn label="类型" align="center" prop="type">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.BPM_PROCESS_LISTENER_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="事件" align="center" prop="event" />
      <ElTableColumn label="值类型" align="center" prop="valueType">
        <template #default="scope">
          <dict-tag
            :type="DICT_TYPE.BPM_PROCESS_LISTENER_VALUE_TYPE"
            :value="scope.row.valueType"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="值" align="center" prop="value" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['bpm:process-listener:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['bpm:process-listener:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <ProcessListenerForm ref="formRef" @success="handleRefresh" />
</template>
