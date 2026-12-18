<!-- 我的站内信列表页 -->
<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'

import type { NotifyMessageMyPageReqVO, NotifyMessageRespVO } from '@/api/system/notify/message'

import {
  getMyNotifyMessagePage,
  updateAllNotifyMessageRead,
  updateNotifyMessageRead
} from '@/api/system/notify/message'
import { DICT_TYPE } from '@/utils/constants'
import { getBoolDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import MyNotifyMessageDetail from './modules/detail.vue'

defineOptions({ name: 'SystemMyNotify' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<NotifyMessageRespVO[]>([])
const queryParams = reactive<NotifyMessageMyPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  readStatus: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const tableRef = ref<TableInstance>()
const checkedIds = ref<number[]>([])
const detailRef = ref<InstanceType<typeof MyNotifyMessageDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMyNotifyMessagePage(queryParams)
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
  tableRef.value?.clearSelection()
  await handleQuery()
}

/** 查看站内信详情，未读的同时标记已读 */
function handleDetail(row: NotifyMessageRespVO) {
  if (!row.readStatus) {
    handleReadOne(row.id)
  }
  detailRef.value?.open(row)
}

/** 记录勾选的站内信编号 */
function handleRowCheckboxChange(rows: NotifyMessageRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 未读的站内信才允许勾选 */
function selectable(row: NotifyMessageRespVO) {
  return !row.readStatus
}

/** 标记一条站内信已读 */
async function handleReadOne(id: number) {
  await updateNotifyMessageRead([id])
  await handleRefresh()
}

/** 标记勾选的站内信已读 */
async function handleUpdateList() {
  if (checkedIds.value.length === 0) {
    return
  }
  await updateNotifyMessageRead(checkedIds.value)
  message.success('批量已读成功！')
  tableRef.value?.clearSelection()
  await handleRefresh()
}

/** 标记全部站内信已读 */
async function handleUpdateAll() {
  await updateAllNotifyMessageRead()
  message.success('全部已读成功！')
  tableRef.value?.clearSelection()
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="站内信配置" url="https://doc.iocoder.cn/notify/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="是否已读" prop="readStatus">
        <el-select
          v-model="queryParams.readStatus"
          placeholder="请选择状态"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
            :key="String(dict.value)"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="发送时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button @click="handleUpdateList">
          <Icon icon="ep:reading" class="mr-5px" /> 标记已读
        </el-button>
        <el-button @click="handleUpdateAll">
          <Icon icon="ep:reading" class="mr-5px" /> 全部已读
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      v-loading="loading"
      :data="list"
      ref="tableRef"
      row-key="id"
      @selection-change="handleRowCheckboxChange"
    >
      <el-table-column type="selection" :selectable="selectable" :reserve-selection="true" />
      <el-table-column label="发送人" align="center" prop="templateNickname" width="180" />
      <el-table-column
        label="发送时间"
        align="center"
        prop="createTime"
        width="200"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="类型" align="center" prop="templateType" width="180">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.SYSTEM_NOTIFY_TEMPLATE_TYPE" :value="scope.row.templateType" />
        </template>
      </el-table-column>
      <el-table-column
        label="消息内容"
        align="center"
        prop="templateContent"
        show-overflow-tooltip
      />
      <el-table-column label="是否已读" align="center" prop="readStatus" width="160">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.readStatus" />
        </template>
      </el-table-column>
      <el-table-column
        label="阅读时间"
        align="center"
        prop="readTime"
        width="200"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="操作" align="center" width="160">
        <template #default="scope">
          <el-button
            link
            :type="scope.row.readStatus ? 'primary' : 'warning'"
            @click="handleDetail(scope.row)"
          >
            {{ scope.row.readStatus ? '详情' : '已读' }}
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

  <!-- 详情弹窗 -->
  <MyNotifyMessageDetail ref="detailRef" />
</template>
