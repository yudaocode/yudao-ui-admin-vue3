<template>
  <div class="wh-full overflow-hidden" :style="styleColor">
    <img
      class="wh-full"
      :class="transStyle.startRotate ? 'startImg' : ''"
      :style="imgStyle"
      :src="imgStyle.imageAdress"
      alt=""
    />
  </div>
</template>
<script lang="ts" setup>
import { objToOne } from '@/views/report/ajreport/dashboard/components/core/data/widgetData'

defineOptions({ name: 'WidgetImage' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})

const transStyle = computed(() => objToOne(props.value))
const styleColor = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  background: transStyle.value.background,
  'text-align': transStyle.value.textAlign,
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px'
}))
const imgStyle = computed(() => ({
  imageAdress: transStyle.value.imageAdress,
  'border-radius': transStyle.value.borderRadius + 'px',
  opacity: transStyle.value.transparency / 100,
  animation: transStyle.value.startRotate
    ? 'ajreport-turn ' + (101 - transStyle.value.rotationSpeed) / 10 + 's linear infinite'
    : 'none'
}))
</script>

<style scoped lang="scss">
.startImg {
  animation: ajreport-turn 1s linear infinite;
}
</style>

<!-- keyframes 不能 scoped（inline style 引用其名称），使用带前缀的唯一名称避免污染宿主 -->
<style lang="scss">
@keyframes ajreport-turn {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}
</style>
