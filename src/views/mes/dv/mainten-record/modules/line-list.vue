<!-- 设备保养记录明细列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesDvMaintenRecordLinePageReqVO,
  MesDvMaintenRecordLineRespVO
} from '@/api/mes/dv/mainten-record/line'

import {
  createMaintenRecordLine,
  deleteMaintenRecordLine,
  getMaintenRecordLinePage,
  updateMaintenRecordLine
} from '@/api/mes/dv/mainten-record/line'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { DvSubjectSelect } from '@/views/mes/dv/subject/components'
import { MesDvMaintenStatusEnum } from '@/views/mes/utils/constants'

defineOptions({ name: 'MaintenRecordLineList' })

const props = defineProps<{
  recordId: number
  disabled?: boolean
}>()

const message = useMessage()
const { t } = useI18n()

const loading = ref(false)
const list = ref<MesDvMaintenRecordLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesDvMaintenRecordLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  recordId: props.recordId
})

// 表单相关
const formVisible = ref(false)
const formTitle = ref('')
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const formRef = ref<FormInstance>()
const formData = ref<any>({})
const formRules = reactive<FormRules>({
  subjectId: [{ required: true, message: '项目不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '保养结果不能为空', trigger: 'blur' }]
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMaintenRecordLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 新增或编辑保养明细 */
async function handleForm(type: string, row?: any) {
  formVisible.value = true
  formTitle.value = type === 'create' ? '添加明细' : '编辑明细'
  formType.value = type
  if (type === 'create') {
    formData.value = {
      recordId: props.recordId,
      subjectId: undefined,
      status: MesDvMaintenStatusEnum.NORMAL,
      result: '',
      remark: ''
    }
  } else {
    formData.value = { ...row }
  }
  formRef.value?.resetFields()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value!.validate()
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求
    if (formType.value === 'create') {
      await createMaintenRecordLine(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateMaintenRecordLine(formData.value)
      message.success(t('common.updateSuccess'))
    }
    formVisible.value = false
    // 刷新列表
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 删除保养明细 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteMaintenRecordLine(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 监听记录编号变化 */
watch(
  () => props.recordId,
  (val) => {
    if (val) {
      queryParams.recordId = val
      handleRefresh()
    }
  },
  { immediate: true }
)
</script>

<template>
  <div class="overflow-hidden">
    <!-- 操作栏 -->
    <el-row class="mb-10px" v-if="!disabled">
      <el-button type="primary" plain @click="handleForm('create')">
        <Icon icon="ep:plus" class="mr-5px" /> 添加明细
      </el-button>
    </el-row>
    <!-- 列表 -->
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="项目名称" align="center" prop="subjectName" />
      <el-table-column label="项目内容" align="center" prop="subjectContent" />
      <el-table-column label="标准" align="center" prop="subjectStandard" />
      <el-table-column label="保养结果" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_MAINTEN_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="异常描述" align="center" prop="result" />
      <el-table-column label="操作" align="center" width="130" v-if="!disabled">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('update', scope.row)">编辑</el-button>
          <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />

    <!-- 表单弹窗 -->
    <Dialog :title="formTitle" v-model="formVisible" width="500px">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="80px">
        <el-form-item label="项目" prop="subjectId">
          <DvSubjectSelect v-model="formData.subjectId" />
        </el-form-item>
        <el-form-item label="保养结果" prop="status">
          <el-radio-group v-model="formData.status">
            <el-radio
              v-for="dict in getIntDictOptions(DICT_TYPE.MES_MAINTEN_STATUS)"
              :key="dict.value"
              :value="dict.value"
            >
              {{ dict.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="异常描述" prop="result">
          <el-input v-model="formData.result" type="textarea" placeholder="请输入异常描述" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取 消</el-button>
        <el-button type="primary" @click="submitForm" :loading="formLoading">确 定</el-button>
      </template>
    </Dialog>
  </div>
</template>
