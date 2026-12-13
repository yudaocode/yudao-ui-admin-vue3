<!-- 会员用户列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MemberUserPageReqVO, MemberUserRespVO } from '@/api/member/user'

import { getUserPage } from '@/api/member/user'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { CouponSendForm } from '@/views/mall/promotion/coupon/components'
import { MemberGroupSelect } from '@/views/member/group/components'
import { MemberLevelSelect } from '@/views/member/level/components'
import { MemberTagSelect } from '@/views/member/tag/components'

import { UserForm } from './components'
import UserBalanceUpdateForm from './modules/balance-form.vue'
import UserLevelUpdateForm from './modules/level-form.vue'
import UserPointUpdateForm from './modules/point-form.vue'

defineOptions({ name: 'MemberUser' })

const message = useMessage()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<MemberUserRespVO[]>([])
const queryParams = reactive<MemberUserPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  nickname: undefined,
  mobile: undefined,
  email: undefined,
  loginDate: [],
  createTime: [],
  tagIds: [],
  levelId: undefined,
  groupId: undefined
})
const queryFormRef = ref<FormInstance>()
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof UserForm>>()
const updateLevelFormRef = ref<InstanceType<typeof UserLevelUpdateForm>>()
const updatePointFormRef = ref<InstanceType<typeof UserPointUpdateForm>>()
const updateBalanceFormRef = ref<InstanceType<typeof UserBalanceUpdateForm>>()
const couponSendFormRef = ref<InstanceType<typeof CouponSendForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getUserPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 编辑会员用户 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 查看会员详情 */
function handleDetail(id: number) {
  return push({ name: 'MemberUserDetail', params: { id } })
}

/** 记录勾选的会员用户编号 */
function handleRowCheckboxChange(rows: MemberUserRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 发送优惠券 */
function handleSendCoupon() {
  if (checkedIds.value.length === 0) {
    message.warning('请选择要发送优惠券的用户')
    return
  }
  couponSendFormRef.value?.open(checkedIds.value)
}

/** 处理更多操作 */
function handleCommand(command: string, row: MemberUserRespVO) {
  switch (command) {
    case 'handleUpdate':
      handleForm(row.id)
      break
    case 'handleUpdateLevel':
      updateLevelFormRef.value?.open(row.id)
      break
    case 'handleUpdatePoint':
      updatePointFormRef.value?.open(row.id)
      break
    case 'handleUpdateBlance':
      updateBalanceFormRef.value?.open(row.id)
      break
    default:
      break
  }
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="会员用户、标签、分组" url="https://doc.iocoder.cn/member/user/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="用户昵称" prop="nickname">
        <el-input
          v-model="queryParams.nickname"
          class="!w-240px"
          clearable
          placeholder="请输入用户昵称"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="手机号" prop="mobile">
        <el-input
          v-model="queryParams.mobile"
          class="!w-240px"
          clearable
          placeholder="请输入手机号"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="邮箱" prop="email">
        <el-input
          v-model="queryParams.email"
          class="!w-240px"
          clearable
          placeholder="请输入邮箱"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="注册时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </el-form-item>
      <el-form-item label="登录时间" prop="loginDate">
        <el-date-picker
          v-model="queryParams.loginDate"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </el-form-item>
      <el-form-item label="用户标签" prop="tagIds">
        <MemberTagSelect v-model="queryParams.tagIds" />
      </el-form-item>
      <el-form-item label="用户等级" prop="levelId">
        <MemberLevelSelect v-model="queryParams.levelId" />
      </el-form-item>
      <el-form-item label="用户分组" prop="groupId">
        <MemberGroupSelect v-model="queryParams.groupId" />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </el-button>
        <el-button @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </el-button>
        <el-button v-hasPermi="['promotion:coupon:send']" @click="handleSendCoupon">
          发送优惠券
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      v-loading="loading"
      :data="list"
      :show-overflow-tooltip="true"
      :stripe="true"
      @selection-change="handleRowCheckboxChange"
    >
      <el-table-column type="selection" width="55" />
      <el-table-column align="center" label="用户编号" prop="id" width="120px" />
      <el-table-column align="center" label="头像" prop="avatar" width="80px">
        <template #default="scope">
          <img :src="scope.row.avatar" style="width: 40px" />
        </template>
      </el-table-column>
      <el-table-column align="center" label="手机号" prop="mobile" width="120px" />
      <el-table-column align="center" label="邮箱" prop="email" width="180px" />
      <el-table-column align="center" label="昵称" prop="nickname" width="80px" />
      <el-table-column align="center" label="等级" prop="levelName" width="100px" />
      <el-table-column align="center" label="分组" prop="groupName" width="100px" />
      <el-table-column
        :show-overflow-tooltip="false"
        align="center"
        label="用户标签"
        prop="tagNames"
      >
        <template #default="scope">
          <el-tag v-for="(tagName, index) in scope.row.tagNames" :key="index" class="mr-5px">
            {{ tagName }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column align="center" label="积分" prop="point" width="100px" />
      <el-table-column align="center" label="状态" prop="status" width="100px">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="登录时间"
        prop="loginDate"
        width="180px"
      />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="注册时间"
        prop="createTime"
        width="180px"
      />
      <el-table-column
        :show-overflow-tooltip="false"
        align="center"
        fixed="right"
        label="操作"
        width="100px"
      >
        <template #default="scope">
          <div class="flex items-center justify-center">
            <el-button link type="primary" @click="handleDetail(scope.row.id)">详情</el-button>
            <el-dropdown
              v-hasPermi="[
                'member:user:update',
                'member:user:update-level',
                'member:user:update-point',
                'pay:wallet:update-balance'
              ]"
              @command="(command) => handleCommand(command, scope.row)"
            >
              <el-button link type="primary">
                <Icon icon="ep:d-arrow-right" />
                更多
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    v-if="checkPermi(['member:user:update'])"
                    command="handleUpdate"
                  >
                    编辑
                  </el-dropdown-item>
                  <el-dropdown-item
                    v-if="checkPermi(['member:user:update-level'])"
                    command="handleUpdateLevel"
                  >
                    修改等级
                  </el-dropdown-item>
                  <el-dropdown-item
                    v-if="checkPermi(['member:user:update-point'])"
                    command="handleUpdatePoint"
                  >
                    修改积分
                  </el-dropdown-item>
                  <el-dropdown-item
                    v-if="checkPermi(['pay:wallet:update-balance'])"
                    command="handleUpdateBlance"
                  >
                    修改余额
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <UserForm ref="formRef" @success="handleRefresh" />
  <!-- 修改用户等级弹窗 -->
  <UserLevelUpdateForm ref="updateLevelFormRef" @success="handleRefresh" />
  <!-- 修改用户积分弹窗 -->
  <UserPointUpdateForm ref="updatePointFormRef" @success="handleRefresh" />
  <!-- 修改用户余额弹窗 -->
  <UserBalanceUpdateForm ref="updateBalanceFormRef" @success="handleRefresh" />
  <!-- 发送优惠券弹窗 -->
  <CouponSendForm ref="couponSendFormRef" />
</template>
