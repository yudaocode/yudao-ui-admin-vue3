<!-- 项目成员新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PmsProjectMemberRespVO } from '@/api/pms/pm/project/member'

import { updateProjectMemberList } from '@/api/pms/pm/project/member'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { PmsProjectMemberLevel } from '@/views/pms/pm/utils/constants'
import { UserSelectV2 } from '@/views/system/user/components'

defineOptions({ name: 'PmsProjectMemberForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formType = ref<'create' | 'update'>('create')
const projectName = ref('')
const title = computed(
  () => `${projectName.value} - ${formType.value === 'create' ? '新增成员' : '修改成员'}`
)
const formLoading = ref(false)
const projectId = ref<number>()
const currentMember = ref<PmsProjectMemberRespVO>()
const existingUserIds = ref<number[]>([]) // 已加入项目的用户编号
const formData = ref(getDefaultFormData())
const formRules = reactive<FormRules>({
  userIds: [{ required: true, message: '请选择项目成员', trigger: 'change' }],
  level: [{ required: true, message: '请选择权限级别', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const assignableLevelOptions = getIntDictOptions(DICT_TYPE.PMS_PROJECT_MEMBER_LEVEL).filter(
  (option) => option.value !== PmsProjectMemberLevel.OWNER
)

/** 打开表单 */
function open(
  type: 'create' | 'update',
  id: number,
  name: string,
  memberList: PmsProjectMemberRespVO[],
  member?: PmsProjectMemberRespVO
) {
  dialogVisible.value = true
  resetForm()
  formType.value = type
  projectName.value = name
  projectId.value = id
  currentMember.value = member
  existingUserIds.value = memberList.map((item) => item.userId)
  formData.value.userIds = member ? [member.userId] : []
  formData.value.level = member?.level || PmsProjectMemberLevel.WRITE
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value || !projectId.value) return
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求
    await updateProjectMemberList(
      projectId.value,
      formData.value.userIds.map((userId) => ({ userId, level: formData.value.level }))
    )
    message.success(formType.value === 'create' ? '成员添加成功' : '成员修改成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  projectId.value = undefined
  currentMember.value = undefined
  existingUserIds.value = []
  formData.value = getDefaultFormData()
  formRef.value?.resetFields()
}

/** 获得默认表单数据 */
function getDefaultFormData() {
  return {
    userIds: [] as number[],
    level: PmsProjectMemberLevel.WRITE as number
  }
}

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="560px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="88px"
    >
      <el-form-item v-if="formType === 'create'" label="项目成员" prop="userIds">
        <UserSelectV2
          v-model="formData.userIds"
          :disabled-ids="existingUserIds"
          :multiple="true"
          placeholder="请选择需要加入项目的用户"
        />
      </el-form-item>
      <el-form-item v-else label="项目成员">
        <div class="flex items-center gap-8px">
          <el-avatar :size="30" :src="currentMember?.avatar">
            {{ currentMember?.nickname?.slice(0, 1) }}
          </el-avatar>
          <span>{{ currentMember?.nickname || `用户 #${currentMember?.userId}` }}</span>
        </div>
      </el-form-item>
      <el-form-item label="权限级别" prop="level">
        <el-select v-model="formData.level" class="!w-100%" placeholder="请选择权限级别">
          <el-option
            v-for="option in assignableLevelOptions"
            :key="option.value"
            :label="option.label"
            :value="option.value"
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
