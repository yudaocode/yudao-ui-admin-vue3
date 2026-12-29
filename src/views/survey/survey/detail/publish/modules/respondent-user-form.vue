<!-- 按员工、部门、岗位批量添加内部填报对象 -->
<script lang="ts" setup>
import type { SurveyRespondentCreateUserListReqVO } from '@/api/survey/survey/respondent'
import type { DeptSimpleRespVO } from '@/api/system/dept'

import { createSurveyRespondentUserList } from '@/api/survey/survey/respondent'
import { getSimpleDeptList } from '@/api/system/dept'
import { handleTree } from '@/utils/tree'
import { PostSelect } from '@/views/system/post/components'
import { UserSelect } from '@/views/system/user/components'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyRespondentUserForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { survey } = useSettingContext()

const dialogVisible = ref(false)
const formLoading = ref(false)
const deptTree = ref<DeptSimpleRespVO[]>([])
const formData = ref<Omit<SurveyRespondentCreateUserListReqVO, 'surveyId'>>({
  userIds: [],
  deptIds: [],
  postIds: []
})
const empty = computed(() => Object.values(formData.value).every((ids) => ids.length === 0))

/** 打开表单 */
async function open() {
  formData.value = { userIds: [], deptIds: [], postIds: [] }
  dialogVisible.value = true
  if (deptTree.value.length === 0) {
    deptTree.value = handleTree(await getSimpleDeptList())
  }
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
    message.success(count > 0 ? `已添加 ${count} 名员工` : '所选员工都已在名单中')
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
      <ElFormItem label="员工">
        <UserSelect
          v-model="formData.userIds"
          multiple
          filterable
          placeholder="请选择员工"
          class="!w-full"
        />
      </ElFormItem>
      <ElFormItem label="部门">
        <ElTreeSelect
          v-model="formData.deptIds"
          :data="deptTree"
          :props="{ label: 'name', children: 'children' }"
          node-key="id"
          multiple
          show-checkbox
          check-strictly
          filterable
          placeholder="请选择部门，包含下级部门的员工"
          class="!w-full"
        />
      </ElFormItem>
      <ElFormItem label="岗位">
        <PostSelect v-model="formData.postIds" multiple filterable class="!w-full" />
      </ElFormItem>
      <div class="pl-80px text-12px leading-20px text-[var(--el-text-color-secondary)]">
        多项条件取并集，单次最多 5000
        人。按当前的部门和岗位展开成员工名单，之后入职或调岗的员工不会自动加入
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
