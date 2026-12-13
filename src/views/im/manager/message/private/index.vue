<!-- 私聊消息列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  ImPrivateMessageManagerPageReqVO,
  ImPrivateMessageManagerRespVO
} from '@/api/im/manager/message/private'

import { getManagerPrivateMessagePage } from '@/api/im/manager/message/private'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { parseId } from '@/utils'
import { MESSAGE_PRIVATE_READ_ENABLED } from '@/views/im/utils/config'
import { UserSelectV2 } from '@/views/system/user/components'

import { MessageContentPreview } from '../components'
import PrivateMessageDetail from './modules/detail.vue'

defineOptions({ name: 'ImPrivateMessage' })

const { currentRoute } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<ImPrivateMessageManagerRespVO[]>([])
const queryParams = reactive<ImPrivateMessageManagerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  senderId: undefined,
  receiverId: undefined,
  type: undefined,
  content: undefined,
  sendTime: []
})
const queryFormRef = ref<FormInstance>()
const detailRef = ref<InstanceType<typeof PrivateMessageDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getManagerPrivateMessagePage(queryParams)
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

/** 查看私聊消息详情 */
function handleDetail(row: ImPrivateMessageManagerRespVO) {
  detailRef.value?.open(row)
}

/** 初始化 */
onMounted(() => {
  // 从路由 query 读取搜索参数
  const query = currentRoute.value.query
  if (query.senderId) {
    queryParams.senderId = parseId(query.senderId)
  }
  if (query.receiverId) {
    queryParams.receiverId = parseId(query.receiverId)
  }
  handleRefresh()
})
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="88px"
    >
      <el-form-item label="发送人" prop="senderId">
        <UserSelectV2 v-model="queryParams.senderId" placeholder="请选择发送人" class="!w-240px" />
      </el-form-item>
      <el-form-item label="接收人" prop="receiverId">
        <UserSelectV2
          v-model="queryParams.receiverId"
          placeholder="请选择接收人"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="内容类型" prop="type">
        <el-select
          v-model="queryParams.type"
          placeholder="请选择内容类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.IM_CONTENT_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="消息内容" prop="content">
        <el-input
          v-model="queryParams.content"
          placeholder="请输入消息内容"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="发送时间" prop="sendTime">
        <el-date-picker
          v-model="queryParams.sendTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="编号" align="center" prop="id" width="100" />
      <el-table-column label="发送人" align="center" min-width="160">
        <template #default="{ row }">
          <span>{{ row.senderNickname || '-' }}</span>
          <span class="text-gray-400 ml-5px">({{ row.senderId }})</span>
        </template>
      </el-table-column>
      <el-table-column label="接收人" align="center" min-width="160">
        <template #default="{ row }">
          <span>{{ row.receiverNickname || '-' }}</span>
          <span class="text-gray-400 ml-5px">({{ row.receiverId }})</span>
        </template>
      </el-table-column>
      <el-table-column label="类型" align="center" prop="type" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_CONTENT_TYPE" :value="row.type" />
        </template>
      </el-table-column>
      <el-table-column label="内容预览" align="left" min-width="240">
        <template #default="{ row }">
          <MessageContentPreview
            :type="row.type"
            :content="row.content"
            :sender-nickname="row.senderNickname"
          />
        </template>
      </el-table-column>
      <el-table-column
        v-if="MESSAGE_PRIVATE_READ_ENABLED"
        label="状态"
        align="center"
        prop="status"
        width="100"
      >
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_MESSAGE_STATUS" :value="row.status" />
        </template>
      </el-table-column>
      <el-table-column
        v-if="MESSAGE_PRIVATE_READ_ENABLED"
        label="回执"
        align="center"
        prop="receiptStatus"
        width="110"
      >
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_MESSAGE_RECEIPT_STATUS" :value="row.receiptStatus" />
        </template>
      </el-table-column>
      <el-table-column
        label="发送时间"
        align="center"
        prop="sendTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="操作" align="center" width="100" fixed="right">
        <template #default="{ row }">
          <el-button
            link
            type="primary"
            @click="handleDetail(row)"
            v-hasPermi="['im:manager:message:query']"
          >
            详情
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
  <PrivateMessageDetail ref="detailRef" />
</template>
