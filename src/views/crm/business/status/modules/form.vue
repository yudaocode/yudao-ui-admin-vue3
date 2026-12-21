<!-- 商机状态组新增和编辑表单 -->
<script setup lang="ts">
import type { FormInstance, FormRules, TreeInstance } from 'element-plus'

import type { BusinessStatusFormItem, CrmBusinessStatusSaveReqVO } from '@/api/crm/business/status'

import {
  createBusinessStatus,
  DEFAULT_STATUSES,
  getBusinessStatus,
  updateBusinessStatus
} from '@/api/crm/business/status'
import { getSimpleDeptList } from '@/api/system/dept'
import { defaultProps, handleTree } from '@/utils/tree'

/** 表单数据：状态行允许未填写赢单率 */
type BusinessStatusFormData = Omit<CrmBusinessStatusSaveReqVO, 'statuses'> & {
  statuses: BusinessStatusFormItem[]
}

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}商机状态组`)
const formLoading = ref(false)
const formData = ref<BusinessStatusFormData>({
  id: undefined,
  name: '',
  deptIds: [],
  statuses: []
})
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '状态组名不能为空', trigger: 'blur' }],
  statuses: [{ required: true, type: 'array', message: '商机状态集合不能为空' }],
  statusName: [{ required: true, whitespace: true, message: '状态名不能为空', trigger: 'blur' }],
  statusPercent: [
    { required: true, message: '赢单率不能为空', trigger: 'blur' },
    {
      pattern: /^(100(\.0{1,2})?|\d{1,2}(\.\d{1,2})?)$/,
      message: '赢单率范围为 0-100，最多两位小数',
      trigger: 'blur'
    }
  ]
})
const formRef = ref<FormInstance>()
const deptList = ref<Tree[]>([])
const treeRef = ref<TreeInstance>()
const checkStrictly = ref(true) // 是否严格模式，即父子不关联

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data = await getBusinessStatus(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data
      treeRef.value!.setCheckedKeys(formData.value.deptIds!)
      if (formData.value.statuses.length == 0) {
        handleStatusAdd()
      }
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  } else {
    handleStatusAdd()
  }
  // 加载部门树
  deptList.value = handleTree(await getSimpleDeptList())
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
    const data = formData.value as CrmBusinessStatusSaveReqVO
    data.deptIds = treeRef.value!.getCheckedKeys(false) as number[]
    if (!formData.value.id) {
      await createBusinessStatus(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateBusinessStatus(data)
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
function resetForm() {
  checkStrictly.value = true
  formData.value = {
    id: undefined,
    name: '',
    deptIds: [],
    statuses: []
  }
  treeRef.value?.setCheckedNodes([])
  formRef.value?.resetFields()
}

/** 添加阶段 */
function handleStatusAdd() {
  const data = formData.value
  data.statuses.push({
    name: '',
    percent: undefined
  })
}

/** 移除阶段 */
function handleStatusRemove(index: number) {
  const data = formData.value
  data.statuses.splice(index, 1)
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <ElFormItem label="状态组名" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入状态组名" />
      </ElFormItem>
      <ElFormItem label="应用部门" prop="deptIds">
        <template #label>
          <Tooltip message="不选择部门时，默认全公司生效" title="应用部门" />
        </template>
        <ElTree
          ref="treeRef"
          :data="deptList"
          :props="defaultProps"
          :check-strictly="!checkStrictly"
          node-key="id"
          placeholder="请选择归属部门"
          show-checkbox
        />
      </ElFormItem>
      <ElFormItem label="阶段设置" prop="statuses">
        <ElTable border style="width: 100%" :data="formData.statuses.concat(DEFAULT_STATUSES)">
          <ElTableColumn align="center" label="阶段" width="70">
            <template #default="scope">
              <ElText v-if="!scope.row.endStatus">阶段 {{ scope.$index + 1 }}</ElText>
              <ElText v-else>结束</ElText>
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="阶段名称" width="160" prop="name">
            <template #default="{ row, $index }">
              <ElFormItem
                v-if="!row.endStatus"
                :prop="`statuses.${$index}.name`"
                :rules="formRules.statusName"
                class="mb-0px!"
              >
                <ElInput v-model="row.name" placeholder="请输入状态名称" />
              </ElFormItem>
              <ElText v-else>{{ row.name }}</ElText>
            </template>
          </ElTableColumn>
          <ElTableColumn width="140" align="center" label="赢单率（%）" prop="percent">
            <template #default="{ row, $index }">
              <ElFormItem
                v-if="!row.endStatus"
                :prop="`statuses.${$index}.percent`"
                :rules="formRules.statusPercent"
                class="mb-0px!"
              >
                <ElInputNumber
                  v-model="row.percent"
                  placeholder="请输入赢单率"
                  controls-position="right"
                  :min="0"
                  :max="100"
                  :precision="2"
                  class="!w-1/1"
                />
              </ElFormItem>
              <ElText v-else>{{ row.percent }}</ElText>
            </template>
          </ElTableColumn>
          <ElTableColumn label="操作" width="110" align="center">
            <template #default="scope">
              <ElButton
                v-if="!scope.row.endStatus"
                link
                type="primary"
                @click="() => handleStatusAdd()"
              >
                添加
              </ElButton>
              <ElButton
                v-if="!scope.row.endStatus"
                link
                type="danger"
                @click="() => handleStatusRemove(scope.$index)"
                :disabled="formData.statuses.length <= 1"
              >
                删除
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
