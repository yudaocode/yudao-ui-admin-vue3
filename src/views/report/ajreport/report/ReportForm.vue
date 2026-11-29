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
            v-for="dict in getStrDictOptions(DICT_TYPE.REPORT_AJ_REPORT_TYPE)"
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
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import { UploadImg } from '@/components/UploadFile'
import * as ReportApi from '@/api/report/ajreport/report'
import { DICT_TYPE, getIntDictOptions, getStrDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import { AJ_CODE_PATTERN, AJ_REPORT_TYPE } from '../utils/constants'

defineOptions({ name: 'ReportAjReportForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const createFormData = (): ReportApi.AjReportVO => ({
  id: undefined,
  code: '',
  name: '',
  groupName: 'default', // 分组源里不展示，固定默认值
  type: AJ_REPORT_TYPE.DASHBOARD,
  picUrl: '',
  description: '',
  author: '',
  status: CommonStatusEnum.ENABLE,
  version: undefined
})
const formData = ref<ReportApi.AjReportVO>(createFormData())
const formRules = reactive({
  name: [
    { required: true, message: '请输入报表名称', trigger: 'blur' },
    { max: 100, message: '不超过100个字符', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入报表编码', trigger: 'blur' },
    {
      // 编码修改时不可改，历史数据不再校验格式和长度
      validator: (_rule: any, value: string, callback: (error?: Error) => void) => {
        if (formType.value === 'update' || !value) return callback()
        if (value.length > 50) return callback(new Error('不超过50个字符'))
        if (!AJ_CODE_PATTERN.test(value)) return callback(new Error('英文字母、数字或下划线'))
        callback()
      },
      trigger: 'blur'
    }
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
      formData.value = await ReportApi.getReport(id)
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
    const data = formData.value
    if (formType.value === 'create') {
      await ReportApi.createReport(data)
      message.success(t('common.createSuccess'))
    } else {
      await ReportApi.updateReport(data)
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
