<!-- 按员工、部门、角色、岗位批量添加内部填报对象 -->
<script lang="ts" setup>
import type { SurveyRespondentCreateUserListReqVO } from '@/api/survey/survey/respondent'

import { createSurveyRespondentUserList } from '@/api/survey/survey/respondent'
import { cloneDeep } from '@/utils'
import { DeptSelect } from '@/views/system/dept/components'
import { PostSelect } from '@/views/system/post/components'
import { RoleSelect } from '@/views/system/role/components'
import { UserSelect } from '@/views/system/user/components'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyRespondentUserForm' })
const emit = defineEmits<{ success: [] }>()

type UserFormData = Omit<SurveyRespondentCreateUserListReqVO, 'surveyId'>

const MODE_OPTIONS: { label: string; value: keyof UserFormData }[] = [
  { label: '按员工', value: 'userIds' },
  { label: '按部门（含子部门）', value: 'deptIds' },
  { label: '按角色', value: 'roleIds' },
  { label: '按岗位', value: 'postIds' }
]

const message = useMessage()
const { survey } = useSettingContext()

const dialogVisible = ref(false)
const formLoading = ref(false)
const mode = ref<keyof UserFormData>('userIds') // 添加方式，对应提交的字段
const defaultData: UserFormData = {
  userIds: [],
  deptIds: [],
  postIds: [],
  roleIds: []
}
const formData = ref<UserFormData>(cloneDeep(defaultData))
const empty = computed(() => formData.value[mode.value].length === 0)

/** 重置表单；切换添加方式时一并清空，只提交当前方式选择的内容 */
function resetForm() {
  formData.value = cloneDeep(defaultData)
}

/** 打开表单 */
function open() {
  mode.value = 'userIds'
  resetForm()
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  formLoading.value = true
  try {
    // 提交请求
    const count = await createSurveyRespondentUserList({
      ...formData.value,
      surveyId: survey.value.id
    })
    message.success(count > 0 ? `已添加 ${count} 名员工` : '没有新增员工，可能已在名单中或已停用')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="添加员工" width="560">
    <ElForm v-loading="formLoading" label-width="80px">
      <ElFormItem label="添加方式">
        <ElRadioGroup v-model="mode" @change="resetForm">
          <ElRadioButton v-for="item in MODE_OPTIONS" :key="item.value" :value="item.value">
            {{ item.label }}
          </ElRadioButton>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem v-if="mode === 'userIds'" label="员工">
        <UserSelect
          v-model="formData.userIds"
          multiple
          filterable
          placeholder="请选择员工"
          class="!w-full"
        />
      </ElFormItem>
      <ElFormItem v-else-if="mode === 'deptIds'" label="部门">
        <DeptSelect
          v-model="formData.deptIds"
          multiple
          placeholder="请选择部门，包含下级部门的员工"
          class="!w-full"
        />
      </ElFormItem>
      <ElFormItem v-else-if="mode === 'roleIds'" label="角色">
        <RoleSelect v-model="formData.roleIds" multiple class="!w-full" />
      </ElFormItem>
      <ElFormItem v-else label="岗位">
        <PostSelect v-model="formData.postIds" multiple filterable class="!w-full" />
      </ElFormItem>
      <div class="pl-80px text-12px leading-20px text-[var(--el-text-color-secondary)]">
        单次最多 5000 人，已停用的员工不会加入
        <template v-if="mode !== 'userIds'">
          。按当前的人员展开成员工名单，之后入职或调整的员工不会自动加入
        </template>
      </div>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading || empty" @click="submitForm">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
