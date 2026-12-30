<!-- TMS 往来方选择器：按往来方类型切换货主、承运商、司机 -->
<script lang="ts" setup>
import { TmsPartyTypeEnum } from '@/utils/constants'
import { CarrierSelect } from '@/views/tms/md/carrier/components'
import { CustomerSelect } from '@/views/tms/md/customer/components'
import { DriverSelect } from '@/views/tms/md/driver/components'

defineOptions({ name: 'TmsPartySelect' })
const props = defineProps<{ modelValue?: number; partyType?: number }>()
const emit = defineEmits<{ change: []; 'update:modelValue': [value: number | undefined] }>()

const component = computed(() => {
  if (props.partyType === TmsPartyTypeEnum.CUSTOMER) {
    return CustomerSelect
  }
  return props.partyType === TmsPartyTypeEnum.CARRIER ? CarrierSelect : DriverSelect
})
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})
</script>

<template>
  <component
    :is="component"
    v-if="partyType"
    v-model="selectValue"
    include-disabled
    @change="emit('change')"
  />
  <ElSelect v-else class="w-1/1" disabled placeholder="请先选择往来方类型" />
</template>
