<!-- 频道列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ImChannelPageReqVO, ImChannelRespVO } from '@/api/im/manager/channel'

import { deleteManagerChannel, getManagerChannelPage } from '@/api/im/manager/channel'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import ChannelForm from './modules/form.vue'

defineOptions({ name: 'ImChannel' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<ImChannelRespVO[]>([])
const queryParams = reactive<ImChannelPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof ChannelForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getManagerChannelPage(queryParams)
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

/** 新增或编辑频道 */
function handleForm(id?: number) {
  formRef.value!.open(id)
}

/** 删除频道 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteManagerChannel(id)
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
      <ElFormItem label="编码" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="频道业务码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-200px"
        />
      </ElFormItem>
      <ElFormItem label="名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="频道名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-200px"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择" clearable class="!w-200px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" />重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['im:manager:channel:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" />新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="编号" align="center" prop="id" width="80" />
      <ElTableColumn label="头像" align="center" prop="avatar" width="70">
        <template #default="scope">
          <ElImage
            v-if="scope.row.avatar"
            :src="scope.row.avatar"
            class="w-32px h-32px rounded"
            fit="contain"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="编码" align="center" prop="code" width="160" show-overflow-tooltip />
      <ElTableColumn
        label="名称"
        align="center"
        prop="name"
        min-width="120"
        show-overflow-tooltip
      />
      <ElTableColumn label="排序" align="center" prop="sort" width="80" />
      <ElTableColumn label="状态" align="center" prop="status" width="80">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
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
            v-hasPermi="['im:manager:channel:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['im:manager:channel:delete']"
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
  <ChannelForm ref="formRef" @success="handleRefresh" />
</template>
