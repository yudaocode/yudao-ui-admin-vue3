<!-- 加群申请列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  ImGroupRequestManagerPageReqVO,
  ImGroupRequestManagerRespVO
} from '@/api/im/manager/group/request'

import { getManagerGroupRequestPage } from '@/api/im/manager/group/request'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { GroupSelect } from '@/views/im/manager/group/components'
import { UserDialogSelect } from '@/views/system/user/components'

defineOptions({ name: 'ImGroupRequest' })

const loading = ref(true)
const total = ref(0)
const list = ref<ImGroupRequestManagerRespVO[]>([])
const queryParams = reactive<ImGroupRequestManagerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  groupId: undefined,
  userId: undefined,
  inviterUserId: undefined,
  handleResult: undefined,
  addSource: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getManagerGroupRequestPage(queryParams)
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
      <ElFormItem label="群" prop="groupId">
        <GroupSelect v-model="queryParams.groupId" placeholder="请选择群" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="申请人" prop="userId">
        <UserDialogSelect
          v-model="queryParams.userId"
          placeholder="请选择申请人"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="邀请人" prop="inviterUserId">
        <UserDialogSelect
          v-model="queryParams.inviterUserId"
          placeholder="请选择邀请人"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="处理结果" prop="handleResult">
        <ElSelect
          v-model="queryParams.handleResult"
          placeholder="请选择处理结果"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.IM_GROUP_REQUEST_HANDLE_RESULT)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="加入来源" prop="addSource">
        <ElSelect
          v-model="queryParams.addSource"
          placeholder="请选择加入来源"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.IM_GROUP_ADD_SOURCE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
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
      <ElTableColumn label="群" align="center" min-width="200" show-overflow-tooltip>
        <template #default="{ row }">
          <span>{{ row.groupName }}</span>
          <span class="text-gray-400 ml-5px">({{ row.groupId }})</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="申请人 / 被邀请人" align="center" min-width="200" show-overflow-tooltip>
        <template #default="{ row }">
          <span>{{ row.userNickname }}</span>
          <span class="text-gray-400 ml-5px">({{ row.userId }})</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="邀请人" align="center" min-width="180" show-overflow-tooltip>
        <template #default="{ row }">
          <template v-if="row.inviterUserId">
            <span>{{ row.inviterNickname }}</span>
            <span class="text-gray-400 ml-5px">({{ row.inviterUserId }})</span>
          </template>
          <span v-else class="text-gray-400">主动申请</span>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="申请理由"
        align="center"
        prop="applyContent"
        min-width="160"
        show-overflow-tooltip
      />
      <ElTableColumn label="加入来源" align="center" prop="addSource" width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_GROUP_ADD_SOURCE" :value="row.addSource" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="处理结果" align="center" prop="handleResult" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_GROUP_REQUEST_HANDLE_RESULT" :value="row.handleResult" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="处理人" align="center" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">
          <template v-if="row.handleUserId">
            <span>{{ row.handleNickname }}</span>
            <span class="text-gray-400 ml-5px">({{ row.handleUserId }})</span>
          </template>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="处理理由"
        align="center"
        prop="handleContent"
        min-width="140"
        show-overflow-tooltip
      />
      <ElTableColumn
        label="处理时间"
        align="center"
        prop="handleTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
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
