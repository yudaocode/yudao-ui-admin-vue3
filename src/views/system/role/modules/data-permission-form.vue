<script lang="ts" setup>
import type { FormInstance, FormRules, TreeInstance } from 'element-plus'

import type { PermissionAssignRoleDataScopeReqVO } from '@/api/system/permission'
import type { RoleRespVO } from '@/api/system/role'

import { getSimpleDeptList } from '@/api/system/dept'
import { assignRoleDataScope } from '@/api/system/permission'
import { DICT_TYPE, SystemDataScopeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'SystemRoleDataPermissionForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = reactive({
  id: undefined as number | undefined,
  name: '',
  code: '',
  dataScope: undefined as number | undefined,
  dataScopeDeptIds: []
})
const formRules = reactive<FormRules>({
  dataScope: [{ required: true, message: '数据范围不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const deptOptions = ref<any[]>([])
const deptExpand = ref(true)
const treeRef = ref<TreeInstance>()
const treeNodeAll = ref(false)
const checkStrictly = ref(true) // 父子是否联动，为 true 时选中父节点自动选中子节点

/** 打开弹窗 */
async function open(row: RoleRespVO) {
  dialogVisible.value = true
  resetForm()
  // 先加载部门树，否则下面 setChecked 找不到节点
  deptOptions.value = handleTree(await getSimpleDeptList())
  formData.id = row.id
  formData.name = row.name
  formData.code = row.code
  formData.dataScope = row.dataScope
  // DOM 渲染完成后再勾选已有的部门
  await nextTick()
  row.dataScopeDeptIds?.forEach((deptId: number): void => {
    treeRef.value?.setChecked(deptId, true, false)
  })
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  // 非自定义范围时清空部门；自定义范围取部门树勾选，树未挂载时不提交
  let dataScopeDeptIds: number[] = []
  if (formData.dataScope === SystemDataScopeEnum.DEPT_CUSTOM) {
    if (!treeRef.value) {
      return
    }
    dataScopeDeptIds = treeRef.value.getCheckedKeys(false) as number[]
  }
  formLoading.value = true
  try {
    // 提交请求
    const data: PermissionAssignRoleDataScopeReqVO = {
      roleId: formData.id!,
      dataScope: formData.dataScope!,
      dataScopeDeptIds
    }
    await assignRoleDataScope(data)
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  treeNodeAll.value = false
  deptExpand.value = true
  checkStrictly.value = true
  Object.assign(formData, {
    id: undefined,
    name: '',
    code: '',
    dataScope: undefined,
    dataScopeDeptIds: []
  })
  treeRef.value?.setCheckedNodes([])
  formRef.value?.resetFields()
}

/** 全选或全不选部门 */
function handleCheckedTreeNodeAll() {
  treeRef.value?.setCheckedNodes(treeNodeAll.value ? deptOptions.value : [])
}

/** 展开或折叠全部部门 */
function handleCheckedTreeExpand() {
  const nodes = treeRef.value?.store.nodesMap
  if (!nodes) {
    return
  }
  for (let node in nodes) {
    if (nodes[node].expanded === deptExpand.value) {
      continue
    }
    nodes[node].expanded = deptExpand.value
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="数据权限" width="800">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="角色名称">
        <el-tag>{{ formData.name }}</el-tag>
      </el-form-item>
      <el-form-item label="角色标识">
        <el-tag>{{ formData.code }}</el-tag>
      </el-form-item>
      <el-form-item label="权限范围" prop="dataScope">
        <el-select v-model="formData.dataScope">
          <el-option
            v-for="item in getIntDictOptions(DICT_TYPE.SYSTEM_DATA_SCOPE)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <el-form-item
      v-if="formData.dataScope === SystemDataScopeEnum.DEPT_CUSTOM"
      label="部门范围"
      label-width="80px"
    >
      <el-card class="w-full h-400px !overflow-y-scroll" shadow="never">
        <template #header>
          全选/全不选:
          <el-switch
            v-model="treeNodeAll"
            active-text="是"
            inactive-text="否"
            inline-prompt
            @change="handleCheckedTreeNodeAll()"
          />
          全部展开/折叠:
          <el-switch
            v-model="deptExpand"
            active-text="展开"
            inactive-text="折叠"
            inline-prompt
            @change="handleCheckedTreeExpand"
          />
          父子联动(选中父节点，自动选择子节点):
          <el-switch v-model="checkStrictly" active-text="是" inactive-text="否" inline-prompt />
        </template>
        <el-tree
          ref="treeRef"
          :check-strictly="!checkStrictly"
          :data="deptOptions"
          :props="defaultProps"
          default-expand-all
          empty-text="加载中，请稍后"
          node-key="id"
          show-checkbox
        />
      </el-card>
    </el-form-item>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
