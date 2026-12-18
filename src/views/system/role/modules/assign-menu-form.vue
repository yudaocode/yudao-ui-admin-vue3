<script lang="ts" setup>
import type { FormInstance, TreeInstance } from 'element-plus'

import type { PermissionAssignRoleMenuReqVO } from '@/api/system/permission'
import type { RoleRespVO } from '@/api/system/role'

import { getSimpleMenuList } from '@/api/system/menu'
import { assignRoleMenu, getRoleMenuList } from '@/api/system/permission'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'SystemRoleAssignMenuForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = reactive({
  id: undefined as number | undefined,
  name: '',
  code: '',
  menuIds: [] as number[]
})
const formRef = ref<FormInstance>()
const menuOptions = ref<any[]>([])
const menuExpand = ref(false)
const treeRef = ref<TreeInstance>()
const treeNodeAll = ref(false)

/** 打开弹窗 */
async function open(row: RoleRespVO) {
  dialogVisible.value = true
  resetForm()
  formData.id = row.id
  formData.name = row.name
  formData.code = row.code
  formLoading.value = true
  try {
    // 先加载菜单树，否则下面 setChecked 找不到节点
    menuOptions.value = handleTree(await getSimpleMenuList())
    formData.menuIds = await getRoleMenuList(row.id)
    // 勾选角色已有的菜单
    formData.menuIds.forEach((menuId: number) => {
      treeRef.value?.setChecked(menuId, true, false)
    })
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value || !treeRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data: PermissionAssignRoleMenuReqVO = {
      roleId: formData.id!,
      menuIds: [
        ...(treeRef.value.getCheckedKeys(false) as number[]),
        ...(treeRef.value.getHalfCheckedKeys() as number[])
      ]
    }
    await assignRoleMenu(data)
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
  menuExpand.value = false
  Object.assign(formData, {
    id: undefined,
    name: '',
    code: '',
    menuIds: []
  })
  treeRef.value?.setCheckedNodes([])
  formRef.value?.resetFields()
}

/** 全选或全不选菜单 */
function handleCheckedTreeNodeAll() {
  treeRef.value?.setCheckedNodes(treeNodeAll.value ? menuOptions.value : [])
}

/** 展开或折叠全部菜单 */
function handleCheckedTreeExpand() {
  const nodes = treeRef.value?.store.nodesMap
  if (!nodes) {
    return
  }
  for (let node in nodes) {
    if (nodes[node].expanded === menuExpand.value) {
      continue
    }
    nodes[node].expanded = menuExpand.value
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="菜单权限">
    <el-form ref="formRef" v-loading="formLoading" :model="formData" label-width="80px">
      <el-form-item label="角色名称">
        <el-tag>{{ formData.name }}</el-tag>
      </el-form-item>
      <el-form-item label="角色标识">
        <el-tag>{{ formData.code }}</el-tag>
      </el-form-item>
      <el-form-item label="菜单权限">
        <el-card class="w-full h-400px !overflow-y-scroll" shadow="never">
          <template #header>
            全选/全不选:
            <el-switch
              v-model="treeNodeAll"
              active-text="是"
              inactive-text="否"
              inline-prompt
              @change="handleCheckedTreeNodeAll"
            />
            全部展开/折叠:
            <el-switch
              v-model="menuExpand"
              active-text="展开"
              inactive-text="折叠"
              inline-prompt
              @change="handleCheckedTreeExpand"
            />
          </template>
          <el-tree
            ref="treeRef"
            :data="menuOptions"
            :props="defaultProps"
            empty-text="加载中，请稍候"
            node-key="id"
            show-checkbox
          />
        </el-card>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
