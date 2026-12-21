<!-- 操作日志列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { OperateLogPageReqVO, OperateLogRespVO } from '@/api/system/operate-log'
import type { UserSimpleRespVO } from '@/api/system/user'

import { exportOperateLog, getOperateLogPage } from '@/api/system/operate-log'
import { getSimpleUserList } from '@/api/system/user'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import OperateLogDetail from './modules/detail.vue'

defineOptions({ name: 'SystemOperateLog' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<OperateLogRespVO[]>([])
const queryParams = reactive<OperateLogPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  type: undefined,
  subType: undefined,
  action: undefined,
  createTime: [],
  bizId: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const userList = ref<UserSimpleRespVO[]>([]) // 操作人选项
const detailRef = ref<InstanceType<typeof OperateLogDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getOperateLogPage(queryParams)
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

/** 查看操作日志详情 */
function handleDetail(row: OperateLogRespVO) {
  detailRef.value?.open(row)
}

/** 导出操作日志 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportOperateLog(queryParams)
    download.excel(data, '操作日志.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await handleQuery()
  // 加载操作人选项
  userList.value = await getSimpleUserList()
})
</script>

<template>
  <DocAlert title="系统日志" url="https://doc.iocoder.cn/system-log/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="操作人" prop="userId">
        <ElSelect
          v-model="queryParams.userId"
          clearable
          filterable
          placeholder="请输入操作人员"
          class="!w-240px"
        >
          <ElOption
            v-for="user in userList"
            :key="user.id"
            :label="user.nickname"
            :value="user.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="操作模块" prop="type">
        <ElInput
          v-model="queryParams.type"
          placeholder="请输入操作模块"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="操作名" prop="subType">
        <ElInput
          v-model="queryParams.subType"
          placeholder="请输入操作名"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="操作内容" prop="action">
        <ElInput
          v-model="queryParams.action"
          placeholder="请输入操作名"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="操作时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="业务编号" prop="bizId">
        <ElInput
          v-model="queryParams.bizId"
          placeholder="请输入业务编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['system:operate-log:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="日志编号" align="center" prop="id" width="100" />
      <ElTableColumn label="操作人" align="center" prop="userName" width="120" />
      <ElTableColumn label="操作模块" align="center" prop="type" width="120" />
      <ElTableColumn label="操作名" align="center" prop="subType" width="160" />
      <ElTableColumn label="操作内容" align="center" prop="action" />
      <ElTableColumn
        label="操作时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="业务编号" align="center" prop="bizId" width="120" />
      <ElTableColumn label="操作 IP" align="center" prop="userIp" width="120" />
      <ElTableColumn label="操作" align="center" fixed="right" width="60">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleDetail(scope.row)"
            v-hasPermi="['system:operate-log:query']"
          >
            详情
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

  <!-- 详情弹窗 -->
  <OperateLogDetail ref="detailRef" />
</template>
