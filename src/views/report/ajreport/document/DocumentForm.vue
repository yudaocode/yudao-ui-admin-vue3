<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="640">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <el-form-item label="报表名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入报表名称" />
      </el-form-item>
      <el-form-item label="报表编码" prop="code">
        <el-input
          v-model="formData.code"
          :disabled="formType === 'update'"
          placeholder="唯一标识"
        />
      </el-form-item>
      <el-form-item label="报表类型" prop="type">
        <el-select
          v-model="formData.type"
          :disabled="formType === 'update'"
          placeholder="请选择报表类型"
          class="!w-full"
        >
          <el-option
            v-for="dict in typeOptions"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="制作人" prop="author">
        <el-input v-model="formData.author" placeholder="请输入制作人" />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 4 }"
          placeholder="请输入描述"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="缩略图" prop="picUrl">
        <UploadImg v-model="formData.picUrl" height="120px" width="200px" />
      </el-form-item>
      <!-- 可见范围：有更新权限、能打开这张报表的人都可以改 -->
      <ViewScopeFormItems
        v-model:view-scope="formData.viewScope"
        v-model:view-user-ids="formData.viewUserIds"
        v-model:view-role-ids="formData.viewRoleIds"
      />
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import { UploadImg } from '@/components/UploadFile'
import * as DocumentApi from '@/api/report/ajreport/document'
import type { AjReportVO } from '@/api/report/ajreport/report'
import { DICT_TYPE, getIntDictOptions, getStrDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import {
  AJ_CODE_PATTERN,
  AJ_DOCUMENT_TYPES,
  AJ_REPORT_TYPE,
  AJ_VIEW_SCOPE
} from '../utils/constants'
import ViewScopeFormItems from '../components/ViewScopeFormItems.vue'

/** 数据报表（Excel、Word、PDF）的新增、编辑表单；基本信息和可见范围，设计内容在各类型设计器里 */
defineOptions({ name: 'ReportAjDocumentForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
/** 类型下拉：只列 Excel、Word、PDF（字典里还有大屏） */
const typeOptions = computed(() =>
  getStrDictOptions(DICT_TYPE.REPORT_AJ_REPORT_TYPE).filter((dict) =>
    AJ_DOCUMENT_TYPES.includes(dict.value)
  )
)
const createFormData = (): AjReportVO => ({
  id: undefined,
  code: '',
  name: '',
  groupName: '', // 分组暂不在表单展示，留空
  type: AJ_REPORT_TYPE.EXCEL,
  picUrl: '',
  description: '',
  author: '',
  status: CommonStatusEnum.ENABLE,
  version: undefined,
  viewScope: AJ_VIEW_SCOPE.ALL, // 新建默认全部可见
  viewUserIds: [],
  viewRoleIds: []
})
const formData = ref<AjReportVO>(createFormData())
const formRules = reactive({
  name: [
    { required: true, message: '请输入报表名称', trigger: 'blur' },
    { max: 100, message: '不超过100个字符', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入报表编码', trigger: 'blur' },
    { max: 50, message: '不超过50个字符', trigger: 'blur' },
    { pattern: AJ_CODE_PATTERN, message: '英文字母、数字或下划线', trigger: 'blur' }
  ],
  type: [{ required: true, message: '请选择报表类型', trigger: 'change' }],
  author: [{ max: 512, message: '不超过512个字符', trigger: 'blur' }],
  description: [{ max: 255, message: '不超过255个字符', trigger: 'blur' }]
})
const formRef = ref() // 表单 Ref

/** 打开弹窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      const detail = await DocumentApi.getDocument(id)
      if (!detail) {
        message.error('报表不存在')
        dialogVisible.value = false
        return
      }
      formData.value = detail
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  if (!formRef) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  // 提交请求
  formLoading.value = true
  try {
    // 可见范围：选「全部」时不带用户、角色
    const specified = formData.value.viewScope === AJ_VIEW_SCOPE.SPECIFIED
    const data: AjReportVO = {
      ...formData.value,
      viewUserIds: specified ? formData.value.viewUserIds : [],
      viewRoleIds: specified ? formData.value.viewRoleIds : []
    }
    if (formType.value === 'create') {
      await DocumentApi.createDocument(data)
      message.success(t('common.createSuccess'))
    } else {
      await DocumentApi.updateDocument(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.value = createFormData()
  formRef.value?.resetFields()
}
</script>
