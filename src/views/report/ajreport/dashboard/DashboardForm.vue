<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="640">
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
        <el-input
          v-model="formData.code"
          :disabled="formType === 'update'"
          placeholder="唯一标识"
        />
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
      <!-- TODO DONE @AI：可见范围，放在最后，其它的也是噢；已挪到最后，DocumentForm 同步（只有这两个表单用到） -->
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
import * as DashboardApi from '@/api/report/ajreport/dashboard'
import type { AjReportVO as ReportVO } from '@/api/report/ajreport/report'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import { AJ_CODE_PATTERN, AJ_REPORT_TYPE, AJ_VIEW_SCOPE } from '../utils/constants'
import ViewScopeFormItems from '../components/ViewScopeFormItems.vue'

/** 大屏的新增、编辑表单：基本信息和可见范围，设计内容在大屏设计器里 */
defineOptions({ name: 'ReportAjDashboardForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const createFormData = (): ReportVO => ({
  id: undefined,
  code: '',
  name: '',
  groupName: '', // 分组暂不在表单展示，留空 TODO DONE @AI：不要 default，按需填写呢。已改为留空（后端可选），DocumentForm 同步
  type: AJ_REPORT_TYPE.DASHBOARD, // 大屏的类型固定 screen
  picUrl: '',
  description: '',
  author: '',
  status: CommonStatusEnum.ENABLE,
  version: undefined,
  viewScope: AJ_VIEW_SCOPE.ALL, // 新建默认全部可见
  viewUserIds: [],
  viewRoleIds: []
})
const formData = ref<ReportVO>(createFormData())
const formRules = reactive({
  name: [
    { required: true, message: '请输入大屏名称', trigger: 'blur' },
    { max: 100, message: '不超过100个字符', trigger: 'blur' }
  ],
  code: [
    // TODO DONE @AI：是不是 disabled 掉，就不用这个校验了噢？检查下；项目未上线、无历史数据，改为普通声明式校验，修改时不再跳过（编码仍禁用）
    { required: true, message: '请输入大屏编码', trigger: 'blur' },
    { max: 50, message: '不超过50个字符', trigger: 'blur' },
    { pattern: AJ_CODE_PATTERN, message: '英文字母、数字或下划线', trigger: 'blur' }
  ],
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
      // TODO DONE @AI：不用 default 吧？相信后端的返回，按照标准的 detail 复制就行了吧。已直接用详情，DocumentForm 同步
      // TODO DONE @AI：接口可能 success(null)（已删除等），null 时提示并关闭弹窗，不回退默认值
      const detail = await DashboardApi.getDashboard(id)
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
    const data: ReportVO = {
      ...formData.value,
      viewUserIds: specified ? formData.value.viewUserIds : [],
      viewRoleIds: specified ? formData.value.viewRoleIds : []
    }
    // TODO DONE @AI：为什么要 created 事件偶尔？已确认去掉（大屏、数据报表一起）：新建后留在列表，仅提示、关闭弹窗、刷新列表；设计仍走列表上的「设计」按钮
    if (formType.value === 'create') {
      await DashboardApi.createDashboard(data)
      message.success(t('common.createSuccess'))
    } else {
      await DashboardApi.updateDashboard(data)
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
