<!-- 部门新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { DeptSaveReqVO } from '@/api/system/dept'
import type { UserSimpleRespVO } from '@/api/system/user'

import { createDept, getDept, getSimpleDeptList, updateDept } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'SystemDeptForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}部门`)
const formLoading = ref(false)
const defaultData: Partial<DeptSaveReqVO> = {
  parentId: undefined,
  name: '',
  sort: undefined,
  leaderUserId: undefined,
  phone: undefined,
  email: undefined,
  status: CommonStatusEnum.ENABLE
}
const formData = ref<Partial<DeptSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<DeptSaveReqVO>>({
  parentId: [{ required: true, message: '上级部门不能为空', trigger: 'change' }],
  name: [{ required: true, message: '部门名称不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '显示顺序不能为空', trigger: 'blur' }],
  email: [{ type: 'email', message: '请输入正确的邮箱地址', trigger: ['blur', 'change'] }],
  phone: [{ pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const deptTree = ref<Tree[]>([]) // 上级部门选项
const userList = ref<UserSimpleRespVO[]>([]) // 负责人选项

/** 打开表单 */
async function open(id?: number, parentId?: number) {
  resetForm()
  dialogVisible.value = true
  formLoading.value = true
  try {
    if (id) {
      formData.value.id = id
      formData.value = await getDept(id)
    } else if (parentId !== undefined) {
      // 新增下级时，预设上级部门
      formData.value.parentId = parentId
    }
    // 加载负责人选项
    userList.value = await getSimpleUserList()
    // 加载部门树
    await loadDeptTree()
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 加载部门树 */
async function loadDeptTree() {
  const data = await getSimpleDeptList()
  if (data.length === 0 || data.some((dept) => dept.parentId === 0)) {
    deptTree.value = [{ id: 0, name: '顶级部门', children: handleTree(data) }]
  } else {
    deptTree.value = handleTree(data)
  }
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
    const data = formData.value as DeptSaveReqVO
    if (data.id) {
      await updateDept(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createDept(data)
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
  formData.value = { ...defaultData }
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="上级部门" prop="parentId">
        <el-tree-select
          v-model="formData.parentId"
          :data="deptTree"
          :props="defaultProps"
          check-strictly
          default-expand-all
          placeholder="请选择上级部门"
        />
      </el-form-item>
      <el-form-item label="部门名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入部门名称" />
      </el-form-item>
      <el-form-item label="显示顺序" prop="sort">
        <el-input-number
          v-model="formData.sort"
          :min="0"
          controls-position="right"
          placeholder="请输入显示顺序"
        />
      </el-form-item>
      <el-form-item label="负责人" prop="leaderUserId">
        <el-select v-model="formData.leaderUserId" clearable placeholder="请选择负责人">
          <el-option
            v-for="item in userList"
            :key="item.id"
            :label="item.nickname"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="联系电话" prop="phone">
        <el-input v-model="formData.phone" maxlength="11" placeholder="请输入联系电话" />
      </el-form-item>
      <el-form-item label="邮箱" prop="email">
        <el-input v-model="formData.email" maxlength="50" placeholder="请输入邮箱" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="formData.status" clearable placeholder="请选择状态">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
