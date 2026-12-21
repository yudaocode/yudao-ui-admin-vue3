<!-- 用户表情列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  ImFaceUserItemManagerPageReqVO,
  ImFaceUserItemManagerRespVO
} from '@/api/im/manager/face/user-item'

import {
  deleteManagerFaceUserItem,
  getManagerFaceUserItemPage
} from '@/api/im/manager/face/user-item'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'ImManagerFaceUserItem' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<ImFaceUserItemManagerRespVO[]>([])
const queryParams = reactive<ImFaceUserItemManagerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  name: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getManagerFaceUserItemPage(queryParams)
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

/** 删除用户表情 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deleteManagerFaceUserItem(id)
  message.success(t('common.delSuccess'))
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
      label-width="80px"
    >
      <ElFormItem label="用户编号" prop="userId">
        <ElInput
          v-model="queryParams.userId"
          placeholder="请输入用户编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-200px"
        />
      </ElFormItem>
      <ElFormItem label="表情名" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入表情名"
          clearable
          @keyup.enter="handleQuery"
          class="!w-200px"
        />
      </ElFormItem>
      <ElFormItem label="添加时间" prop="createTime">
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
      <ElTableColumn label="表情图" align="center" prop="url" width="80">
        <template #default="scope">
          <ElImage
            v-if="scope.row.url"
            :src="scope.row.url"
            :preview-src-list="[scope.row.url]"
            preview-teleported
            class="w-40px h-40px rounded"
            fit="contain"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="表情名"
        align="center"
        prop="name"
        min-width="120"
        show-overflow-tooltip
      />
      <ElTableColumn label="所属用户" align="center" min-width="160">
        <template #default="scope">
          <span>{{ scope.row.userNickname }}</span>
          <span class="ml-1 text-12px text-[var(--el-text-color-placeholder)]">
            ({{ scope.row.userId }})
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="尺寸" align="center" width="100">
        <template #default="scope">
          <span v-if="scope.row.width || scope.row.height">
            {{ scope.row.width || '?' }} × {{ scope.row.height || '?' }}
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="添加时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="100" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['im:manager:face-user-item:delete']"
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
</template>
