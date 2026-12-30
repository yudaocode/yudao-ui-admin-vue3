<!-- 课程新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsCourseSaveReqVO } from '@/api/lms/course'

import { createCourse, getCourse, updateCourse } from '@/api/lms/course'
import { FileUpload, ImageUpload } from '@/components/upload'
import { cloneDeep } from '@/utils'
import { CategorySelect } from '@/views/lms/category/components'
import { CertificateTemplateSelect } from '@/views/lms/certificate/template/components'
import { LecturerSelect } from '@/views/lms/lecturer/components'
import { buildAttachment } from '@/views/lms/utils'
import { DeptSelect } from '@/views/system/dept/components'

defineOptions({ name: 'LmsCourseSaveForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}课程`)
const formLoading = ref(false)
const defaultData: Partial<LmsCourseSaveReqVO> = {
  name: '',
  categoryIds: [],
  deptIds: [],
  coverUrl: '',
  introduction: '',
  description: '',
  disableSelfLearning: false,
  publishTime: undefined,
  upcoming: false,
  sequential: false,
  allowDrag: true,
  allowSpeed: true,
  requireAcknowledgement: false,
  acknowledgementText: '',
  requireSignOff: false,
  credit: 0,
  certificateTemplateId: 0,
  certificateValidDays: 0,
  sort: 0,
  attachments: [],
  lecturerIds: []
}
const formData = ref<Partial<LmsCourseSaveReqVO>>(cloneDeep(defaultData))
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
  categoryIds: [
    { required: true, type: 'array', min: 1, message: '课程分类不能为空', trigger: 'change' }
  ],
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
    if (categoryId) {
      formData.value.categoryIds = [categoryId]
    }
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const course = await getCourse(id)
    if (!course) {
      message.error('课程不存在或已删除')
      dialogVisible.value = false
      return
    }
    formData.value = {
      ...course,
      categoryIds: course.categoryIds ?? [],
      deptIds: course.deptIds ?? []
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
  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateCourse(formData.value as LmsCourseSaveReqVO)
    } else {
      await createCourse(formData.value as LmsCourseSaveReqVO)
    }
    message.success('操作成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = cloneDeep(defaultData)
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
          <ElFormItem label="课程分类" prop="categoryIds">
            <CategorySelect
              v-model="formData.categoryIds"
              class="!w-full"
              multiple
              placeholder="请选择课程分类（支持多选）"
            />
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
          <ElFormItem label="可见部门" prop="deptIds">
            <template #label>
              <Tooltip message="仅所选部门及子部门的员工可见，留空表示全员可见" title="可见部门" />
            </template>
            <DeptSelect
              v-model="formData.deptIds"
              class="!w-full"
              multiple
              placeholder="留空表示全员可见（包含子部门）"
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
            <CertificateTemplateSelect v-model="formData.certificateTemplateId" class="!w-full" />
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
        <ElCol :span="12">
          <ElFormItem label="上架时间" prop="publishTime">
            <template #label>
              <Tooltip message="留空则发布时立即上架；设置未来时间则到点自动上架" title="上架时间" />
            </template>
            <ElDatePicker
              v-model="formData.publishTime"
              class="!w-full"
              clearable
              placeholder="留空则发布时立即上架"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="学习规则">
            <ElCheckbox v-model="formData.sequential">按顺序解锁课时</ElCheckbox>
            <ElCheckbox v-model="formData.allowDrag">允许拖动进度</ElCheckbox>
            <ElCheckbox v-model="formData.allowSpeed">允许倍速播放</ElCheckbox>
            <ElCheckbox v-model="formData.disableSelfLearning">禁止自主选课</ElCheckbox>
            <ElCheckbox
              v-model="formData.upcoming"
              title="勾选后在选课中心展示为即将上线且暂不可选课，设置未来上架时间则到点自动开放"
            >
              即将上线预告
            </ElCheckbox>
            <ElCheckbox
              v-model="formData.requireAcknowledgement"
              title="勾选后学员完课时需阅读并确认合规承诺"
            >
              需要合规承诺
            </ElCheckbox>
            <ElCheckbox
              v-model="formData.requireSignOff"
              title="勾选后学员完课后需由讲师或管理员当面核验并签字确认"
            >
              需要讲师签字核验
            </ElCheckbox>
          </ElFormItem>
        </ElCol>
        <ElCol v-if="formData.requireAcknowledgement" :span="24">
          <ElFormItem label="合规承诺文案" prop="acknowledgementText">
            <ElInput
              v-model="formData.acknowledgementText"
              :rows="3"
              maxlength="500"
              placeholder="留空则使用默认文案：我已认真学习本课程全部内容，理解并承诺在工作中严格遵守相关规范"
              show-word-limit
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="课程封面" prop="coverUrl">
            <ImageUpload v-model="formData.coverUrl" height="90px" width="160px" />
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
              v-model="attachmentUrls"
              :accept="['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'txt']"
              :max-number="20"
              :max-size="50"
              @update:file-size="handleFileSizeChange"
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
