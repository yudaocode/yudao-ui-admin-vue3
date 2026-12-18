<!-- 示例订单列表页 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PayDemoOrderCreateReqVO, PayDemoOrderRespVO } from '@/api/pay/demo/order'

import { createDemoOrder, getDemoOrderPage, refundDemoOrder } from '@/api/pay/demo/order'
import { formatFenToYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime, dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'PayDemoOrder' })

const { t } = useI18n()
const router = useRouter()
const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<PayDemoOrderRespVO[]>([])
const queryParams = reactive<PageParam>({
  pageNo: 1,
  pageSize: 10
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDemoOrderPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 前往收银台支付示例订单 */
function handlePay(row: PayDemoOrderRespVO) {
  router.push({
    name: 'PayCashier',
    query: {
      id: row.payOrderId,
      returnUrl: encodeURIComponent('/pay/demo/order?id=' + row.id)
    }
  })
}

/** 发起示例订单退款 */
async function handleRefund(row: PayDemoOrderRespVO) {
  const id = row.id
  try {
    await message.confirm('是否确认退款编号为"' + id + '"的示例订单?')
    // 发起退款
    await refundDemoOrder(id)
    // 刷新列表
    await handleRefresh()
    message.success('发起退款成功！')
  } catch {}
}

// ========== 发起订单弹窗 ==========

const spus = ref([
  {
    id: 1,
    name: '华为手机',
    price: 1
  },
  {
    id: 2,
    name: '小米电视',
    price: 10
  },
  {
    id: 3,
    name: '苹果手表',
    price: 100
  },
  {
    id: 4,
    name: '华硕笔记本',
    price: 1000
  },
  {
    id: 5,
    name: '蔚来汽车',
    price: 200000
  }
]) // 示例商品列表

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<Partial<PayDemoOrderCreateReqVO>>({})
const formRules = reactive<FormRules<PayDemoOrderCreateReqVO>>({
  spuId: [{ required: true, message: '商品编号不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 新增示例订单 */
function handleForm() {
  resetForm()
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await createDemoOrder(formData.value as PayDemoOrderCreateReqVO)
    message.success(t('common.createSuccess'))
    dialogVisible.value = false
  } finally {
    formLoading.value = false
    handleRefresh()
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    spuId: undefined
  }
  formRef.value?.resetFields()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert title="支付宝支付接入" url="https://doc.iocoder.cn/pay/alipay-pay-demo/" />
  <doc-alert title="支付宝、微信退款接入" url="https://doc.iocoder.cn/pay/refund-demo/" />
  <doc-alert title="微信公众号支付接入" url="https://doc.iocoder.cn/pay/wx-pub-pay-demo/" />
  <doc-alert title="微信小程序支付接入" url="https://doc.iocoder.cn/pay/wx-lite-pay-demo/" />

  <!-- 操作工具栏 -->
  <el-row :gutter="10" class="mb8">
    <el-col :span="1.5">
      <el-button type="primary" plain @click="handleForm()"><Icon icon="ep:plus" />发起订单</el-button>
    </el-col>
  </el-row>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="订单编号" align="center" prop="id" />
      <el-table-column label="用户编号" align="center" prop="userId" />
      <el-table-column label="商品名字" align="center" prop="spuName" />
      <el-table-column label="支付价格" align="center" prop="price">
        <template #default="scope">
          <span>￥{{ formatFenToYuan(scope.row.price) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="退款金额" align="center" prop="refundPrice">
        <template #default="scope">
          <span>￥{{ formatFenToYuan(scope.row.refundPrice) }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="支付单号" align="center" prop="payOrderId" />
      <el-table-column label="是否支付" align="center" prop="payStatus">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.payStatus" />
        </template>
      </el-table-column>
      <el-table-column
        label="支付时间"
        align="center"
        prop="payTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="退款时间" align="center" prop="refundTime" width="180">
        <template #default="scope">
          <span v-if="scope.row.refundTime">{{ formatDateTime(scope.row.refundTime) }}</span>
          <span v-else-if="scope.row.payRefundId">退款中，等待退款结果</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" @click="handlePay(scope.row)" v-if="!scope.row.payStatus">
            前往支付
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleRefund(scope.row)"
            v-if="scope.row.payStatus && !scope.row.payRefundId"
          >
            发起退款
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

  <!-- 表单弹窗 -->
  <Dialog title="发起订单" v-model="dialogVisible" width="500px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="商品" prop="spuId">
        <el-select
          v-model="formData.spuId"
          placeholder="请输入下单商品"
          clearable
          style="width: 380px"
        >
          <el-option v-for="item in spus" :key="item.id" :label="item.name" :value="item.id">
            <span style="float: left">{{ item.name }}</span>
            <span style="float: right; font-size: 13px; color: #8492a6">
              ￥{{ formatFenToYuan(item.price) }}
            </span>
          </el-option>
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
