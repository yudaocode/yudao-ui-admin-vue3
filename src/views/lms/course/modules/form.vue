<!-- 课程新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsCourseSaveReqVO } from '@/api/lms/course'

import { createCourse, getCourse, updateCourse } from '@/api/lms/course'
import { FileUpload, ImageUpload } from '@/components/upload'
import { CategorySelect } from '@/views/lms/category/components'
import { CertTemplateSelect } from '@/views/lms/cert/components'
import { LecturerSelect } from '@/views/lms/lecturer/components'
import { buildAttachment } from '@/views/lms/utils'

defineOptions({ name: 'LmsCourseSaveForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}课程`)
const formLoading = ref(false)
const fileUploadRef = ref<InstanceType<typeof FileUpload>>()
const defaultData: Partial<LmsCourseSaveReqVO> = {
  name: '',
  categoryId: undefined,
  coverUrl: '',
  introduction: '',
  description: '',
  disableSelfLearning: false,
  sequential: false,
  allowDrag: true,
  allowSpeed: true,
  credit: 0,
  certificateTemplateId: 0,
  certificateValidDays: 0,
  sort: 0
}

/** 创建默认表单，数组字段每次新建，避免多次打开互相影响 */
// TODO @AI：按道理说，defaultData 就够了把。看看为什么要单独在弄个？
function createDefaultData(): Partial<LmsCourseSaveReqVO> {
  return {
    ...defaultData,
    attachments: [],
    lecturerIds: []
  }
}

const formData = ref<Partial<LmsCourseSaveReqVO>>(createDefaultData())
const attachmentUrls = computed({
  get: () => formData.value.attachments?.map((item) => item.url) ?? [],
  set: (urls: string[]) => {
    // 已有附件保留文件名和大小，新附件从访问地址带出文件名与扩展名
    const fileMap = new Map(formData.value.attachments?.map((item) => [item.url, item]))
    formData.value.attachments = urls.map((url) => fileMap.get(url) ?? buildAttachment(url))
  }
})
const formRules = reactive<FormRules>({
  name: [{ required: true, whitespace: true, message: '课程名称不能为空', trigger: 'blur' }],
  categoryId: [{ required: true, message: '课程分类不能为空', trigger: 'change' }],
  credit: [{ required: true, message: '奖励学分不能为空', trigger: 'blur' }],
  certificateTemplateId: [{ required: true, message: '证书模板不能为空', trigger: 'change' }],
  certificateValidDays: [{ required: true, message: '证书有效天数不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '显示顺序不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number, categoryId?: number) {
  resetForm()
  dialogVisible.value = true
  if (!id) {
    formData.value.categoryId = categoryId
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const course = await getCourse(id)
    // TODO @AI：按道理说，后端已经保证了，没必要再这么搞哇。
    formData.value = {
      ...course,
      lecturerIds: course.lecturerIds ?? [],
      attachments: (course.attachments ?? [])
        .filter((item) => item.url)
        .map((item) => ({
          url: item.url!,
          name: item.name,
          extension: item.extension,
          fileSize: item.fileSize
        }))
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 填充刚上传附件的大小 */
function handleFileSizeChange(fileSize?: number) {
  const file = formData.value.attachments?.find((item) => !('fileSize' in item))
  if (file && fileSize) {
    file.fileSize = fileSize
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (fileUploadRef.value?.uploading) {
    message.warning('附件正在上传，请稍候')
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as LmsCourseSaveReqVO
    if (data.id) {
      await updateCourse(data)
    } else {
      await createCourse(data)
    }
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = createDefaultData()
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" max-height="65vh" scroll width="960">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      data-testid="lms-course-form"
      label-width="130px"
    >
      <ElRow :gutter="16">
        <ElCol :span="12">
          <ElFormItem label="课程名称" prop="name">
            <ElInput v-model="formData.name" maxlength="128" placeholder="请输入课程名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="课程分类" prop="categoryId">
            <CategorySelect v-model="formData.categoryId" class="!w-full" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="讲师" prop="lecturerIds">
            <LecturerSelect
              v-model="formData.lecturerIds"
              class="!w-full"
              multiple
              placeholder="请选择讲师，第一位为主讲"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="奖励学分" prop="credit">
            <ElInputNumber
              v-model="formData.credit"
              :max="9999.99"
              :min="0"
              :precision="2"
              class="!w-full"
              controls-position="right"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="完课证书" prop="certificateTemplateId">
            <CertTemplateSelect v-model="formData.certificateTemplateId" class="!w-full" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="证书有效天数" prop="certificateValidDays">
            <template #label>
              <Tooltip message="0 表示永久有效" title="证书有效天数" />
            </template>
            <ElInputNumber
              v-model="formData.certificateValidDays"
              :disabled="!formData.certificateTemplateId"
              :min="0"
              :precision="0"
              class="!w-full"
              controls-position="right"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="学习规则">
            <ElCheckbox v-model="formData.sequential">按顺序解锁课时</ElCheckbox>
            <ElCheckbox v-model="formData.allowDrag">允许拖动进度</ElCheckbox>
            <ElCheckbox v-model="formData.allowSpeed">允许倍速播放</ElCheckbox>
            <ElCheckbox v-model="formData.disableSelfLearning">禁止自主选课</ElCheckbox>
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="课程封面" prop="coverUrl">
            <ImageUpload
              :model-value="formData.coverUrl"
              height="90px"
              width="160px"
              @update:model-value="(value) => (formData.coverUrl = String(value ?? ''))"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="课程简介" prop="introduction">
            <ElInput
              v-model="formData.introduction"
              :rows="2"
              maxlength="512"
              placeholder="请输入课程简介"
              show-word-limit
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="课程详情" prop="description">
            <Editor v-model="formData.description" :height="300" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="课程附件" prop="attachments">
            <FileUpload
              ref="fileUploadRef"
              :accept="['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'txt']"
              :max-number="20"
              :max-size="50"
              :model-value="attachmentUrls"
              @update:file-size="handleFileSizeChange"
              @update:model-value="(value) => (attachmentUrls = value as string[])"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="显示顺序" prop="sort">
            <ElInputNumber
              v-model="formData.sort"
              :min="0"
              :precision="0"
              class="!w-full"
              controls-position="right"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
