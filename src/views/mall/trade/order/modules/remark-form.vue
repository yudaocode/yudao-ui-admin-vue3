<template>
  <Dialog v-model="dialogVisible" title="商家备注" width="45%">
    <el-form ref="formRef" v-loading="formLoading" :model="formData" label-width="80px">
      <el-form-item label="备注">
        <el-input
          v-model="formData.remark"
          :rows="3"
          placeholder="请输入订单备注"
          type="textarea"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import type { TradeOrderDetailRespVO, TradeOrderRemarkReqVO } from '@/api/mall/trade/order'
import { updateOrderRemark } from '@/api/mall/trade/order'

defineOptions({ name: 'OrderUpdateRemarkForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formData = ref<Partial<TradeOrderRemarkReqVO>>({
  id: undefined, // 订单编号
  remark: '' // 订单备注
})
const formRef = ref() // 表单 Ref

/** 打开弹窗 */
const open = async (row: TradeOrderDetailRespVO) => {
  resetForm()
  // 设置数据
  formData.value.id = row.id
  formData.value.remark = row.remark || ''
  dialogVisible.value = true
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 提交请求
  formLoading.value = true
  try {
    const data = unref(formData)
    await updateOrderRemark(data as TradeOrderRemarkReqVO)
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success', true)
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.value = {
    id: undefined, // 订单编号
    remark: '' // 订单备注
  }
  formRef.value?.resetFields()
}
</script>
