<!-- 会员标签列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MemberTagPageReqVO, MemberTagRespVO } from '@/api/member/tag'

import { deleteTag, getTagPage } from '@/api/member/tag'
import { dateTimeColumnFormatter } from '@/utils/date'

import { TagForm } from './components'

defineOptions({ name: 'MemberTag' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<MemberTagRespVO[]>([])
const queryParams = reactive<MemberTagPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof TagForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTagPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑会员标签 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除会员标签 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteTag(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="会员用户、标签、分组" url="https://doc.iocoder.cn/member/user/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="标签名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入标签名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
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
        <ElButton @click="handleQuery">
          <Icon icon="ep:search" class="mr-5px" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon icon="ep:refresh" class="mr-5px" />
          重置
        </ElButton>
        <ElButton v-hasPermi="['member:tag:create']" type="primary" @click="handleForm()">
          <Icon icon="ep:plus" class="mr-5px" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="编号" align="center" prop="id" width="150px" />
      <ElTableColumn label="标签名称" align="center" prop="name" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" width="150px">
        <template #default="scope">
          <ElButton
            v-hasPermi="['member:tag:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['member:tag:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <TagForm ref="formRef" @success="handleRefresh" />
</template>
