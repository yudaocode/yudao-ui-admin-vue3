<!-- 频道消息列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  ImChannelMessagePageReqVO,
  ImChannelMessageRespVO
} from '@/api/im/manager/channel/message'

import {
  deleteManagerChannelMessage,
  getManagerChannelMessagePage
} from '@/api/im/manager/channel/message'
import { dateTimeColumnFormatter } from '@/utils/date'

import { ChannelSelect } from '../components'
import ChannelMessageSendForm from './modules/send-form.vue'

defineOptions({ name: 'ImChannelMessage' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<ImChannelMessageRespVO[]>([])
const queryParams = reactive<ImChannelMessagePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  channelId: undefined,
  sendTime: []
})
const queryFormRef = ref<FormInstance>()
const sendFormRef = ref<InstanceType<typeof ChannelMessageSendForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getManagerChannelMessagePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value!.resetFields()
  handleQuery()
}

/** 删除频道消息 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteManagerChannelMessage(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 立即推送频道消息 */
function handleSend() {
  sendFormRef.value!.open()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="频道" prop="channelId">
        <ChannelSelect
          v-model="queryParams.channelId"
          placeholder="全部"
          clearable
          class="!w-200px"
        />
      </el-form-item>
      <el-form-item label="发送时间" prop="sendTime">
        <el-date-picker
          v-model="queryParams.sendTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          start-placeholder="开始"
          end-placeholder="结束"
          class="!w-300px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleSend"
          v-hasPermi="['im:manager:channel-message:send']"
        >
          <Icon icon="ep:promotion" class="mr-5px" />立即推送
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column label="封面" align="center" prop="materialCoverUrl" width="80">
        <template #default="scope">
          <el-image
            v-if="scope.row.materialCoverUrl"
            :src="scope.row.materialCoverUrl"
            class="w-40px h-40px rounded"
            fit="cover"
          />
        </template>
      </el-table-column>
      <el-table-column label="频道" align="center" prop="channelName" width="120" />
      <el-table-column
        label="素材标题"
        align="left"
        prop="materialTitle"
        min-width="180"
        show-overflow-tooltip
      />
      <el-table-column label="接收人" align="center" prop="receiverUserIds" width="120">
        <template #default="scope">
          <el-tag
            v-if="!scope.row.receiverUserIds || scope.row.receiverUserIds.length === 0"
            type="warning"
            size="small"
          >
            全员
          </el-tag>
          <span v-else>{{ scope.row.receiverUserIds.length }} 人</span>
        </template>
      </el-table-column>
      <el-table-column
        label="发送时间"
        align="center"
        prop="sendTime"
        width="170"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="操作" align="center" width="100" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['im:manager:channel-message:delete']"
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

  <!-- 推送弹窗 -->
  <ChannelMessageSendForm ref="sendFormRef" @success="handleRefresh" />
</template>
