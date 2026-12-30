<script setup lang="ts">
import type { UserSimpleRespVO } from '@/api/system/user'
import type { DeptSimpleRespVO } from '@/api/system/dept'

import type { SimpleFlowNode } from '../consts'
import { BpmFieldPermissionType, BpmNodeTypeEnum } from '@/utils/constants'

import { START_USER_BUTTON_SETTING } from '../consts'
import { useWatchNode, useDrawer, useNodeName, useFormFieldsPermission } from '../node'
import FieldsPermissionSetting from './components/fields-permission-setting.vue'
defineOptions({
  name: 'StartUserNodeConfig'
})
const props = defineProps<{
  flowNode: SimpleFlowNode
}>()
const startUserIds = inject<Ref<any[]>>('startUserIds') // 可发起流程的用户编号
const startDeptIds = inject<Ref<any[]>>('startDeptIds') // 可发起流程的部门编号
const userOptions = inject<Ref<UserSimpleRespVO[]>>('userList')
const deptOptions = inject<Ref<DeptSimpleRespVO[]>>('deptList')
const { settingVisible, closeDrawer, openDrawer } = useDrawer()
const currentNode = useWatchNode(props)
const { nodeName, showInput, clickIcon, blurEvent } = useNodeName(BpmNodeTypeEnum.COPY_TASK_NODE)
const activeTabName = ref('user')
const { formType, fieldsPermissionConfig, getNodeConfigFormFields, getFieldsPermission } =
  useFormFieldsPermission(BpmFieldPermissionType.WRITE)

/** 按编号拼接用户昵称 */
function getUserNicknames(userIds: number[]): string {
  if (!userIds || userIds.length === 0) {
    return ''
  }
  const nicknames: string[] = []
  userIds.forEach((userId) => {
    const found = userOptions?.value.find((item) => item.id === userId)
    if (found && found.nickname) {
      nicknames.push(found.nickname)
    }
  })
  return nicknames.join(',')
}

/** 按编号拼接部门名称 */
function getDeptNames(deptIds: number[]): string {
  if (!deptIds || deptIds.length === 0) {
    return ''
  }
  const deptNames: string[] = []
  deptIds.forEach((deptId) => {
    const found = deptOptions?.value.find((item) => item.id === deptId)
    if (found && found.name) {
      deptNames.push(found.name)
    }
  })
  return deptNames.join(',')
}

/** 保存配置 */
async function saveConfig() {
  activeTabName.value = 'user'
  currentNode.value.name = nodeName.value!
  currentNode.value.showText = '已设置'
  // 设置表单权限
  currentNode.value.fieldsPermission = getFieldsPermission()
  // 设置发起人的按钮权限
  currentNode.value.buttonsSetting = START_USER_BUTTON_SETTING
  settingVisible.value = false
  return true
}

/** 显示发起人节点配置， 由父组件传过来 */
function showStartUserNodeConfig(node: SimpleFlowNode) {
  nodeName.value = node.name
  // 表单字段权限
  getNodeConfigFormFields(node.fieldsPermission)
}

defineExpose({ openDrawer, showStartUserNodeConfig })
</script>

<template>
  <ElDrawer
    :append-to-body="true"
    v-model="settingVisible"
    :show-close="false"
    :size="550"
    :before-close="saveConfig"
  >
    <template #header>
      <div class="config-header">
        <input
          v-if="showInput"
          type="text"
          class="config-editable-input"
          @blur="blurEvent()"
          v-mountedFocus
          v-model="nodeName"
          :placeholder="nodeName"
        />
        <div v-else class="node-name">
          {{ nodeName }} <Icon class="ml-1" icon="ep:edit-pen" :size="16" @click="clickIcon()" />
        </div>
        <div class="divide-line"></div>
      </div>
    </template>
    <ElTabs type="border-card" v-model="activeTabName">
      <ElTabPane label="权限" name="user">
        <ElText
          v-if="
            (!startUserIds || startUserIds.length === 0) &&
            (!startDeptIds || startDeptIds.length === 0)
          "
        >
          全部成员可以发起流程
        </ElText>
        <div v-else-if="startUserIds && startUserIds.length > 0">
          <ElText v-if="startUserIds.length == 1">
            {{ getUserNicknames(startUserIds) }} 可发起流程
          </ElText>
          <ElText v-else>
            <ElTooltip
              class="box-item"
              effect="dark"
              placement="top"
              :content="getUserNicknames(startUserIds)"
            >
              {{ getUserNicknames(startUserIds.slice(0, 2)) }} 等
              {{ startUserIds.length }} 人可发起流程
            </ElTooltip>
          </ElText>
        </div>
        <div v-else-if="startDeptIds && startDeptIds.length > 0">
          <ElText v-if="startDeptIds.length == 1">
            {{ getDeptNames(startDeptIds) }} 可发起流程
          </ElText>
          <ElText v-else>
            <ElTooltip
              class="box-item"
              effect="dark"
              placement="top"
              :content="getDeptNames(startDeptIds)"
            >
              {{ getDeptNames(startDeptIds.slice(0, 2)) }} 等
              {{ startDeptIds.length }} 个部门可发起流程
            </ElTooltip>
          </ElText>
        </div>
      </ElTabPane>
      <ElTabPane label="表单字段权限" name="fields" v-if="formType === 10">
        <FieldsPermissionSetting v-model="fieldsPermissionConfig" title="字段权限" />
      </ElTabPane>
    </ElTabs>
    <template #footer>
      <ElDivider />
      <div>
        <ElButton type="primary" @click="saveConfig">确 定</ElButton>
        <ElButton @click="closeDrawer">取 消</ElButton>
      </div>
    </template>
  </ElDrawer>
</template>
