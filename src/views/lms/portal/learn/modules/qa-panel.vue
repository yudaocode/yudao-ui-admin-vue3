<!-- 学员课程答疑面板 -->
<script lang="ts" setup>
import type { LmsPortalQaPageReqVO } from '@/api/lms/portal/learn'
import type { LmsCourseQaRespVO } from '@/api/lms/teaching/qa'

import { createQa, deleteQa, getPortalQaPage } from '@/api/lms/portal/learn'
import { ImageUpload } from '@/components/upload'
import { useUserStore } from '@/store/modules/user'
import { QaContent } from '@/views/lms/teaching/components'

defineOptions({ name: 'LmsPortalQaPanel' })

const props = defineProps<{
  enrollmentId: number // 选课编号
  lessonId?: number // 当前课时编号
}>()

const message = useMessage()
const userId = useUserStore().getUser.id

const loading = ref(false)
const total = ref(0)
const list = ref<LmsCourseQaRespVO[]>([])
const onlyCurrentLesson = ref(false)
const queryParams = reactive<LmsPortalQaPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  enrollmentId: props.enrollmentId,
  lessonId: undefined
})
const submitLoading = ref(false)
const parent = ref<LmsCourseQaRespVO>() // 追问的提问，为空表示新提问
const formData = ref<{ content: string; picUrls: string[] }>({ content: '', picUrls: [] })

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    queryParams.lessonId = onlyCurrentLesson.value ? props.lessonId : undefined
    const data = await getPortalQaPage(queryParams)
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

/** 提交提问或追问 */
async function submitForm() {
  const content = formData.value.content.trim()
  if (!content) {
    message.warning('请输入提问内容')
    return
  }
  submitLoading.value = true
  try {
    // 提交请求
    await createQa({
      enrollmentId: props.enrollmentId,
      lessonId: parent.value ? parent.value.lessonId : props.lessonId,
      parentId: parent.value?.id,
      content,
      picUrls: formData.value.picUrls
    })
    message.success('提交成功')
    formData.value = { content: '', picUrls: [] }
    parent.value = undefined
    await handleQuery()
  } finally {
    submitLoading.value = false
  }
}

/** 删除本人未被回复的提问 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deleteQa(id)
  message.success('删除成功')
  if (parent.value?.id === id) {
    parent.value = undefined
  }
  await handleRefresh()
}

/** 切换课时时，仅看当前课时的列表随之刷新 */
watch(
  () => props.lessonId,
  () => {
    if (onlyCurrentLesson.value) {
      handleQuery()
    }
  }
)

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <div>
    <ElTag v-if="parent" class="mb-8px" closable @close="parent = undefined">
      追问：{{ parent.content.slice(0, 30) }}
    </ElTag>
    <ElInput
      v-model="formData.content"
      :placeholder="parent ? '请输入追问内容' : '请输入提问内容'"
      :rows="3"
      maxlength="2000"
      show-word-limit
      type="textarea"
    />
    <div class="my-12px flex items-end justify-between gap-12px">
      <ImageUpload
        :max-number="9"
        :model-value="formData.picUrls"
        height="80px"
        multiple
        width="80px"
        @update:model-value="(value) => (formData.picUrls = value as string[])"
      />
      <ElButton :loading="submitLoading" type="primary" @click="submitForm">提 交</ElButton>
    </div>
    <ElCheckbox v-model="onlyCurrentLesson" @change="handleQuery">只看当前课时</ElCheckbox>
    <div v-loading="loading" class="min-h-100px">
      <ElEmpty v-if="!loading && !list.length" :image-size="60" description="暂无提问" />
      <div
        v-for="item in list"
        :key="item.id"
        class="border-b border-b-[var(--el-border-color-lighter)] border-b-solid py-12px"
      >
        <ElTag v-if="item.top" class="mb-4px" size="small" type="danger">置顶</ElTag>
        <QaContent :qa="item" />
        <div
          v-if="item.replies?.length"
          class="mt-8px rounded-4px bg-[var(--el-fill-color-light)] p-12px"
        >
          <QaContent v-for="reply in item.replies" :key="reply.id" :qa="reply" class="mb-8px" />
        </div>
        <div v-if="item.userId === userId" class="mt-4px">
          <ElButton link type="primary" @click="parent = item">追问</ElButton>
          <ElButton v-if="!item.replies?.length" link type="danger" @click="handleDelete(item.id)">
            删除
          </ElButton>
        </div>
      </div>
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </div>
  </div>
</template>
