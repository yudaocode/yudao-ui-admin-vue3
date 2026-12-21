<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { FmsAccountSetRespVO } from '@/api/fms/config/account-set'
import type { FmsAccountUserRespVO } from '@/api/fms/config/account-user'
import type { UserRespVO } from '@/api/system/user'

import { getAccountUserList, updateAccountUserList } from '@/api/fms/config/account-user'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { UserDialogSelect } from '@/views/system/user/components'

defineOptions({ name: 'FmsAccountSetMemberForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false) // 账套授权弹窗的是否展示
const formLoading = ref(false) // 成员列表加载和表单提交的加载中
const accountSet = ref<FmsAccountSetRespVO>()
const memberList = ref<FmsAccountUserRespVO[]>([])
const memberUserIds = computed(() => memberList.value.map((member) => member.userId)) // 已授权用户编号
const addDialogVisible = ref(false)
const addFormData = ref({
  userIds: [] as number[],
  level: undefined as number | undefined
})
const addFormRules = reactive<FormRules>({
  userIds: [{ required: true, message: '请选择需要添加的用户', trigger: 'change' }],
  level: [{ required: true, message: '请选择权限级别', trigger: 'change' }]
})
const addFormRef = ref<FormInstance>()
const addUserList = ref<UserRespVO[]>([])

/** 打开账套授权弹窗 */
async function open(row: FmsAccountSetRespVO) {
  dialogVisible.value = true
  accountSet.value = row
  formLoading.value = true
  try {
    memberList.value = await getAccountUserList(row.id)
  } finally {
    formLoading.value = false
  }
}

/** 保存账套成员及其权限级别 */
async function submitForm() {
  if (!accountSet.value) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    await updateAccountUserList({
      accountSetId: accountSet.value.id,
      members: memberList.value.map((member) => ({
        userId: member.userId,
        level: member.level
      }))
    })
    message.success('账套授权已保存')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 移出账套成员 */
function handleRemove(index: number) {
  memberList.value.splice(index, 1)
}

/** 打开添加成员弹窗 */
function openAddForm() {
  addDialogVisible.value = true
  resetAddForm()
}

/** 记录用户选择器返回的用户信息 */
function handleAddUserChange(users: UserRespVO | UserRespVO[] | undefined) {
  addUserList.value = Array.isArray(users) ? users : users ? [users] : []
}

/** 提交添加成员表单 */
async function submitAddForm() {
  // 校验表单
  const valid = await addFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 添加成员
  addUserList.value.forEach((user) => {
    memberList.value.push({
      userId: user.id,
      nickname: user.nickname,
      deptName: user.deptName,
      status: CommonStatusEnum.ENABLE,
      defaultStatus: false,
      founder: false,
      level: addFormData.value.level!
    })
  })
  addDialogVisible.value = false
}

/** 重置添加成员表单 */
function resetAddForm() {
  addFormData.value = {
    userIds: [],
    level: undefined
  }
  addUserList.value = []
  addFormRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="账套授权" width="820px">
    <ElAlert
      :closable="false"
      show-icon
      type="info"
      title="查看者可以查看账套数据，会计可以维护账套数据，主管可以管理账套及成员"
    />

    <div class="mt-16px mb-12px flex items-center justify-between">
      <div>
        <span class="text-14px text-[var(--el-text-color-secondary)]">账套名称：</span>
        <span class="font-600">{{ accountSet?.companyName }}</span>
      </div>
      <ElButton type="primary" @click="openAddForm">
        <Icon icon="ep:plus" class="mr-5px" /> 添加成员
      </ElButton>
    </div>

    <ElTable v-loading="formLoading" :data="memberList" border max-height="420">
      <ElTableColumn type="index" label="序号" width="70" align="center" />
      <ElTableColumn label="姓名" min-width="140">
        <template #default="scope">
          {{ scope.row.nickname || `用户 #${scope.row.userId}` }}
          <ElTag v-if="scope.row.founder" class="ml-6px" type="success" effect="plain">
            创建人
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="deptName" label="部门" min-width="140" show-overflow-tooltip>
        <template #default="scope">{{ scope.row.deptName }}</template>
      </ElTableColumn>
      <ElTableColumn prop="mobile" label="手机号码" width="140">
        <template #default="scope">{{ scope.row.mobile }}</template>
      </ElTableColumn>
      <ElTableColumn label="状态" width="90" align="center">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="权限级别" width="130" align="center">
        <template #default="scope">
          <dict-tag
            v-if="scope.row.founder"
            :type="DICT_TYPE.FMS_ACCOUNT_USER_LEVEL"
            :value="scope.row.level"
          />
          <ElSelect v-else v-model="scope.row.level" class="!w-100px">
            <ElOption
              v-for="dict in getIntDictOptions(DICT_TYPE.FMS_ACCOUNT_USER_LEVEL)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </ElSelect>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" width="90" align="center" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="danger"
            :disabled="scope.row.founder"
            @click="handleRemove(scope.$index)"
          >
            移出
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>

  <!-- 弹窗：添加账套成员 -->
  <Dialog v-model="addDialogVisible" title="添加成员" width="560px" append-to-body>
    <ElForm ref="addFormRef" :model="addFormData" :rules="addFormRules" label-width="88px">
      <ElFormItem label="选择用户" prop="userIds">
        <UserDialogSelect
          v-model="addFormData.userIds"
          :multiple="true"
          :disabled-ids="memberUserIds"
          placeholder="请选择需要加入账套的用户"
          @change="handleAddUserChange"
        />
      </ElFormItem>
      <ElFormItem label="权限级别" prop="level">
        <ElSelect v-model="addFormData.level" class="!w-100%" placeholder="请选择权限级别">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.FMS_ACCOUNT_USER_LEVEL)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" @click="submitAddForm">确 定</ElButton>
      <ElButton @click="addDialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
