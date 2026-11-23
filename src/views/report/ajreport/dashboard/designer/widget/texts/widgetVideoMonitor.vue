<template>
  <div class="video-container" :style="styleObj">
    <div class="video-list" :style="videoListStyle2" v-loading="loading" v-if="isShowList">
      <div class="video-check-list" :style="videoListStyle">
        <ul>
          <li
            :style="videoListLiStyle"
            @click="handleCheck(item)"
            v-for="item in monitorPointList"
            :key="item.devid"
            :class="checkVideos.indexOf(item.devid) !== -1 ? 'list-active' : ''"
          >
            <span
              :style="videoListCheckStyle"
              class="check-box"
              :class="checkVideos.indexOf(item.devid) !== -1 ? 'check-active' : ''"
            ></span>
            <span class="check-label">{{ item.monitorName }}</span>
          </li>
        </ul>
        <div class="no-data" v-if="monitorPointList.length === 0">
          <span>暂无数据</span>
        </div>
      </div>
    </div>
    <!-- 监控视频区域 -->
    <div class="video-wrapper">
      <FlvVideo
        :indexs="JSON.parse(JSON.stringify(checkVideos))"
        :styleObj="videoWrapperStyle"
        ref="video"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V2 改成 <script setup>，取数、定时刷新、联动目标走共用的 support/useWidget.ts；监控点列表、勾选（最多 9 路）、分屏、自动播放第一路和卸载清理不变；ElMessage 改用宿主 useMessage
// TODO @AI：uncoss
import { useWidget } from '@/views/report/ajreport/dashboard/designer/support/useWidget'
import FlvVideo from './FlvVideo.vue'

defineOptions({ name: 'widgetVideoMonitor' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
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
const monitorPointList = ref<any[]>([
  // { monitorName: '测试', devid: 0, videoUrl: 'http://example.com/video.flv' },
  // { monitorName: '测试2', devid: 1, videoUrl: 'http://example.com/video.flv' }
])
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

const setProStyle = () => {
  nextTick(() => {
    const checks = document.querySelectorAll<HTMLElement>('.check-box')
    checks.forEach((element) => {
      element.style.setProperty('--after-active-color', optionsSetUp.value.videoListFontColor)
    })

    // --hover-list-color
    const lists = document.querySelectorAll<HTMLElement>('.video-check-list li')
    lists.forEach((element) => {
      element.style.setProperty('--hover-list-color', optionsSetUp.value.activeBgColor)
    })
  })
}

const initVideo = () => {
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
      if (timer) clearTimeout(timer)
    }, 0)
  }) // 分屏 播放模式
}

const handleCheck = (item) => {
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
const scheduleAutoPlayFirst = () => {
  if (autoPlayTimer) {
    clearTimeout(autoPlayTimer)
  }
  autoPlayTimer = setTimeout(() => {
    if (monitorPointList.value.length > 0) {
      handleCheck(monitorPointList.value[0])
      loading.value = false
    }
    if (autoPlayTimer) clearTimeout(autoPlayTimer)
  }, 500)
}

/** 数据集或静态数据的 {name, src} 转成监控点 */
const toMonitorPoints = (rows) =>
  rows.map((e, i) => ({
    monitorName: e.name,
    devid: i,
    videoUrl: e.src
  }))

/** 数据解析；也是联动目标收到消息时的处理 */
function setOptionsData(e?, paramsConfig?) {
  autoPlayFirst = optionsSetUp.value.isAutoPlayFirst
  isShowList.value = optionsSetUp.value.isShowList
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  const dynamicData = mapLinkageParams(e, paramsConfig)
  if (optionsData.value.dataType === 'dynamicData') {
    loadDynamicData(dynamicData, optionsData.value.refreshTime, (res) => {
      monitorPointList.value = toMonitorPoints(res)
      if (!autoPlayFirst) return
      scheduleAutoPlayFirst()
    })
  } else {
    const data = objToOne(props.value).staticData
    monitorPointList.value = toMonitorPoints(data)
    if (autoPlayFirst && data.length) scheduleAutoPlayFirst()
  }

  setProStyle()
}

watch(
  () => props.value,
  () => setOptionsData(),
  { deep: true }
)

onMounted(() => {
  registerLinkageTarget()
  setOptionsData()
})

onBeforeUnmount(() => {
  // 卸载时清理全部定时器（动态数据刷新由 useWidget 清理，播放器由 FlvVideo 自己在卸载时销毁）
  if (timer) clearTimeout(timer)
  if (autoPlayTimer) clearTimeout(autoPlayTimer)
})
</script>

<style scoped lang="scss">
.video-container {
  display: flex;
  width: 100%;
  height: 100%;
  padding: 10px;
  border-radius: 10px;
  flex-direction: row;

  .video-list {
    display: flex;
    height: 100%;
    min-width: 200px;
    padding-right: 10px;
    flex: 0.3;
    flex-direction: column;

    .video-check-list {
      padding: 6px 10px;
      overflow-y: auto;
      background-color: rgb(0 59 81);
      border-radius: 10px;
      flex: 1;

      ul {
        li {
          display: flex;
          padding: 4px 10px;
          margin-bottom: 4px;
          color: #fff;
          list-style: none;
          cursor: pointer;
          border-radius: 10px;
          flex-direction: row;
          align-items: center;

          &:hover {
            // background-color: rgba(10, 39, 50, 1)
            background-color: var(--hover-list-color, rgb(10 39 50 / 100%));
          }

          .check-label {
            margin-left: 10px;
            // font-size: 16px;
            font-weight: bold;
          }

          .check-box {
            display: inline-block;
            width: 14px;
            height: 14px;
            border: 2px solid #fff;
            border-radius: 4px;
          }

          .check-active {
            position: relative;
            background-color: rgb(10 39 50 / 100%);

            &::after {
              position: absolute;
              top: 50%;
              left: 50%;
              font-size: 16px;
              color: var(--after-active-color, #fff);
              content: '✓';
              transform: translate(-50%, -50%);
            }
          }
        }

        .list-active {
          color: var(--hover-list-font-color, #fff) !important;
          background-color: var(--hover-list-color, rgb(10 39 50 / 100%));
        }
      }
    }
  }

  .video-wrapper {
    display: flex;
    font-size: 14px;
    // box-sizing: border-box;
    // border: 1px solid #ffffff;
    flex: 1;
    flex-direction: row;
    justify-content: center;
    align-items: center;
  }

  .no-data {
    display: flex;
    width: 100%;
    height: 100%;
    font-size: 14px;
    font-weight: bold;
    color: #fff;
    flex-direction: row;
    justify-content: center;
    align-items: center;
  }
}
</style>
