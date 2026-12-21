<!-- 公告列表页 -->
<script setup lang="ts">
import type { OaAnnouncementRespVO } from '@/api/oa/announcement'
import type { FormInstance } from 'element-plus'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { deleteAnnouncement, getPublishedAnnouncementPage } from '@/api/oa/announcement'
import { dateTimeColumnFormatter } from '@/utils/date'

import { OaAnnouncementDetail } from '../components'
import OaAnnouncementForm from './modules/oa-announcement-form.vue'

defineOptions({ name: 'OaAnnouncementList' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<OaAnnouncementRespVO[]>([])
const total = ref(0)
const formRef = ref<InstanceType<typeof OaAnnouncementForm>>()
const detailRef = ref<InstanceType<typeof OaAnnouncementDetail>>()
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  title: undefined,
  type: undefined,
  priority: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPublishedAnnouncementPage(queryParams)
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

/** 新增或编辑公告 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 查看公告详情 */
function handleDetail(announcement: OaAnnouncementRespVO) {
  if (!announcement.id) {
    return
  }
  detailRef.value?.open(announcement.id, false)
}

/** 删除公告 */
async function handleDelete(id?: number) {
  if (!id) {
    return
  }
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 删除本人发布的公告
  await deleteAnnouncement(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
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
        <ElButton
          type="primary"
          plain
          v-hasPermi="['oa:announcement:create']"
          @click="handleForm()"
        >
          <Icon icon="ep:plus" /> 新增
        </ElButton>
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
          <ElButton link type="primary" @click="handleDetail(scope.row)">
            {{ scope.row.title }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="类型" prop="type" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.OA_ANNOUNCEMENT_TYPE" :value="scope.row.type ?? ''" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="优先级" prop="priority" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.OA_PRIORITY" :value="scope.row.priority" />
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
      <ElTableColumn
        label="发布时间"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="140" fixed="right">
        <template #default="scope">
          <ElButton
            type="primary"
            link
            v-hasPermi="['oa:announcement:update']"
            @click="handleForm(scope.row.id)"
          >
            修改
          </ElButton>
          <ElButton
            type="danger"
            link
            v-hasPermi="['oa:announcement:delete']"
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

  <!-- 添加或修改公告对话框 -->
  <OaAnnouncementForm ref="formRef" @success="handleRefresh" />
  <!-- 公告详情 -->
  <OaAnnouncementDetail ref="detailRef" />
</template>
