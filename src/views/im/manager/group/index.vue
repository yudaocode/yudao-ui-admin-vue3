<!-- 群列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ImGroupManagerPageReqVO, ImGroupManagerRespVO } from '@/api/im/manager/group'

import {
  dissolveManagerGroup,
  getManagerGroupPage,
  unbanManagerGroup
} from '@/api/im/manager/group'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getBoolDictOptions, getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { UserDialogSelect } from '@/views/system/user/components'

import GroupBanForm from './modules/ban-form.vue'
import GroupDetail from './modules/detail.vue'

defineOptions({ name: 'ImGroup' })

const { push } = useRouter()
const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<ImGroupManagerRespVO[]>([])
const queryParams = reactive<ImGroupManagerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  ownerUserId: undefined,
  status: undefined,
  banned: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const detailRef = ref<InstanceType<typeof GroupDetail>>()
const banFormRef = ref<InstanceType<typeof GroupBanForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getManagerGroupPage(queryParams)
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

/** 查看群详情 */
function handleDetail(row: ImGroupManagerRespVO) {
  detailRef.value!.open(row)
}

/** 查看群聊消息 */
function handleConversation(row: ImGroupManagerRespVO) {
  push({
    name: 'ImGroupMessage',
    query: { groupId: row.id }
  })
}

/** 封禁群 */
function handleBan(row: ImGroupManagerRespVO) {
  banFormRef.value!.open(row)
}

/** 解封群 */
async function handleUnban(row: ImGroupManagerRespVO) {
  try {
    await message.confirm(`确认解封群「${row.name}」吗？`)
  } catch {
    return
  }
  // 发起解封
  await unbanManagerGroup(row.id)
  message.success('解封成功')
  // 刷新列表
  await handleRefresh()
}

/** 解散群 */
async function handleDissolve(row: ImGroupManagerRespVO) {
  try {
    await message.confirm(`确认解散群「${row.name}」吗？`)
  } catch {
    return
  }
  // 发起解散
  await dissolveManagerGroup(row.id)
  message.success('解散成功')
  // 刷新列表
  await handleRefresh()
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
      label-width="68px"
    >
      <ElFormItem label="群名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入群名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="群主" prop="ownerUserId">
        <UserDialogSelect
          v-model="queryParams.ownerUserId"
          placeholder="请选择群主"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="群状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择群状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.IM_GROUP_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="是否封禁" prop="banned">
        <ElSelect
          v-model="queryParams.banned"
          placeholder="请选择封禁状态"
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
      <ElTableColumn label="头像" align="center" width="80">
        <template #default="{ row }">
          <ElAvatar :src="row.avatar" :size="40">
            {{ row.name?.charAt(0) ?? '?' }}
          </ElAvatar>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="群名称"
        align="center"
        prop="name"
        min-width="160"
        show-overflow-tooltip
      />
      <ElTableColumn label="群主" align="center" min-width="160">
        <template #default="{ row }">
          <span>{{ row.ownerNickname }}</span>
          <span class="text-gray-400 ml-5px">({{ row.ownerUserId }})</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="成员数" align="center" prop="memberCount" width="90" />
      <ElTableColumn label="群状态" align="center" prop="status" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_GROUP_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="封禁状态" align="center" prop="banned" width="120">
        <template #default="{ row }">
          <!-- 已封禁需要 tooltip 展示封禁原因，故 wrap 一层 -->
          <ElTooltip v-if="row.banned" :content="row.bannedReason" placement="top">
            <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="row.banned" />
          </ElTooltip>
          <DictTag v-else :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="row.banned" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="全群禁言" align="center" prop="mutedAll" width="100">
        <template #default="{ row }">
          <ElTag v-if="row.mutedAll" type="danger">已禁言</ElTag>
          <ElTag v-else type="info">未禁言</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="340" fixed="right">
        <template #default="{ row }">
          <ElButton
            link
            type="primary"
            @click="handleDetail(row)"
            v-hasPermi="['im:manager:group:query']"
          >
            详情
          </ElButton>
          <ElButton link type="primary" @click="handleConversation(row)"> 查看对话 </ElButton>
          <ElButton
            v-if="!row.banned"
            link
            type="danger"
            @click="handleBan(row)"
            v-hasPermi="['im:manager:group:ban']"
          >
            封禁
          </ElButton>
          <ElButton
            v-else
            link
            type="primary"
            @click="handleUnban(row)"
            v-hasPermi="['im:manager:group:ban']"
          >
            解封
          </ElButton>
          <ElButton
            v-if="row.status === CommonStatusEnum.ENABLE"
            link
            type="danger"
            @click="handleDissolve(row)"
            v-hasPermi="['im:manager:group:dissolve']"
          >
            解散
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

  <!-- 群详情 -->
  <GroupDetail ref="detailRef" />
  <!-- 群封禁弹窗 -->
  <GroupBanForm ref="banFormRef" @success="handleRefresh" />
</template>
