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
async function handleDelete(id: number) {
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
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <el-row>
        <el-col :span="24">
          <el-form-item label="门店名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入门店名称" readonly />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item label="门店店员" prop="verifyUsers">
            <el-button type="primary" @click="storeStaffTableSelect?.open()">选择店员</el-button>
          </el-form-item>
          <!-- 店员列表 -->
          <ContentWrap v-if="formData.verifyUsers?.length > 0">
            <el-table :data="formData.verifyUsers">
              <el-table-column label="编号" align="center" prop="id" />
              <el-table-column
                label="用户昵称"
                align="center"
                prop="nickname"
                :show-overflow-tooltip="true"
              />
              <el-table-column label="状态" align="center" key="status">
                <template #default="scope">
                  <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
                </template>
              </el-table-column>
              <el-table-column align="center" label="操作">
                <template #default="scope">
                  <el-button
                    v-hasPermi="['trade:delivery:pick-up-store:delete']"
                    link
                    type="danger"
                    @click="handleDelete(scope.row.id)"
                  >
                    删除
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
          </ContentWrap>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>

  <!-- 选择员工弹窗 -->
  <StoreStaffTableSelect ref="storeStaffTableSelect" @change="handleSelect" />
</template>
