<!-- 点检保养方案项目清单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesDvCheckPlanSubjectRespVO,
  MesDvCheckPlanSubjectSaveReqVO
} from '@/api/mes/dv/check-plan/subject'

import {
  createCheckPlanSubject,
  deleteCheckPlanSubject,
  getCheckPlanSubjectListByPlan
} from '@/api/mes/dv/check-plan/subject'
import { DICT_TYPE } from '@/utils/constants'
import { DvSubjectSelect } from '@/views/mes/dv/subject/components'

defineOptions({ name: 'CheckPlanSubjectList' })

const props = defineProps<{
  planId: number // 方案编号
  formType: string // 表单类型
  planType?: number // 方案类型，用于过滤可选项目
}>()

const { t } = useI18n()
const message = useMessage()

const isUpdate = computed(() => ['create', 'update'].includes(props.formType))

const loading = ref(false)
const list = ref<MesDvCheckPlanSubjectRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getCheckPlanSubjectListByPlan(props.planId)
  } finally {
    loading.value = false
  }
}

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const formData = ref({
  id: undefined as number | undefined,
  planId: undefined as number | undefined,
  subjectId: undefined as number | undefined,
  remark: undefined as string | undefined
})
const formRules = reactive<FormRules>({
  subjectId: [{ required: true, message: '项目不能为空', trigger: 'blur' }]
})

/** 添加项目 */
async function handleForm(type: string) {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  resetForm()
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
    const data = formData.value as MesDvCheckPlanSubjectSaveReqVO
    await createCheckPlanSubject(data)
    message.success(t('common.createSuccess'))
    dialogVisible.value = false
    // 刷新列表
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    planId: props.planId,
    subjectId: undefined,
    remark: undefined
  }
  formRef.value?.resetFields()
}

/** 删除项目 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteCheckPlanSubject(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

watch(
  () => props.planId,
  (val) => {
    if (val) {
      handleRefresh()
    }
  },
  { immediate: true }
)
</script>

<template>
  <div>
    <!-- 操作栏 -->
    <ElButton
      v-if="isUpdate"
      type="primary"
      plain
      size="small"
      @click="handleForm('create')"
      class="mb-10px"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 添加项目
    </ElButton>
    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true" border>
      <ElTableColumn label="项目编码" align="center" prop="subjectCode" min-width="120" />
      <ElTableColumn label="项目名称" align="center" prop="subjectName" min-width="150" />
      <ElTableColumn label="项目类型" align="center" prop="subjectType" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_DV_SUBJECT_TYPE" :value="scope.row.subjectType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="项目内容" align="center" prop="subjectContent" min-width="150" />
      <ElTableColumn label="标准" align="center" prop="subjectStandard" min-width="120" />
      <ElTableColumn v-if="isUpdate" label="操作" align="center" width="80">
        <template #default="scope">
          <ElButton link type="danger" @click="handleDelete(scope.row.id)">删除</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <!-- 表单弹窗 -->
    <Dialog :title="dialogTitle" v-model="dialogVisible" width="500px">
      <ElForm
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="80px"
        v-loading="formLoading"
      >
        <ElFormItem label="项目" prop="subjectId">
          <DvSubjectSelect v-model="formData.subjectId" :subject-type="planType" />
        </ElFormItem>
        <ElFormItem label="备注" prop="remark">
          <ElInput v-model="formData.remark" type="textarea" placeholder="请输入备注" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
        <ElButton @click="dialogVisible = false">取 消</ElButton>
      </template>
    </Dialog>
  </div>
</template>
