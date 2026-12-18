<!-- 班组成员列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesCalTeamMemberRespVO, MesCalTeamMemberSaveReqVO } from '@/api/mes/cal/team/member'
import type { UserSimpleRespVO } from '@/api/system/user'

import {
  createTeamMember,
  deleteTeamMember,
  getTeamMemberListByTeam
} from '@/api/mes/cal/team/member'
import { getSimpleUserList } from '@/api/system/user'

defineOptions({ name: 'CalTeamMemberList' })

const props = defineProps<{
  teamId: number // 班组编号
  formType: string // 表单类型：create / update / detail
}>()

const message = useMessage()

const isEditable = computed(() => ['create', 'update'].includes(props.formType))

const loading = ref(false)
const list = ref<MesCalTeamMemberRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getTeamMemberListByTeam(props.teamId)
  } finally {
    loading.value = false
  }
}

/** 删除班组成员 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteTeamMember(id)
    message.success('删除成功')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const userList = ref<UserSimpleRespVO[]>([])
const formData = ref({
  teamId: undefined as number | undefined,
  userId: undefined as number | undefined,
  remark: undefined as string | undefined
})
const formRules = reactive<FormRules>({
  userId: [{ required: true, message: '用户不能为空', trigger: 'change' }]
})

/** 添加班组成员 */
async function handleForm() {
  dialogVisible.value = true
  formData.value = { teamId: props.teamId, userId: undefined, remark: undefined }
  formRef.value?.resetFields()
  userList.value = await getSimpleUserList()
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
    await createTeamMember(formData.value as MesCalTeamMemberSaveReqVO)
    message.success('添加成功')
    dialogVisible.value = false
    // 刷新列表
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 监听 teamId 变化，加载列表 */
watch(
  () => props.teamId,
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
      v-if="isEditable"
      type="primary"
      plain
      size="small"
      @click="handleForm()"
      class="mb-10px"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 添加成员
    </el-button>
    <!-- 列表 -->
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true" border>
      <el-table-column label="用户编号" align="center" prop="userId" width="100" />
      <el-table-column label="用户昵称" align="center" prop="nickname" min-width="120" />
      <el-table-column label="手机号" align="center" prop="telephone" min-width="120" />
      <el-table-column label="备注" align="center" prop="remark" min-width="150" />
      <el-table-column v-if="isEditable" label="操作" align="center" width="80">
        <template #default="scope">
          <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 表单弹窗 -->
    <Dialog title="添加成员" v-model="dialogVisible" width="500px">
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="80px"
        v-loading="formLoading"
      >
        <el-form-item label="用户" prop="userId">
          <el-select v-model="formData.userId" placeholder="请选择用户" filterable class="!w-1/1">
            <el-option
              v-for="user in userList"
              :key="user.id"
              :label="user.nickname"
              :value="user.id"
            />
          </el-select>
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
