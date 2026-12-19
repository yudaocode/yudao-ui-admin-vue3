<!-- 消息渠道：我的飞书、钉钉、企业微信、邮件渠道；只用于推送 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'
import type { AiChannelRespVO } from '@/api/ai/channel'

import { getIntDictOptions } from '@/utils/dict'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { checkPermi } from '@/utils/permission'
import {
  checkChannelMy,
  deleteChannelMy,
  getChannelMyPage,
  updateChannelStatusMy
} from '@/api/ai/channel'

import ChannelForm from './modules/form.vue'

defineOptions({ name: 'AiChannelMy' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiChannelRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  type: undefined
})
const queryFormRef = ref<FormInstance>()
const checkingId = ref<number>() // 正在检测连接的渠道编号

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getChannelMyPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

const formRef = ref<InstanceType<typeof ChannelForm>>()
/** 添加/修改操作 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 检测渠道连接：飞书、钉钉、企业微信会往群里发一条测试消息，邮件只做 SMTP 连接与认证 */
async function handleCheck(row: AiChannelRespVO) {
  checkingId.value = row.id
  try {
    const result = await checkChannelMy(row.id!)
    if (result.success) {
      message.success(`渠道【${row.name}】连接正常`)
    } else {
      message.error(`渠道【${row.name}】连接异常：${result.message}`)
    }
  } finally {
    checkingId.value = undefined
  }
}

/** 修改渠道状态 */
async function handleStatusChange(row: AiChannelRespVO) {
  const enable = row.status === CommonStatusEnum.ENABLE
  try {
    await message.confirm(`确认要${enable ? '启用' : '停用'}渠道【${row.name}】吗？`)
    await updateChannelStatusMy(row.id!, row.status)
    message.success(t('common.updateSuccess'))
    await handleRefresh()
  } catch {
    // 取消或失败后，恢复开关
    row.status = enable ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  }
}

/** 删除按钮操作 */
async function handleDelete(row: AiChannelRespVO) {
  try {
    await message.delConfirm(`是否确认删除渠道【${row.name}】？`)
    await deleteChannelMy(row.id!)
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="AI 消息渠道" url="https://doc.iocoder.cn/ai/channel/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="渠道名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入渠道名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="渠道类型" prop="type">
        <el-select
          v-model="queryParams.type"
          placeholder="请选择渠道类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_CHANNEL_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button type="primary" plain @click="handleForm()" v-hasPermi="['ai:channel:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-alert
      title="渠道用于工作流「渠道消息」节点与定时任务结果推送：只推送，不接收入站消息。"
      type="info"
      :closable="false"
      show-icon
      class="!mb-16px"
    />
    <el-table
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
    >
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column label="渠道名称" align="center" prop="name" min-width="140" />
      <el-table-column label="渠道类型" align="center" prop="type" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.AI_CHANNEL_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <el-switch
            v-model="scope.row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :inactive-value="CommonStatusEnum.DISABLE"
            :disabled="!checkPermi(['ai:channel:update'])"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" min-width="140" />
      <el-table-column label="操作" align="right" width="180" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            :loading="checkingId === scope.row.id"
            @click="handleCheck(scope.row)"
            v-hasPermi="['ai:channel:update']"
          >
            检测连接
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['ai:channel:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['ai:channel:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <ChannelForm ref="formRef" @success="handleRefresh" />
</template>
