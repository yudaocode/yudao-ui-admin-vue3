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
  } catch {
    return
  }
  // 发起删除
  await deleteTeamMember(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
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
  const valid = await formRef.value?.validate(() => undefined)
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
    <ElButton
      v-if="isEditable"
      type="primary"
      plain
      size="small"
      @click="handleForm()"
      class="mb-10px"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 添加成员
    </ElButton>
    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true" border>
      <ElTableColumn label="用户编号" align="center" prop="userId" width="100" />
      <ElTableColumn label="用户昵称" align="center" prop="nickname" min-width="120" />
      <ElTableColumn label="手机号" align="center" prop="telephone" min-width="120" />
      <ElTableColumn label="备注" align="center" prop="remark" min-width="150" />
      <ElTableColumn v-if="isEditable" label="操作" align="center" width="80">
        <template #default="scope">
          <ElButton link type="danger" @click="handleDelete(scope.row.id)">删除</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <!-- 表单弹窗 -->
    <Dialog title="添加成员" v-model="dialogVisible" width="500px">
      <ElForm
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="80px"
        v-loading="formLoading"
      >
        <ElFormItem label="用户" prop="userId">
          <ElSelect v-model="formData.userId" placeholder="请选择用户" filterable class="!w-1/1">
            <ElOption
              v-for="user in userList"
              :key="user.id"
              :label="user.nickname"
              :value="user.id"
            />
          </ElSelect>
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
