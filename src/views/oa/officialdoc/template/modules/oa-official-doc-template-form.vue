<script setup lang="ts">
import type { OaOfficialDocTemplateSaveReqVO } from '@/api/oa/officialdoc/template'
import type { FormInstance, FormRules } from 'element-plus'
import {
  createOfficialDocTemplate,
  getOfficialDocTemplate,
  updateOfficialDocTemplate
} from '@/api/oa/officialdoc/template'
import { getIntDictOptions } from '@/utils/dict'
import { DICT_TYPE, CommonStatusEnum, OaOfficialDocSeparatorType } from '@/utils/constants'

defineOptions({ name: 'OaOfficialDocTemplateForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件，用于操作成功后的回调

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗是否展示
const dialogTitle = ref('') // 弹窗标题
const formLoading = ref(false) // 表单加载中：1）修改时的数据加载；2）提交的按钮禁用
const formData = ref<OaOfficialDocTemplateSaveReqVO>({
  id: undefined,
  name: '',
  authorityName: '',
  fontSize: 36,
  noPrefix: '',
  sealPicUrl: '',
  separatorType: OaOfficialDocSeparatorType.SINGLE,
  status: CommonStatusEnum.ENABLE,
  sort: 0,
  remark: ''
})
const formRules = reactive<FormRules>({
  name: [
    { required: true, message: '模板名称不能为空', trigger: 'blur' },
    { max: 128, message: '模板名称长度不能超过 128 个字符', trigger: 'blur' }
  ],
  authorityName: [
    { required: true, message: '机关/公司名称不能为空', trigger: 'blur' },
    { max: 255, message: '红头名称长度不能超过 255 个字符', trigger: 'blur' }
  ],
  fontSize: [{ required: true, message: '名称字号不能为空', trigger: 'change' }],
  separatorType: [{ required: true, message: '分隔线样式不能为空', trigger: 'change' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
  sort: [{ required: true, message: '排序不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>() // 表单 Ref

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getOfficialDocTemplate(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createOfficialDocTemplate(formData.value)
    } else {
      await updateOfficialDocTemplate(formData.value)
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
  formData.value = {
    id: undefined,
    name: '',
    authorityName: '',
    fontSize: 36,
    noPrefix: '',
    sealPicUrl: '',
    separatorType: OaOfficialDocSeparatorType.SINGLE,
    status: CommonStatusEnum.ENABLE,
    sort: 0,
    remark: ''
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="900px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="模板名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入模板名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="机关/公司名称" prop="authorityName">
            <ElInput v-model="formData.authorityName" placeholder="请输入机关/公司名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="名称字号" prop="fontSize">
            <ElInputNumber v-model="formData.fontSize" :min="18" :max="72" class="!w-1/1" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="字号前缀" prop="noPrefix">
            <ElInput v-model="formData.noPrefix" placeholder="请输入字号前缀" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="印章图片" prop="sealPicUrl">
            <ImageUpload v-model="formData.sealPicUrl!" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="分隔线样式" prop="separatorType">
            <ElSelect
              v-model="formData.separatorType"
              placeholder="请选择分隔线样式"
              class="!w-1/1"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_OFFICIAL_DOC_SEPARATOR_TYPE)"
                :key="dict.value"
                :value="dict.value"
                :label="dict.label"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="状态" prop="status">
            <ElSelect v-model="formData.status" placeholder="请选择状态" class="!w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :value="dict.value"
                :label="dict.label"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="排序" prop="sort">
            <ElInputNumber v-model="formData.sort" :min="0" class="!w-1/1" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" placeholder="请输入备注" type="textarea" :rows="3" />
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
