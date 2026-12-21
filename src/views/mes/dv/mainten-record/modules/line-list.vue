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
import { DICT_TYPE, MesDvMaintenStatusEnum, MesDvSubjectTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { DvSubjectSelect } from '@/views/mes/dv/subject/components'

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
async function handleForm(row?: any) {
  formVisible.value = true
  formTitle.value = row ? '编辑明细' : '添加明细'
  if (!row) {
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
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    if (!formData.value.id) {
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
  } catch {
    return
  }
  // 发起删除
  await deleteMaintenRecordLine(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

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
    <ElRow class="mb-10px" v-if="!disabled">
      <ElButton type="primary" plain @click="handleForm()">
        <Icon icon="ep:plus" class="mr-5px" /> 添加明细
      </ElButton>
    </ElRow>
    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="项目名称" align="center" prop="subjectName" />
      <ElTableColumn label="项目内容" align="center" prop="subjectContent" />
      <ElTableColumn label="标准" align="center" prop="subjectStandard" />
      <ElTableColumn label="保养结果" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_MAINTEN_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="异常描述" align="center" prop="result" />
      <ElTableColumn label="操作" align="center" width="130" v-if="!disabled">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm(scope.row)">编辑</ElButton>
          <ElButton link type="danger" @click="handleDelete(scope.row.id)">删除</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />

    <!-- 表单弹窗 -->
    <Dialog :title="formTitle" v-model="formVisible" width="500px">
      <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="80px">
        <ElFormItem label="项目" prop="subjectId">
          <DvSubjectSelect
            v-model="formData.subjectId"
            :subject-type="MesDvSubjectTypeEnum.MAINTENANCE"
          />
        </ElFormItem>
        <ElFormItem label="保养结果" prop="status">
          <ElRadioGroup v-model="formData.status">
            <ElRadio
              v-for="dict in getIntDictOptions(DICT_TYPE.MES_MAINTEN_STATUS)"
              :key="dict.value"
              :value="dict.value"
            >
              {{ dict.label }}
            </ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="异常描述" prop="result">
          <ElInput v-model="formData.result" type="textarea" placeholder="请输入异常描述" />
        </ElFormItem>
        <ElFormItem label="备注" prop="remark">
          <ElInput v-model="formData.remark" type="textarea" placeholder="请输入备注" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="formVisible = false">取 消</ElButton>
        <ElButton type="primary" @click="submitForm" :loading="formLoading">确 定</ElButton>
      </template>
    </Dialog>
  </div>
</template>
