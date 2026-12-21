<!-- 讨论列表页 -->
<script setup lang="ts">
import type { OaDiscussionRespVO } from '@/api/oa/discussion'
import type { FormInstance } from 'element-plus'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { getDiscussionPage } from '@/api/oa/discussion'
import { buildSortingField } from '@/utils'
import { dateTimeColumnFormatter } from '@/utils/date'
import { UserDialogSelect } from '@/views/system/user/components'

defineOptions({ name: 'OaDiscussionList' })

const loading = ref(true)
const list = ref<OaDiscussionRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  title: undefined,
  type: undefined,
  userId: undefined as number | undefined,
  sortingFields: [] as ReturnType<typeof buildSortingField>[]
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDiscussionPage(queryParams)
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

/** 表格排序操作 */
function handleSortChange(params: { prop: string | null; order: string | null }) {
  queryParams.sortingFields = params.order ? [buildSortingField(params)] : []
  handleQuery()
}

const router = useRouter()
/** 查看讨论详情 */
function handleDetail(id: number) {
  router.push({
    name: 'OaDiscussionDetail',
    params: {
      id
    }
  })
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
      <ElFormItem label="标题" prop="title">
        <ElInput
          v-model="queryParams.title"
          placeholder="请输入讨论标题"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="讨论类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择讨论类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="item in getIntDictOptions(DICT_TYPE.OA_DISCUSSION_TYPE)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="发布人" prop="userId">
        <UserDialogSelect
          v-model="queryParams.userId"
          placeholder="请选择发布人"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 讨论列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" @sort-change="handleSortChange">
      <ElTableColumn label="标题" prop="title" min-width="220" show-overflow-tooltip>
        <template #default="scope">
          <ElLink type="primary" :underline="false" @click="handleDetail(scope.row.id)">
            {{ scope.row.title }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="类型" prop="type" width="90" sortable="custom">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.OA_DISCUSSION_TYPE" :value="scope.row.type ?? ''" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="发布人" prop="userName" width="120" />
      <ElTableColumn label="浏览" prop="visitCount" width="80" sortable="custom" />
      <ElTableColumn label="回复" prop="replyCount" width="80" />
      <ElTableColumn label="点赞" prop="likeCount" width="80" />
      <ElTableColumn label="附件" width="80">
        <template #default="scope">{{ scope.row.fileUrls?.length || 0 }}</template>
      </ElTableColumn>
      <ElTableColumn
        label="发布时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
        sortable="custom"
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
