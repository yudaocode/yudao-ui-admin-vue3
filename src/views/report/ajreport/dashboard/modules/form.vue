<!-- 大屏新增和编辑表单：基本信息和可见范围，设计内容在大屏设计器里 -->
<script lang="ts" setup>
import type { AjReportSaveReqVO } from '@/api/report/ajreport/report'
import type { FormInstance } from 'element-plus'

import { ImageUpload } from '@/components/upload'
import { createDashboard, getDashboard, updateDashboard } from '@/api/report/ajreport/dashboard'
import { getIntDictOptions } from '@/utils/dict'
import {
  AJ_CODE_PATTERN,
  AJ_REPORT_TYPE,
  AJ_VIEW_SCOPE,
  CommonStatusEnum,
  DICT_TYPE
} from '@/utils/constants'

import { ViewScopeFormItems } from '../../components'

defineOptions({ name: 'ReportAjDashboardForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const isUpdate = ref(false) // 打开时按入口编号确定，详情未返回或加载失败时仍按编辑处理
const title = computed(() => `${isUpdate.value ? '编辑' : '新增'}大屏`)
const formLoading = ref(false)

/** 创建表单初始数据 */
function createFormData(): AjReportSaveReqVO {
  return {
    id: undefined,
    code: '',
    name: '',
    groupName: '', // 分组暂不在表单展示，留空（后端可选）
    type: AJ_REPORT_TYPE.DASHBOARD, // 大屏的类型固定 screen
    picUrl: '',
    description: '',
    author: '',
    status: CommonStatusEnum.ENABLE,
    version: undefined,
    viewScope: AJ_VIEW_SCOPE.ALL, // 新建默认全部可见
    viewUserIds: [],
    viewRoleIds: []
  }
}

const formData = ref<AjReportSaveReqVO>(createFormData())
const formRules = reactive({
  name: [
    { required: true, message: '请输入大屏名称', trigger: 'blur' },
    { max: 100, message: '不超过100个字符', trigger: 'blur' }
  ],
  code: [
    // 编码修改时禁用，校验规则新增和修改一致
    { required: true, message: '请输入大屏编码', trigger: 'blur' },
    { max: 50, message: '不超过50个字符', trigger: 'blur' },
    { pattern: AJ_CODE_PATTERN, message: '英文字母、数字或下划线', trigger: 'blur' }
  ],
  author: [{ max: 512, message: '不超过512个字符', trigger: 'blur' }],
  description: [{ max: 255, message: '不超过255个字符', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  isUpdate.value = !!id
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      // 直接使用详情；接口可能返回 null（已删除等），此时提示并关闭弹窗，不回退默认值
      const detail = await getDashboard(id)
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
    // 可见范围：选「全部」时不带用户、角色
    const specified = formData.value.viewScope === AJ_VIEW_SCOPE.SPECIFIED
    const data: AjReportSaveReqVO = {
      ...formData.value,
      viewUserIds: specified ? formData.value.viewUserIds : [],
      viewRoleIds: specified ? formData.value.viewRoleIds : []
    }
    // 新增后留在列表，只提示、关闭弹窗、刷新列表；设计走列表上的「设计」按钮
    if (isUpdate.value) {
      await updateDashboard(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createDashboard(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = createFormData()
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="640">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <el-form-item label="大屏名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入大屏名称" />
      </el-form-item>
      <el-form-item label="大屏编码" prop="code">
        <el-input v-model="formData.code" :disabled="isUpdate" placeholder="唯一标识" />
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
        <ImageUpload v-model="formData.picUrl" height="120px" width="200px" />
      </el-form-item>
      <!-- 可见范围：放在表单最后；有更新权限、能打开这张报表的人都可以改 -->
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
