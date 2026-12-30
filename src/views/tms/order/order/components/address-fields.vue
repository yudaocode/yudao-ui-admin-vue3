<!-- TMS 收发货地址字段：运输订单、货主自助下单共用 -->
<script lang="ts" setup>
import { AreaCascader } from '@/views/system/area/components'

/** 常用地址选项 */
interface OrderAddress {
  id: number // 编号
  siteName?: string // 装卸点名称
  contactName: string // 联系人
  contactMobile: string // 联系手机
  areaId: number // 区县编号
  areaName?: string // 地区名称
  address: string // 详细地址
}

defineOptions({ name: 'TmsOrderAddressFields' })
const props = defineProps<{
  addresses: OrderAddress[] // 常用地址
  alwaysEditable?: boolean // 选择常用地址后是否仍可修改明细
  label: string // 字段名前缀，例如：发货
  prefix: 'receiver' | 'sender' // 表单字段前缀
}>()

const formData = defineModel<Record<string, any>>({ required: true })
const addressId = defineModel<number>('addressId')

/** 选择常用地址，带出联系人和地址 */
function select(address?: OrderAddress) {
  addressId.value = address?.id
  if (!address) {
    return
  }
  formData.value[`${props.prefix}Name`] = address.siteName || address.contactName
  formData.value[`${props.prefix}Contact`] = address.contactName
  formData.value[`${props.prefix}Mobile`] = address.contactMobile
  formData.value[`${props.prefix}AreaId`] = address.areaId
  formData.value[`${props.prefix}Address`] = address.address
}

/** 供父组件带出默认地址 */
defineExpose({ select })
</script>

<template>
  <ElRow :gutter="20">
    <ElCol :span="24">
      <ElFormItem label="常用地址">
        <ElSelect
          :model-value="addressId"
          class="w-1/1"
          clearable
          filterable
          placeholder="选择常用地址，或在下方手工填写"
          @update:model-value="(id) => select(addresses.find((item) => item.id === id))"
        >
          <ElOption
            v-for="item in addresses"
            :key="item.id"
            :label="`${item.siteName || item.contactName} · ${item.areaName || ''}${item.address}`"
            :value="item.id"
          />
        </ElSelect>
      </ElFormItem>
    </ElCol>
    <template v-if="alwaysEditable || !addressId">
      <ElCol :span="8">
        <ElFormItem :label="`${label}单位`" :prop="`${prefix}Name`">
          <ElInput v-model="formData[`${prefix}Name`]" maxlength="128" placeholder="单位或个人" />
        </ElFormItem>
      </ElCol>
      <ElCol :span="8">
        <ElFormItem :prop="`${prefix}Contact`" label="联系人">
          <ElInput
            v-model="formData[`${prefix}Contact`]"
            maxlength="64"
            placeholder="请输入联系人"
          />
        </ElFormItem>
      </ElCol>
      <ElCol :span="8">
        <ElFormItem :prop="`${prefix}Mobile`" label="联系电话">
          <ElInput
            v-model="formData[`${prefix}Mobile`]"
            maxlength="20"
            placeholder="请输入联系电话"
          />
        </ElFormItem>
      </ElCol>
      <ElCol :span="8">
        <ElFormItem :label="`${label}地区`" :prop="`${prefix}AreaId`">
          <AreaCascader v-model="formData[`${prefix}AreaId`]" class="w-1/1" />
        </ElFormItem>
      </ElCol>
      <ElCol :span="16">
        <ElFormItem :prop="`${prefix}Address`" label="详细地址">
          <ElInput
            v-model="formData[`${prefix}Address`]"
            maxlength="255"
            placeholder="请输入详细地址"
          />
        </ElFormItem>
      </ElCol>
    </template>
  </ElRow>
</template>
