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
    // 发起删除
    await deleteProcessListener(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="执行监听器、任务监听器" url="https://doc.iocoder.cn/bpm/listener/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="85px"
    >
      <el-form-item label="名字" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入名字"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="类型" prop="type">
        <el-select v-model="queryParams.type" placeholder="请选择类型" clearable class="!w-240px">
          <el-option
            v-for="dict in getStringDictOptions(DICT_TYPE.BPM_PROCESS_LISTENER_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['bpm:process-listener:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="编号" align="center" prop="id" />
      <el-table-column label="名字" align="center" prop="name" />
      <el-table-column label="类型" align="center" prop="type">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.BPM_PROCESS_LISTENER_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="事件" align="center" prop="event" />
      <el-table-column label="值类型" align="center" prop="valueType">
        <template #default="scope">
          <dict-tag
            :type="DICT_TYPE.BPM_PROCESS_LISTENER_VALUE_TYPE"
            :value="scope.row.valueType"
          />
        </template>
      </el-table-column>
      <el-table-column label="值" align="center" prop="value" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['bpm:process-listener:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['bpm:process-listener:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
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
