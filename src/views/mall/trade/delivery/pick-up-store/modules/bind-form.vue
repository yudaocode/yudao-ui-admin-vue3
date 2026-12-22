<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { DeliveryPickUpBindReqVO } from '@/api/mall/trade/delivery/pick-up-store'
import type { UserRespVO, UserSimpleRespVO } from '@/api/system/user'

import {
  bindDeliveryPickUpStore,
  getDeliveryPickUpStore
} from '@/api/mall/trade/delivery/pick-up-store'
import { DICT_TYPE } from '@/utils/constants'

import StoreStaffTableSelect from './store-staff-table-select.vue'

const message = useMessage()

const dialogVisible = ref(false)
const title = '绑定自提门店员工'
const formLoading = ref(false)
const formData = ref({
  id: undefined as number | undefined,
  name: '',
  verifyUsers: [] as UserSimpleRespVO[]
})
const formRules = reactive({
  verifyUsers: [{ required: true, message: '门店店员不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const storeStaffTableSelect = ref<InstanceType<typeof StoreStaffTableSelect>>()

/** 打开表单 */
async function open(id: number) {
  dialogVisible.value = true
  resetForm()
  formLoading.value = true
  try {
    const data = await getDeliveryPickUpStore(id)
    if (!data) {
      message.error('自提门店不存在')
      dialogVisible.value = false
      return
    }
    formData.value = {
      id: data.id,
      name: data.name,
      verifyUsers: data.verifyUsers || []
    }
  } finally {
    formLoading.value = false
  }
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
    const data: DeliveryPickUpBindReqVO = {
      id: formData.value.id!,
      verifyUserIds: formData.value.verifyUsers.map((item) => item.id)
    }
    await bindDeliveryPickUpStore(data)
    message.success('绑定成功')
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
}

/** 处理选择员工操作 */
function handleSelect(checkedUsers: UserRespVO[]) {
  formData.value.verifyUsers = checkedUsers
}

/** 移除店员 */
async function handleRemove(id: number) {
  const index = formData.value.verifyUsers.findIndex((item) => item.id === id)
  formData.value.verifyUsers.splice(index, 1)
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    name: '',
    verifyUsers: []
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="20%">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="门店名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入门店名称" readonly />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="门店店员" prop="verifyUsers">
            <ElButton type="primary" @click="storeStaffTableSelect?.open()">选择店员</ElButton>
          </ElFormItem>
          <!-- 店员列表 -->
          <ContentWrap v-if="formData.verifyUsers?.length > 0">
            <ElTable :data="formData.verifyUsers">
              <ElTableColumn label="编号" align="center" prop="id" />
              <ElTableColumn
                label="用户昵称"
                align="center"
                prop="nickname"
                :show-overflow-tooltip="true"
              />
              <ElTableColumn label="状态" align="center" key="status">
                <template #default="scope">
                  <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
                </template>
              </ElTableColumn>
              <ElTableColumn align="center" label="操作">
                <template #default="scope">
                  <ElButton
                    v-hasPermi="['trade:delivery:pick-up-store:delete']"
                    link
                    type="danger"
                    @click="handleRemove(scope.row.id)"
                  >
                    删除
                  </ElButton>
                </template>
              </ElTableColumn>
            </ElTable>
          </ContentWrap>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>

  <!-- 选择员工弹窗 -->
  <StoreStaffTableSelect ref="storeStaffTableSelect" @change="handleSelect" />
</template>
