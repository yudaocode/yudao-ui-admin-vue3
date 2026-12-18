<script lang="ts" setup>
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

import FlvVideo from './flv-video.vue'

defineOptions({ name: 'WidgetVideoMonitor' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const {
  optionsSetup: optionsSetUp,
  optionsData,
  optionsStyle: optionsPosition,
  objToOne,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })
const message = useMessage()

const video = ref<InstanceType<typeof FlvVideo>>()
let timer: ReturnType<typeof setTimeout> | null = null
let autoPlayTimer: ReturnType<typeof setTimeout> | null = null
const checkVideos = ref<any[]>([])
const monitorPointList = ref<any[]>([])
const loading = ref(false)
let autoPlayFirst = false
const isShowList = ref(true)

const styleObj = computed(() => {
  const allStyle = optionsPosition.value
  return {
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    width: allStyle.width + 'px',
    height: allStyle.height + 'px',
    left: allStyle.left + 'px',
    top: allStyle.top + 'px',
    backgroundColor: optionsSetUp.value.videoBgColor,
    borderRadius: optionsSetUp.value.borderRadius + 'px'
  }
})
const videoListStyle = computed(() => ({
  borderRadius: optionsSetUp.value.borderRadius + 'px',
  backgroundColor: optionsSetUp.value.videoListBgColor
}))
const videoListStyle2 = computed(() => ({
  minWidth: optionsSetUp.value.minWidth + 'px',
  maxWidth: optionsSetUp.value.maxWidth + 'px'
}))
const videoListLiStyle = computed(() => ({
  color: optionsSetUp.value.videoListFontColor,
  fontSize: optionsSetUp.value.fontSize + 'px'
}))
const videoListCheckStyle = computed(() => ({
  borderColor: optionsSetUp.value.videoListFontColor
}))
const videoWrapperStyle = computed(() => ({
  borderRadius: optionsSetUp.value.borderRadius + 'px'
}))

/** 勾选框、列表悬停颜色写入 CSS 变量 */
function setProStyle() {
  nextTick(() => {
    const checks = document.querySelectorAll<HTMLElement>('.check-box')
    checks.forEach((element) => {
      element.style.setProperty('--after-active-color', optionsSetUp.value.videoListFontColor)
    })

    // 列表项悬停色写入 CSS 变量
    const lists = document.querySelectorAll<HTMLElement>('.video-check-list li')
    lists.forEach((element) => {
      element.style.setProperty('--hover-list-color', optionsSetUp.value.activeBgColor)
    })
  })
}

/** 按勾选的视频分屏并播放 */
function initVideo() {
  const getSplitParams = (num) => {
    if (num === 0) {
      return '1x1'
    }
    let splitCount = 1
    while (splitCount * splitCount < num) {
      splitCount++
    }
    return `${splitCount}x${splitCount}`
  }
  // 获取视频编号
  const videoDeviceList = checkVideos.value
  const split = getSplitParams(videoDeviceList.length)
  video.value!.setLayout(split).then(() => {
    if (videoDeviceList.length === 0) {
      video.value!.stop()
      return false
    }
    if (timer) {
      clearTimeout(timer)
    }
    timer = setTimeout(() => {
      // videoDeviceList按devid的顺序排序
      const list_ = videoDeviceList.sort((a, b) => a - b)
      list_.forEach((devid) => {
        const find = monitorPointList.value.find((item) => item.devid === devid)
        if (find) {
          console.info('url:', find.videoUrl)
          video.value!.startPreview(find.videoUrl, devid)
        }
      })
      if (timer) {
        clearTimeout(timer)
      }
    }, 0)
  }) // 分屏 播放模式
}

/** 勾选或取消播放的视频，最多 9 个 */
function handleCheck(item) {
  const id = item.devid
  if (checkVideos.value.indexOf(id) === -1) {
    if (checkVideos.value.length === 9) {
      message.warning('最多同时播放9个视频')
      return false
    }
    checkVideos.value.push(id)
  } else {
    checkVideos.value = checkVideos.value.filter((videoId) => id !== videoId)
  }

  nextTick(() => {
    const listActives = document.querySelectorAll<HTMLElement>('.list-active')
    listActives.forEach((element) => {
      element.style.setProperty('--hover-list-color', optionsSetUp.value.activeBgColor)
      element.style.setProperty('--hover-list-font-color', optionsSetUp.value.activeFontColor)
    })
  })
  initVideo()
}

/** 半秒后自动勾选第一路（配置了「自动播放第一个」时） */
function scheduleAutoPlayFirst() {
  if (autoPlayTimer) {
    clearTimeout(autoPlayTimer)
  }
  autoPlayTimer = setTimeout(() => {
    if (monitorPointList.value.length > 0) {
      handleCheck(monitorPointList.value[0])
      loading.value = false
    }
    if (autoPlayTimer) {
      clearTimeout(autoPlayTimer)
    }
  }, 500)
}

/** 数据集或静态数据的 {name, src} 转成监控点 */
function toMonitorPoints(rows) {
  return rows.map((e, i) => ({
    monitorName: e.name,
    devid: i,
    videoUrl: e.src
  }))
}

/** 数据解析；也是联动目标收到消息时的处理 */
function setOptionsData(e?, paramsConfig?) {
  autoPlayFirst = optionsSetUp.value.isAutoPlayFirst
  isShowList.value = optionsSetUp.value.isShowList
  stopRefresh() // 先停掉上一次的定时任务，避免重复刷新
  const dynamicData = mapLinkageParams(e, paramsConfig)
  if (optionsData.value.dataType === 'dynamicData') {
    loadDynamicData(dynamicData, optionsData.value.refreshTime, (res) => {
      monitorPointList.value = toMonitorPoints(res)
      if (!autoPlayFirst) {
        return
      }
      scheduleAutoPlayFirst()
    })
  } else {
    const data = objToOne(props.value).staticData
    monitorPointList.value = toMonitorPoints(data)
    if (autoPlayFirst && data.length) {
      scheduleAutoPlayFirst()
    }
  }

  setProStyle()
}

watch(
  () => props.value,
  () => setOptionsData(),
  { deep: true }
)

/** 初始化 */
onMounted(() => {
  registerLinkageTarget()
  setOptionsData()
})

/** 卸载 */
onBeforeUnmount(() => {
  // 卸载时清理全部定时器（动态数据刷新由 useWidget 清理，播放器由 FlvVideo 自己在卸载时销毁）
  if (timer) {
    clearTimeout(timer)
  }
  if (autoPlayTimer) {
    clearTimeout(autoPlayTimer)
  }
})
</script>

<template>
  <div class="h-full w-full flex flex-row rounded-10px p-10px" :style="styleObj">
    <div
      class="h-full min-w-200px flex flex-[0.3] flex-col pr-10px"
      :style="videoListStyle2"
      v-loading="loading"
      v-if="isShowList"
    >
      <!-- video-check-list、check-box、list-active 也是 setProStyle、handleCheck 查找元素写 CSS 变量的选择器，不能去掉；
           悬停色、选中色、选中文字色取这些 CSS 变量（--hover-list-color、--hover-list-font-color），未写入时用默认色 -->
      <div
        class="video-check-list flex-1 overflow-y-auto rounded-10px bg-[rgb(0_59_81)] px-10px py-6px"
        :style="videoListStyle"
      >
        <ul>
          <li
            class="!mb-4px flex flex-row cursor-pointer list-none items-center rounded-10px !px-10px !py-4px text-white hover:bg-[var(--hover-list-color,rgb(10_39_50/100%))]"
            :style="videoListLiStyle"
            @click="handleCheck(item)"
            v-for="item in monitorPointList"
            :key="item.devid"
            :class="
              checkVideos.indexOf(item.devid) !== -1
                ? 'list-active bg-[var(--hover-list-color,rgb(10_39_50/100%))] !c-[var(--hover-list-font-color,#fff)]'
                : ''
            "
          >
            <span
              :style="videoListCheckStyle"
              class="check-box inline-block h-14px w-14px border-2 border-white rounded-4px border-solid"
              :class="
                checkVideos.indexOf(item.devid) !== -1
                  ? 'check-active relative bg-[rgb(10_39_50/100%)]'
                  : ''
              "
            ></span>
            <span class="ml-10px font-bold">{{ item.monitorName }}</span>
          </li>
        </ul>
        <div
          class="h-full w-full flex flex-row items-center justify-center text-14px text-white font-bold"
          v-if="monitorPointList.length === 0"
        >
          <span>暂无数据</span>
        </div>
      </div>
    </div>
    <!-- 监控视频区域 -->
    <div class="flex flex-1 flex-row items-center justify-center text-14px">
      <FlvVideo
        :indexs="JSON.parse(JSON.stringify(checkVideos))"
        :styleObj="videoWrapperStyle"
        ref="video"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
/* 选中的勾：伪元素画 ✓，颜色取 setProStyle 写入的 CSS 变量 --after-active-color */
.check-active::after {
  position: absolute;
  top: 50%;
  left: 50%;
  font-size: 16px;
  color: var(--after-active-color, #fff);
  content: '✓';
  transform: translate(-50%, -50%);
}
</style>
