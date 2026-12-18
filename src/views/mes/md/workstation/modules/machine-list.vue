<!-- 工作站设备资源列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesMdWorkstationMachineRespVO,
  MesMdWorkstationMachineSaveReqVO
} from '@/api/mes/md/workstation/machine'

import {
  createWorkstationMachine,
  deleteWorkstationMachine,
  getWorkstationMachineList
} from '@/api/mes/md/workstation/machine'
import { DvMachinerySelect } from '@/views/mes/dv/machinery/components'

defineOptions({ name: 'WorkstationMachineList' })

const props = defineProps<{
  workstationId: number // 工作站编号
  formType: string // 业务表单的类型
}>()

const { t } = useI18n()
const message = useMessage()
const isDetail = computed(() => props.formType === 'detail')

const loading = ref(false)
const list = ref<MesMdWorkstationMachineRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getWorkstationMachineList(props.workstationId)
  } finally {
    loading.value = false
  }
}

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}设备`)
const formLoading = ref(false)
const formData = ref({
  id: undefined as number | undefined,
  workstationId: undefined as number | undefined,
  machineryId: undefined as number | undefined,
  quantity: 1,
  remark: undefined as string | undefined
})
const formRules = reactive<FormRules>({
  machineryId: [{ required: true, message: '设备不能为空', trigger: 'blur' }],
  quantity: [{ required: true, message: '数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 添加设备 */
function handleForm() {
  dialogVisible.value = true
  resetForm()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef) {
    return
  }
  const valid = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesMdWorkstationMachineSaveReqVO
    await createWorkstationMachine(data)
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
    workstationId: props.workstationId,
    machineryId: undefined,
    quantity: 1,
    remark: undefined
  }
  formRef.value?.resetFields()
}

/** 删除设备 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteWorkstationMachine(id)
    message.success('删除成功')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 监听 workstationId 变化，加载列表 */
watch(
  () => props.workstationId,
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
    <el-button
      type="primary"
      plain
      size="small"
      @click="handleForm()"
      class="mb-10px"
      v-if="!isDetail"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 添加设备
    </el-button>
    <!-- 列表 -->
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true" border>
      <el-table-column label="设备编号" align="center" prop="machineryId" />
      <el-table-column label="设备名称" align="center" prop="machineryName" />
      <el-table-column label="数量" align="center" prop="quantity" width="100" />
      <el-table-column label="备注" align="center" prop="remark" />
      <el-table-column label="操作" align="center" width="80" v-if="!isDetail">
        <template #default="scope">
          <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 表单弹窗 -->
    <Dialog :title="title" v-model="dialogVisible" width="500px">
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="80px"
        v-loading="formLoading"
      >
        <el-form-item label="设备" prop="machineryId">
          <DvMachinerySelect
            v-model="formData.machineryId"
            placeholder="请选择设备"
            class="!w-1/1"
          />
        </el-form-item>
        <el-form-item label="数量" prop="quantity">
          <el-input-number
            v-model="formData.quantity"
            :min="1"
            controls-position="right"
            class="!w-1/1"
          />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
        <el-button @click="dialogVisible = false">取 消</el-button>
      </template>
    </Dialog>
  </div>
</template>
