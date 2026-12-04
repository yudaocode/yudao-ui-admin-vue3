<template>
  <el-button type="primary" link @click="handlePrint">
    {{ labelText }}
  </el-button>
  <!-- 首次点击才挂载条码详情：列表每行一个按钮，不预先创建弹窗 -->
  <BarcodeDetail v-if="detailMounted" ref="detailRef" />
</template>
<script lang="ts" setup>
import BarcodeDetail from './BarcodeDetail.vue'

/**
 * 标签打印：按业务类型与业务编号打开条码详情；
 * 详情里的「打印」在条码配置绑定了打印模板时走模板预览，否则走原条码打印
 */
defineOptions({ name: 'PrinterLabel' })

const message = useMessage() // 消息弹窗

const props = defineProps({
  bizId: { type: Number, default: undefined }, // 业务实体 ID
  bizCode: { type: String, default: undefined }, // 业务实体编码
  bizType: { type: Number, default: undefined }, // 业务类型（BarcodeBizTypeEnum，如 ITEM、BATCH、PROCARD）
  labelText: { type: String, default: '标签打印' } // 按钮文字
})

const detailMounted = ref(false)
const detailRef = ref<InstanceType<typeof BarcodeDetail>>()

/** 打印 */
const handlePrint = async () => {
  if (!props.bizId || !props.bizType) {
    message.warning('缺少业务编号（如尚无批次），无法打印标签')
    return
  }
  detailMounted.value = true
  await nextTick()
  detailRef.value?.openByBusiness(props.bizId, props.bizType, props.bizCode)
}
</script>
