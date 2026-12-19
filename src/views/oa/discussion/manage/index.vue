<!-- 讨论列表页 -->
<script setup lang="ts">
import type { OaDiscussionRespVO } from '@/api/oa/discussion'
import type { FormInstance } from 'element-plus'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { deleteDiscussion, getDiscussionManagePage } from '@/api/oa/discussion'
import { buildSortingField } from '@/utils'
import { dateTimeColumnFormatter } from '@/utils/date'
import { useUserStoreWithOut } from '@/store/modules/user'
import { UserSelectV2 } from '@/views/system/user/components'

import OaDiscussionForm from './modules/oa-discussion-form.vue'

defineOptions({ name: 'OaDiscussionManage' })

const message = useMessage()
const { t } = useI18n()

const userStore = useUserStoreWithOut()
const currentUserId = userStore.getUser.id
const isSuperAdmin = userStore.getRoles.includes('super_admin') // 管理员可查询全部讨论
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
    const data = await getDiscussionManagePage(queryParams)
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

const formRef = ref<InstanceType<typeof OaDiscussionForm>>()
/** 新增或编辑讨论 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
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

/** 删除按钮操作 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteDiscussion(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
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
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="标题" prop="title">
        <el-input
          v-model="queryParams.title"
          placeholder="请输入讨论标题"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="讨论类型" prop="type">
        <el-select
          v-model="queryParams.type"
          placeholder="请选择讨论类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="item in getIntDictOptions(DICT_TYPE.OA_DISCUSSION_TYPE)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item v-if="isSuperAdmin" label="发布人" prop="userId">
        <UserSelectV2 v-model="queryParams.userId" placeholder="请选择发布人" class="!w-240px" />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          v-hasPermi="['oa:discussion:create']"
          @click="handleForm('create')"
        >
          <Icon icon="ep:plus" /> 发布
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 讨论列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @sort-change="handleSortChange">
      <el-table-column label="标题" prop="title" min-width="220" show-overflow-tooltip>
        <template #default="scope">
          <el-link type="primary" :underline="false" @click="handleDetail(scope.row.id)">
            {{ scope.row.title }}
          </el-link>
        </template>
      </el-table-column>
      <el-table-column label="类型" prop="type" width="90" sortable="custom">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.OA_DISCUSSION_TYPE" :value="scope.row.type ?? ''" />
        </template>
      </el-table-column>
      <el-table-column label="发布人" prop="userName" width="120" />
      <el-table-column label="浏览" prop="visitCount" width="80" sortable="custom" />
      <el-table-column label="回复" prop="replyCount" width="80" />
      <el-table-column label="点赞" prop="likeCount" width="80" />
      <el-table-column label="附件" width="80">
        <template #default="scope">{{ scope.row.fileUrls?.length || 0 }}</template>
      </el-table-column>
      <el-table-column
        label="发布时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
        sortable="custom"
      />
      <el-table-column label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <el-button
            v-if="scope.row.userId === currentUserId"
            type="primary"
            link
            v-hasPermi="['oa:discussion:update']"
            @click="handleForm('update', scope.row.id)"
          >
            修改
          </el-button>
          <el-button
            v-if="isSuperAdmin || scope.row.userId === currentUserId"
            type="danger"
            link
            v-hasPermi="['oa:discussion:delete']"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 添加或修改讨论对话框 -->
  <OaDiscussionForm ref="formRef" @success="handleRefresh" />
</template>
