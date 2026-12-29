<!-- 学员课程答疑面板 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsPortalQaCreateReqVO, LmsPortalQaPageReqVO } from '@/api/lms/portal/qa'
import type { LmsCourseQaRespVO } from '@/api/lms/teaching/qa'

import { createQa, deleteQa, getPortalQaPage } from '@/api/lms/portal/qa'
import { ImageUpload } from '@/components/upload'
import { useUserStore } from '@/store/modules/user'
import { cloneDeep } from '@/utils'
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
const formLoading = ref(false)
const parent = ref<LmsCourseQaRespVO>() // 追问的提问，为空表示新提问
const defaultData: Partial<LmsPortalQaCreateReqVO> = {
  content: '',
  picUrls: []
}
const formData = ref<Partial<LmsPortalQaCreateReqVO>>(cloneDeep(defaultData))
const formRules = reactive<FormRules>({
  content: [{ required: true, whitespace: true, message: '提问内容不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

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

/** 追问 */
function handleAsk(row: LmsCourseQaRespVO) {
  parent.value = row
}

/** 取消追问 */
function handleAskCancel() {
  parent.value = undefined
}

/** 提交提问或追问 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await createQa({
      ...formData.value,
      enrollmentId: props.enrollmentId,
      lessonId: parent.value ? parent.value.lessonId : props.lessonId,
      parentId: parent.value?.id
    } as LmsPortalQaCreateReqVO)
    message.success('提交成功')
    resetForm()
    await handleQuery()
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  parent.value = undefined
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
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
    <!-- 提问 -->
    <ElTag v-if="parent" class="mb-8px" closable @close="handleAskCancel">
      追问：{{ parent.content.slice(0, 30) }}
    </ElTag>
    <ElForm ref="formRef" v-loading="formLoading" :model="formData" :rules="formRules">
      <ElFormItem prop="content">
        <ElInput
          v-model="formData.content"
          :placeholder="parent ? '请输入追问内容' : '请输入提问内容'"
          :rows="3"
          maxlength="2000"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
      <ElFormItem prop="picUrls">
        <div class="w-full flex items-end justify-between gap-12px">
          <ImageUpload
            v-model="formData.picUrls"
            :max-number="9"
            height="80px"
            multiple
            width="80px"
          />
          <ElButton :disabled="formLoading" type="primary" @click="submitForm">提 交</ElButton>
        </div>
      </ElFormItem>
    </ElForm>
    <!-- 搜索 -->
    <ElForm :inline="true" label-width="68px">
      <ElFormItem label="课时范围">
        <ElCheckbox v-model="onlyCurrentLesson" @change="handleQuery">只看当前课时</ElCheckbox>
      </ElFormItem>
    </ElForm>
    <!-- 列表 -->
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
          <ElButton link type="primary" @click="handleAsk(item)">追问</ElButton>
          <ElButton v-if="!item.replies?.length" link type="danger" @click="handleDelete(item.id)">
            删除
          </ElButton>
        </div>
      </div>
      <!-- 分页 -->
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </div>
  </div>
</template>
