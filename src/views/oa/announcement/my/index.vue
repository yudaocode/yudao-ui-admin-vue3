<!-- 公告列表页 -->
<script setup lang="ts">
import type { OaAnnouncementRespVO } from '@/api/oa/announcement'
import type { FormInstance } from 'element-plus'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import {
  deleteReceivedAnnouncement,
  forwardAnnouncement,
  getReceivedAnnouncementPage
} from '@/api/oa/announcement'
import { dateTimeColumnFormatter } from '@/utils/date'

import { OaAnnouncementDetail } from '../components'

defineOptions({ name: 'OaAnnouncementMy' })

const message = useMessage()

const loading = ref(true)
const list = ref<OaAnnouncementRespVO[]>([])
const total = ref(0)
const detailRef = ref<InstanceType<typeof OaAnnouncementDetail>>()
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  title: undefined,
  type: undefined,
  priority: undefined,
  readStatus: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getReceivedAnnouncementPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 查看公告详情 */
function handleDetail(announcement: OaAnnouncementRespVO) {
  if (!announcement.id) {
    return
  }
  detailRef.value?.open(announcement.id, true)
}

/** 标记列表中的公告为已读 */
function handleRead(id: number) {
  const announcement = list.value.find((item) => item.id === id)
  if (announcement) {
    announcement.readStatus = true
  }
}

const forwardingIds = ref<number[]>([]) // 正在提交转发的公告编号
/** 转发公告 */
async function handleForward(announcement: OaAnnouncementRespVO) {
  if (!announcement.id || announcement.forwarded || forwardingIds.value.includes(announcement.id)) {
    return
  }
  // 转发的二次确认
  try {
    await message.confirm('确定将该公告转发给自己的下属吗？')
  } catch {
    return
  }
  forwardingIds.value.push(announcement.id)
  try {
    // 发起转发
    const count = await forwardAnnouncement(announcement.id)
    // 更新当前公告的转发状态
    if (count > 0) {
      message.success(`已转发给 ${count} 位下属`)
      announcement.forwarded = true
    } else {
      message.info('暂无可转发的下属')
    }
  } catch (error) {
    // 请求失败后刷新，同步其他页面已完成的转发状态
    await handleRefresh()
    throw error
  } finally {
    forwardingIds.value = forwardingIds.value.filter((id) => id !== announcement.id)
  }
}

/** 删除按钮操作 */
async function handleDelete(id?: number) {
  if (!id) {
    return
  }
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 仅移除自己的接收关系，不影响公告和其他接收人
  await deleteReceivedAnnouncement(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【协作】公告、讨论、通讯录与笔记"
    url="https://doc.iocoder.cn/oa/collaboration/communication/"
  />
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="公告标题" prop="title">
        <ElInput
          v-model="queryParams.title"
          clearable
          class="!w-240px"
          placeholder="请输入公告标题"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="公告类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          clearable
          class="!w-240px"
          placeholder="请选择公告类型"
        >
          <ElOption
            v-for="item in getIntDictOptions(DICT_TYPE.OA_ANNOUNCEMENT_TYPE)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="优先级" prop="priority">
        <ElSelect
          v-model="queryParams.priority"
          clearable
          class="!w-240px"
          placeholder="请选择优先级"
        >
          <ElOption
            v-for="item in getIntDictOptions(DICT_TYPE.OA_PRIORITY)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="阅读状态" prop="readStatus">
        <ElSelect
          v-model="queryParams.readStatus"
          clearable
          class="!w-240px"
          placeholder="请选择阅读状态"
        >
          <ElOption label="未读" :value="false" />
          <ElOption label="已读" :value="true" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="发布时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          end-placeholder="结束时间"
          start-placeholder="开始时间"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 公告列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="置顶" width="70" align="center">
        <template #default="scope">
          <ElTag v-if="scope.row.top" type="danger" effect="plain">置顶</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="公告标题" prop="title" min-width="220" show-overflow-tooltip>
        <template #default="scope">
          <ElButton
            link
            type="primary"
            :class="!scope.row.readStatus ? 'font-bold' : ''"
            @click="handleDetail(scope.row)"
          >
            {{ scope.row.title }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="类型" prop="type" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.OA_ANNOUNCEMENT_TYPE" :value="scope.row.type ?? ''" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="优先级" prop="priority" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.OA_PRIORITY" :value="scope.row.priority" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="发布人" prop="publisherUserName" min-width="120" show-overflow-tooltip>
        <template #default="scope">{{ scope.row.publisherUserName }}</template>
      </ElTableColumn>
      <!-- 所属部门为发布人的部门 -->
      <ElTableColumn
        label="所属部门"
        prop="publisherDeptName"
        min-width="140"
        show-overflow-tooltip
      >
        <template #default="scope">{{ scope.row.publisherDeptName }}</template>
      </ElTableColumn>
      <ElTableColumn label="阅读状态" width="90" align="center">
        <template #default="scope">
          <ElTag :type="scope.row.readStatus ? 'success' : 'warning'">
            {{ scope.row.readStatus ? '已读' : '未读' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="发布时间"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="140" fixed="right">
        <template #default="scope">
          <ElButton v-if="scope.row.forwarded" type="info" link disabled>已转发</ElButton>
          <ElButton
            v-else
            type="primary"
            link
            :loading="forwardingIds.includes(scope.row.id)"
            @click="handleForward(scope.row)"
          >
            转发
          </ElButton>
          <ElButton
            v-if="scope.row.readStatus"
            type="danger"
            link
            @click="handleDelete(scope.row.id)"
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

  <!-- 公告详情 -->
  <OaAnnouncementDetail ref="detailRef" @read="handleRead" />
</template>
