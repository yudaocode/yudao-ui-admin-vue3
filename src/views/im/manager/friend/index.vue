<!-- 好友关系列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ImFriendManagerPageReqVO, ImFriendManagerRespVO } from '@/api/im/manager/friend'

import { getManagerFriendPage } from '@/api/im/manager/friend'
import { DICT_TYPE } from '@/utils/constants'
import { getBoolDictOptions, getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { UserDialogSelect } from '@/views/system/user/components'

defineOptions({ name: 'ImFriend' })

const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<ImFriendManagerRespVO[]>([])
const queryParams = reactive<ImFriendManagerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  friendUserId: undefined,
  status: undefined,
  silent: undefined,
  addTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getManagerFriendPage(queryParams)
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

/** 查看好友之间的私聊消息 */
function handleConversation(row: ImFriendManagerRespVO) {
  push({
    name: 'ImPrivateMessage',
    query: { senderId: row.userId, receiverId: row.friendUserId }
  })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="80px"
    >
      <ElFormItem label="用户" prop="userId">
        <UserDialogSelect v-model="queryParams.userId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="好友" prop="friendUserId">
        <UserDialogSelect
          v-model="queryParams.friendUserId"
          placeholder="请选择好友"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="好友状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择好友状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.IM_FRIEND_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="免打扰" prop="silent">
        <ElSelect
          v-model="queryParams.silent"
          placeholder="请选择免打扰状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
            :key="String(dict.value)"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="添加时间" prop="addTime">
        <ElDatePicker
          v-model="queryParams.addTime"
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
      <ElTableColumn label="用户" align="center" min-width="200" show-overflow-tooltip>
        <template #default="{ row }">
          <span>{{ row.userNickname }}</span>
          <span class="text-gray-400 ml-5px">({{ row.userId }})</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="好友" align="center" min-width="200" show-overflow-tooltip>
        <template #default="{ row }">
          <span>{{ row.friendNickname }}</span>
          <span class="text-gray-400 ml-5px">({{ row.friendUserId }})</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" align="center" prop="displayName" width="120" />
      <ElTableColumn label="添加来源" align="center" prop="addSource" width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_FRIEND_ADD_SOURCE" :value="row.addSource" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="免打扰" align="center" prop="silent" width="80">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="row.silent" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="置顶" align="center" prop="pinned" width="80">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="row.pinned" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="拉黑" align="center" prop="blocked" width="80">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="row.blocked" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" align="center" prop="status" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_FRIEND_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="添加时间"
        align="center"
        prop="addTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn
        label="删除时间"
        align="center"
        prop="deleteTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="100" fixed="right">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleConversation(row)"> 查看对话 </ElButton>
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
</template>
