<!-- 公众号草稿列表页 -->
<script lang="ts" setup>
import type { MpDraftItem, MpDraftPageReqVO } from '@/api/mp/draft'

import type { NewsItem } from './modules/types'

import { createDraft, deleteDraft, getDraftPage, updateDraft } from '@/api/mp/draft'
import { submitFreePublish } from '@/api/mp/free-publish'
import { WxAccountSelect } from '@/views/mp/components/wx-account-select'

import DraftTable from './modules/draft-table.vue'
import NewsForm from './modules/news-form.vue'
import { createEmptyNewsItem } from './modules/types'
// import drafts from './mock' // 可以用改本地数据模拟，避免API调用超限

defineOptions({ name: 'MpDraft' })

const message = useMessage()

const accountId = ref(-1)
provide('accountId', accountId)

const loading = ref(true)
const list = ref<MpDraftItem[]>([])
const total = ref(0)
const queryParams = reactive<MpDraftPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  accountId: -1
})

const showDialog = ref(false)
const newsList = ref<NewsItem[]>([])
const mediaId = ref('') // 编辑中的草稿素材编号
const isCreating = ref(true)
const isSubmitting = ref(false)

/** 切换公众号 */
function onAccountChanged(id: number) {
  accountId.value = id
  queryParams.accountId = id
  queryParams.pageNo = 1
  handleRefresh()
}

/** 关闭弹窗前确认 */
async function onBeforeDialogClose(onDone: () => void) {
  try {
    await message.confirm('修改内容可能还未保存，确定关闭吗?')
    onDone()
  } catch {
    //
  }
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const drafts = await getDraftPage(queryParams)
    drafts.list.forEach((draft) => {
      const newsList = draft.content.newsItem
      // 将 thumbUrl 转成 picUrl，保证 wx-news 组件可以预览封面
      newsList.forEach((item: NewsItem) => {
        item.picUrl = item.thumbUrl
      })
    })
    list.value = drafts.list
    total.value = drafts.total
  } finally {
    loading.value = false
  }
}

/** 新增草稿 */
function handleCreate() {
  isCreating.value = true
  newsList.value = [createEmptyNewsItem()]
  showDialog.value = true
}

/** 编辑草稿 */
function handleUpdate(item: MpDraftItem) {
  mediaId.value = item.mediaId
  newsList.value = JSON.parse(JSON.stringify(item.content.newsItem))
  isCreating.value = false
  showDialog.value = true
}

/** 提交草稿 */
async function submitForm() {
  isSubmitting.value = true
  try {
    if (isCreating.value) {
      await createDraft(accountId.value, newsList.value)
      message.notifySuccess('新增成功')
    } else {
      await updateDraft(accountId.value, mediaId.value, newsList.value)
      message.notifySuccess('更新成功')
    }
  } finally {
    showDialog.value = false
    isSubmitting.value = false
    await handleRefresh()
  }
}

/** 发布草稿 */
async function handlePublish(item: MpDraftItem) {
  const mediaId = item.mediaId
  const content =
    '你正在通过发布的方式发表内容。 发布不占用群发次数，一天可多次发布。' +
    '已发布内容不会推送给用户，也不会展示在公众号主页中。 ' +
    '发布后，你可以前往发表记录获取链接，也可以将发布内容添加到自定义菜单、自动回复、话题和页面模板中。'
  try {
    await message.confirm(content)
    await submitFreePublish(accountId.value, mediaId)
    message.notifySuccess('发布成功')
    await handleRefresh()
  } catch {
    //
  }
}

/** 删除草稿 */
async function handleDelete(item: MpDraftItem) {
  const mediaId = item.mediaId
  try {
    await message.confirm('此操作将永久删除该草稿, 是否继续?')
    await deleteDraft(accountId.value, mediaId)
    message.notifySuccess('删除成功')
    await handleRefresh()
  } catch {
    //
  }
}
</script>

<template>
  <DocAlert title="公众号图文" url="https://doc.iocoder.cn/mp/article/" />

  <!-- 搜索工作栏 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="公众号" prop="accountId">
        <WxAccountSelect @change="onAccountChanged" />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          plain
          @click="handleCreate"
          v-hasPermi="['mp:draft:create']"
          :disabled="accountId === -1"
        >
          <Icon icon="ep:plus" />新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <DraftTable
      :loading="loading"
      :list="list"
      @update="handleUpdate"
      @delete="handleDelete"
      @publish="handlePublish"
    />
    <!-- 分页记录 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 添加或修改草稿对话框 -->
  <el-dialog
    :title="isCreating ? '新增图文' : '编辑图文'"
    width="80%"
    v-model="showDialog"
    :before-close="onBeforeDialogClose"
    destroy-on-close
  >
    <NewsForm v-model="newsList" v-loading="isSubmitting" :is-creating="isCreating" />
    <template #footer>
      <el-button @click="showDialog = false">取 消</el-button>
      <el-button type="primary" @click="submitForm">提 交</el-button>
    </template>
  </el-dialog>
</template>

<style lang="scss" scoped>
.pagination {
  float: right;
  margin-right: 25px;
}
</style>
