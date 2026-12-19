<script lang="ts" setup>
defineOptions({ name: 'ImageViewer' })

const props = withDefaults(
  defineProps<{
    urlList?: string[]
    zIndex?: number
    initialIndex?: number
    infinite?: boolean
    hideOnClickModal?: boolean
    teleported?: boolean
    show?: boolean
  }>(),
  {
    urlList: () => [],
    zIndex: 200,
    initialIndex: 0,
    infinite: true,
    hideOnClickModal: false,
    teleported: false,
    show: false
  }
)

const getBindValue = computed(() => {
  const propsData: Recordable = { ...props }
  delete propsData.show
  return propsData
})

// 关闭时通知外部（程序式 createImageViewer 据此卸载并移除容器）
const emit = defineEmits<{ close: [] }>()

const show = ref(props.show)

/** 关闭图片预览 */
function close() {
  show.value = false
  emit('close')
}
</script>

<template>
  <ElImageViewer v-if="show" v-bind="getBindValue" @close="close" />
</template>
