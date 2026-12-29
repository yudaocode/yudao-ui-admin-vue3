<!-- 证书模板表单：左侧配置，右侧实时预览；字体以下载的证书 PDF 为准 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamCertificateTemplateSaveReqVO } from '@/api/exam/certificate/template'

import {
  createCertificateTemplate,
  getCertificateTemplate,
  updateCertificateTemplate
} from '@/api/exam/certificate/template'
import background1 from '@/assets/exam/certificate/background-1.png'
import background2 from '@/assets/exam/certificate/background-2.png'
import background3 from '@/assets/exam/certificate/background-3.png'
import { ImageUpload } from '@/components/upload'
import {
  CommonStatusEnum,
  ExamCertificateBackgroundEnum,
  ExamCertificateBackgroundOptions,
  ExamCertificateExampleTexts
} from '@/utils/constants'
import { ExamCertificateView } from '@/views/exam/certificate/components'

defineOptions({ name: 'ExamCertificateTemplateForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const backgrounds: Record<string, string> = {
  [ExamCertificateBackgroundEnum.CLASSIC]: background1,
  [ExamCertificateBackgroundEnum.ENTERPRISE]: background2,
  [ExamCertificateBackgroundEnum.TECHNOLOGY]: background3
}
const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}证书模板`)
const formLoading = ref(false)

// TODO DONE @AI：是不是不用方法。这个 agents md 里强调下噢；代码风格的一致性；已去掉 getDefaultData()，对齐 DeptForm 与 codegen form.vue.vm 改为 defaultData 常量，规则写入 AGENTS.md
const defaultData: ExamCertificateTemplateSaveReqVO = {
  name: '',
  organizationName: '',
  backgroundKey: ExamCertificateBackgroundEnum.CLASSIC,
  sealUrl: '',
  noPrefix: '',
  validDays: 0,
  status: CommonStatusEnum.ENABLE,
  remark: ''
}
const formData = ref<ExamCertificateTemplateSaveReqVO>({ ...defaultData })
const formRules = reactive<FormRules>({
  name: [
    { required: true, whitespace: true, message: '模板名称不能为空', trigger: 'blur' },
    { max: 64, message: '模板名称长度不能超过 64 个字符', trigger: 'blur' }
  ],
  organizationName: [
    { required: true, whitespace: true, message: '发证机构不能为空', trigger: 'blur' },
    { max: 128, message: '发证机构长度不能超过 128 个字符', trigger: 'blur' }
  ],
  noPrefix: [
    { required: true, message: '编号前缀不能为空', trigger: 'blur' },
    { pattern: /^[A-Z0-9]{2,12}$/, message: '编号前缀为 2 到 12 位大写字母或数字', trigger: 'blur' }
  ],
  validDays: [{ required: true, message: '有效天数不能为空', trigger: 'blur' }],
  remark: [{ max: 255, message: '备注长度不能超过 255 个字符', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

const previewIssueDate = computed(() => {
  const base = '颁发日期：2026-12-24'
  if (!formData.value.validDays || formData.value.validDays <= 0) {
    return base
  }
  const expire = new Date(Date.UTC(2026, 11, 24 + formData.value.validDays))
  const yyyy = expire.getUTCFullYear()
  const mm = String(expire.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(expire.getUTCDate()).padStart(2, '0')
  return `${base}  有效期至：${yyyy}-${mm}-${dd}`
})

/** 打开表单；copy 为 true 时，复制为新模板 */
async function open(id?: number, copy = false) {
  resetForm()
  dialogVisible.value = true
  if (!id) {
    return
  }
  formLoading.value = true
  try {
    const data = await getCertificateTemplate(id)
    if (!data) {
      message.warning('证书模板不存在或已删除')
      dialogVisible.value = false
      return
    }
    formData.value = {
      ...data,
      id: copy ? undefined : id,
      name: copy ? `${data.name} 副本` : data.name,
      status: copy ? CommonStatusEnum.ENABLE : data.status
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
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
    const data = formData.value
    await (data.id ? updateCertificateTemplate(data) : createCertificateTemplate(data))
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
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="1200">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElRow :gutter="24">
        <ElCol :span="11">
          <ElFormItem label="模板名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入模板名称" />
          </ElFormItem>
          <ElFormItem label="发证机构" prop="organizationName">
            <ElInput v-model="formData.organizationName" placeholder="请输入发证机构" />
          </ElFormItem>
          <ElFormItem label="底图" prop="backgroundKey">
            <div class="flex gap-10px">
              <button
                v-for="item in ExamCertificateBackgroundOptions"
                :key="item.value"
                :aria-pressed="formData.backgroundKey === item.value"
                :class="
                  formData.backgroundKey === item.value
                    ? 'border-[var(--el-color-primary)] text-[var(--el-color-primary)]'
                    : 'border-[var(--el-border-color-lighter)] text-[var(--el-text-color-regular)]'
                "
                class="w-130px cursor-pointer rounded-4px border-2 border-solid bg-[var(--el-bg-color)] p-4px text-12px leading-22px"
                type="button"
                @click="formData.backgroundKey = item.value"
              >
                <img :alt="item.label" :src="backgrounds[item.value]" class="block w-full" />
                <span>{{ item.label }}</span>
              </button>
            </div>
          </ElFormItem>
          <ElFormItem label="印章" prop="sealUrl">
            <div>
              <ImageUpload
                v-model="formData.sealUrl"
                :accept="['png']"
                :max-size="0.2"
                directory="exam"
                height="90px"
                width="90px"
              />
              <!-- TODO @AI：tips 都检查下，agents md； -->
              <div class="text-12px leading-20px text-[var(--el-text-color-secondary)]">
                仅为视觉装饰，不具备电子签章法律效力；PNG 格式，不超过 200KB
              </div>
            </div>
          </ElFormItem>
          <!-- TODO @AI：宽度，批量都检查下 -->
          <ElFormItem label="编号前缀" prop="noPrefix">
            <ElInput
              v-model="formData.noPrefix"
              class="!w-240px"
              placeholder="例如 SAFE"
              @input="formData.noPrefix = formData.noPrefix.toUpperCase()"
            />
          </ElFormItem>
          <ElFormItem label="有效天数" prop="validDays">
            <ElInputNumber
              v-model="formData.validDays"
              :max="3650"
              :min="0"
              :precision="0"
              controls-position="right"
            />
            <!-- TODO @AI：tips 都检查下，agents md； -->
            <!-- TODO @AI：宽度，批量都检查下 -->
            <span class="ml-10px">天，0 表示永久有效</span>
          </ElFormItem>
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" placeholder="请输入备注" type="textarea" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="13">
          <div class="border border-[var(--el-border-color)] border-solid">
            <ExamCertificateView
              v-if="dialogVisible"
              :background-key="formData.backgroundKey"
              :seal-url="formData.sealUrl"
              :texts="{
                ...ExamCertificateExampleTexts,
                certificateNo: `证书编号：${formData.noPrefix || 'SAFE'}20261224000001`,
                issueDate: previewIssueDate,
                organizationName: formData.organizationName || ExamCertificateExampleTexts.organizationName
              }"
            />
          </div>
          <div class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
            实时预览的字体与证书不同，最终效果以下载的证书 PDF 为准
          </div>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
  <!-- TODO DONE @AI：unocss 简化掉？；已改用 UnoCSS 原子类（选中态按条件切换边框与文字颜色），删除整个 <style> 块 -->
</template>
