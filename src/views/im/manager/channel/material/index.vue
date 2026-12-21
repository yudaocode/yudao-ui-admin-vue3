<!-- 频道素材列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  ImChannelMaterialPageReqVO,
  ImChannelMaterialRespVO
} from '@/api/im/manager/channel/material'

import {
  deleteManagerChannelMaterial,
  getManagerChannelMaterialPage
} from '@/api/im/manager/channel/material'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

import { ChannelSelect } from '../components'
import ChannelMaterialForm from './modules/form.vue'

defineOptions({ name: 'ImChannelMaterial' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<ImChannelMaterialRespVO[]>([])
const queryParams = reactive<ImChannelMaterialPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  channelId: undefined,
  title: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof ChannelMaterialForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getManagerChannelMaterialPage(queryParams)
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

/** 新增或编辑频道素材 */
function handleForm(id?: number) {
  formRef.value!.open(id)
}

/** 删除频道素材 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteManagerChannelMaterial(id)
  message.success(t('common.delSuccess'))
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
      <ElFormItem label="频道" prop="channelId">
        <ChannelSelect
          v-model="queryParams.channelId"
          placeholder="全部"
          clearable
          class="!w-200px"
        />
      </ElFormItem>
      <ElFormItem label="标题" prop="title">
        <ElInput
          v-model="queryParams.title"
          placeholder="标题关键字"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" />重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['im:manager:channel-material:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" />新增素材
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="编号" align="center" prop="id" width="80" />
      <ElTableColumn label="封面" align="center" prop="coverUrl" width="80">
        <template #default="scope">
          <ElImage
            v-if="scope.row.coverUrl"
            :src="scope.row.coverUrl"
            class="w-40px h-40px rounded"
            fit="cover"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="频道" align="center" prop="channelName" width="120" />
      <ElTableColumn label="内容类型" align="center" prop="type" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_CHANNEL_MATERIAL_TYPE" :value="row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="标题" align="left" prop="title" min-width="180" show-overflow-tooltip />
      <ElTableColumn
        label="摘要"
        align="left"
        prop="summary"
        min-width="180"
        show-overflow-tooltip
      />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="170"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="160" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['im:manager:channel-material:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['im:manager:channel-material:delete']"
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

  <!-- 表单弹窗 -->
  <ChannelMaterialForm ref="formRef" @success="handleRefresh" />
</template>
