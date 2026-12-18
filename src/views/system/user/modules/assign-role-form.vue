<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { RoleRespVO } from '@/api/system/role'
import type { UserRespVO } from '@/api/system/user'

import { assignUserRole, getUserRoleList } from '@/api/system/permission'
import { getSimpleRoleList } from '@/api/system/role'

defineOptions({ name: 'SystemUserAssignRoleForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref(buildDefaultData())
const formRef = ref<FormInstance>()
const roleList = ref<RoleRespVO[]>([])

/** 构建表单默认值，含数组字段，每次返回新对象 */
function buildDefaultData() {
  return {
    id: -1,
    nickname: '',
    username: '',
    roleIds: [] as number[]
  }
}

/** 打开表单 */
async function open(row: UserRespVO) {
  resetForm()
  dialogVisible.value = true
  formData.value.id = row.id
  formData.value.username = row.username
  formData.value.nickname = row.nickname
  // 加载用户已分配的角色
  formLoading.value = true
  try {
    formData.value.roleIds = await getUserRoleList(row.id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
  // 加载角色选项
  roleList.value = await getSimpleRoleList()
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
  formLoading.value = true
  try {
    // 提交请求
    await assignUserRole({
      userId: formData.value.id,
      roleIds: formData.value.roleIds
    })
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
  formData.value = buildDefaultData()
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="分配角色">
    <el-form ref="formRef" v-loading="formLoading" :model="formData" label-width="80px">
      <el-form-item label="用户名称">
        <el-input v-model="formData.username" :disabled="true" />
      </el-form-item>
      <el-form-item label="用户昵称">
        <el-input v-model="formData.nickname" :disabled="true" />
      </el-form-item>
      <el-form-item label="角色">
        <el-select v-model="formData.roleIds" multiple placeholder="请选择角色">
          <el-option v-for="item in roleList" :key="item.id" :label="item.name" :value="item.id" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
