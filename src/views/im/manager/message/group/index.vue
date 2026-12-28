<!-- 群聊消息列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  ImGroupMessageManagerPageReqVO,
  ImGroupMessageManagerRespVO
} from '@/api/im/manager/message/group'

import { getManagerGroupMessagePage } from '@/api/im/manager/message/group'
import { DICT_TYPE, IM_AT_ALL_USER_ID } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { parseId } from '@/utils'
import { GroupSelect } from '@/views/im/manager/group/components'
import { MESSAGE_GROUP_READ_ENABLED, IM_AT_ALL_NICKNAME } from '@/views/im/utils'
import { UserDialogSelect } from '@/views/system/user/components'

import { MessageContentPreview } from '../components'
import GroupMessageDetail from './modules/detail.vue'

defineOptions({ name: 'ImGroupMessage' })

const { currentRoute } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<ImGroupMessageManagerRespVO[]>([])
const queryParams = reactive<ImGroupMessageManagerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  groupId: undefined,
  senderId: undefined,
  type: undefined,
  content: undefined,
  sendTime: []
})
const queryFormRef = ref<FormInstance>()
const detailRef = ref<InstanceType<typeof GroupMessageDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getManagerGroupMessagePage(queryParams)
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

/** 查看群聊消息详情 */
function handleDetail(row: ImGroupMessageManagerRespVO) {
  detailRef.value?.open(row)
}

/** 初始化 */
onMounted(() => {
  // 从路由 query 读取搜索参数
  const query = currentRoute.value.query
  if (query.groupId) {
    queryParams.groupId = parseId(query.groupId)
  }
  handleRefresh()
})
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="88px"
    >
      <ElFormItem label="群" prop="groupId">
        <GroupSelect v-model="queryParams.groupId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="发送人" prop="senderId">
        <UserDialogSelect
          v-model="queryParams.senderId"
          placeholder="请选择发送人"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="内容类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择内容类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.IM_CONTENT_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="消息内容" prop="content">
        <ElInput
          v-model="queryParams.content"
          placeholder="请输入消息内容"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="发送时间" prop="sendTime">
        <ElDatePicker
          v-model="queryParams.sendTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" />重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="编号" align="center" prop="id" width="100" />
      <ElTableColumn label="群" align="center" min-width="180">
        <template #default="{ row }">
          <span>{{ row.groupName }}</span>
          <span class="text-gray-400 ml-5px">({{ row.groupId }})</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="发送人" align="center" min-width="160">
        <template #default="{ row }">
          <span>{{ row.senderNickname }}</span>
          <span class="text-gray-400 ml-5px">({{ row.senderId }})</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="类型" align="center" prop="type" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_CONTENT_TYPE" :value="row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="发送时间"
        align="center"
        prop="sendTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="内容预览" align="left" min-width="240">
        <template #default="{ row }">
          <MessageContentPreview
            :type="row.type"
            :content="row.content"
            :sender-nickname="row.senderNickname"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="@用户" align="left" min-width="200" show-overflow-tooltip>
        <template #default="{ row }">
          <template v-if="row.atUserIds?.length">
            <span v-for="(userId, idx) in row.atUserIds" :key="userId">
              <span v-if="Number(idx) > 0">、</span>
              <template v-if="userId === IM_AT_ALL_USER_ID">@{{ IM_AT_ALL_NICKNAME }}</template>
              <template v-else>
                @{{ row.atUserNicknames?.[idx] || userId }}
                <span class="text-gray-400">({{ userId }})</span>
              </template>
            </span>
          </template>
        </template>
      </ElTableColumn>
      <ElTableColumn
        v-if="MESSAGE_GROUP_READ_ENABLED"
        label="回执"
        align="center"
        prop="receiptStatus"
        width="110"
      >
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_MESSAGE_RECEIPT_STATUS" :value="row.receiptStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        v-if="MESSAGE_GROUP_READ_ENABLED"
        label="状态"
        align="center"
        prop="status"
        width="100"
      >
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_MESSAGE_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="100" fixed="right">
        <template #default="{ row }">
          <ElButton
            link
            type="primary"
            @click="handleDetail(row)"
            v-hasPermi="['im:manager:message:query']"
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
  <GroupMessageDetail ref="detailRef" />
</template>
