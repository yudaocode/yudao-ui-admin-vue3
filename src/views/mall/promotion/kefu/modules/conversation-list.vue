<script lang="ts" setup>
import type { KeFuConversationRespVO } from '@/api/mall/promotion/kefu/conversation'

import {
  deleteConversation,
  updateConversationPinned
} from '@/api/mall/promotion/kefu/conversation'
import { useAppStore } from '@/store/modules/app'
import { useMallKefuStore } from '@/store/modules/mall/kefu'
import { safeJsonParse } from '@/utils'
import { KeFuMessageContentTypeEnum } from '@/utils/constants'
import { formatRelativeTime } from '@/utils/date'

import { useEmoji } from './tools/emoji'

defineOptions({ name: 'KeFuConversationList' })

const emits = defineEmits<{
  (e: 'change', v: KeFuConversationRespVO): void
}>()

const message = useMessage()
const appStore = useAppStore()
const kefuStore = useMallKefuStore()
const { replaceEmoji } = useEmoji()
const activeConversationId = ref(-1)
const collapse = computed(() => appStore.getCollapse)

const lastMessageTimeMap = ref<Map<number, string>>(new Map<number, string>())
/** 计算消息最后发送时间距离现在过去了多久 */
function calculationLastMessageTime() {
  kefuStore.getConversationList?.forEach((item) => {
    lastMessageTimeMap.value.set(item.id, formatRelativeTime(item.lastMessageTime, 'YYYY-MM-DD'))
  })
}

/** 打开右侧的消息列表 */
function openRightMessage(item: KeFuConversationRespVO) {
  // 同一个会话则不处理
  if (activeConversationId.value === item.id) {
    return
  }
  activeConversationId.value = item.id
  emits('change', item)
}

/** 获得会话最后一条消息的展示文本：文本消息显示内容，其它类型显示类型标签 */
const getConversationDisplayText = computed(
  () => (lastMessageContentType: number, lastMessageContent: string) => {
    switch (lastMessageContentType) {
      case KeFuMessageContentTypeEnum.SYSTEM:
        return '[系统消息]'
      case KeFuMessageContentTypeEnum.VIDEO:
        return '[视频消息]'
      case KeFuMessageContentTypeEnum.IMAGE:
        return '[图片消息]'
      case KeFuMessageContentTypeEnum.PRODUCT:
        return '[商品消息]'
      case KeFuMessageContentTypeEnum.ORDER:
        return '[订单消息]'
      case KeFuMessageContentTypeEnum.VOICE:
        return '[语音消息]'
      case KeFuMessageContentTypeEnum.TEXT:
        return replaceEmoji(safeJsonParse(lastMessageContent).text || lastMessageContent)
      default:
        return ''
    }
  }
)

//======================= 右键菜单 =======================

const showRightMenu = ref(false)
const rightMenuStyle = ref<any>({})
const rightClickConversation = ref<KeFuConversationRespVO>()

/** 打开右键菜单 */
function rightClick(mouseEvent: PointerEvent, item: KeFuConversationRespVO) {
  rightClickConversation.value = item
  // 显示右键菜单
  showRightMenu.value = true
  rightMenuStyle.value = {
    top: mouseEvent.clientY - 110 + 'px',
    left: collapse.value ? mouseEvent.clientX - 80 + 'px' : mouseEvent.clientX - 210 + 'px'
  }
}

/** 关闭右键菜单 */
function closeRightMenu() {
  showRightMenu.value = false
}

/** 置顶会话 */
async function handleUpdateConversationPinned(adminPinned: boolean) {
  if (!rightClickConversation.value) {
    return
  }
  // 1. 会话置顶/取消置顶
  await updateConversationPinned({
    id: rightClickConversation.value.id,
    adminPinned
  })
  message.notifySuccess(adminPinned ? '置顶成功' : '取消置顶成功')
  // 2. 关闭右键菜单，更新会话列表
  closeRightMenu()
  await kefuStore.updateConversation(rightClickConversation.value.id)
}

/** 删除会话 */
async function handleDeleteConversation() {
  if (!rightClickConversation.value) {
    return
  }
  // 1. 删除会话
  try {
    await message.confirm('您确定要删除该会话吗？')
  } catch {
    return
  }
  await deleteConversation(rightClickConversation.value.id)
  // 2. 关闭右键菜单，更新会话列表
  closeRightMenu()
  kefuStore.deleteConversation(rightClickConversation.value.id)
}

watch(showRightMenu, (val) => {
  if (val) {
    document.body.addEventListener('click', closeRightMenu)
  } else {
    document.body.removeEventListener('click', closeRightMenu)
  }
})

const timer = ref<any>()

/** 初始化 */
onMounted(() => {
  timer.value = setInterval(calculationLastMessageTime, 1000 * 10) // 十秒计算一次
})

/** 卸载 */
onBeforeUnmount(() => {
  clearInterval(timer.value)
  document.body.removeEventListener('click', closeRightMenu)
})

defineExpose({ calculationLastMessageTime })
</script>

<template>
  <ElAside class="kefu pt-5px h-100%" width="260px">
    <div class="color-[#999] font-bold my-10px">
      会话记录({{ kefuStore.getConversationList.length }})
    </div>
    <div
      v-for="item in kefuStore.getConversationList"
      :key="item.id"
      :class="{ active: item.id === activeConversationId, pinned: item.adminPinned }"
      class="kefu-conversation px-10px flex items-center"
      @click="openRightMessage(item)"
      @contextmenu.prevent="rightClick($event as PointerEvent, item)"
    >
      <div class="flex justify-center items-center w-100%">
        <div class="flex justify-center items-center w-50px h-50px">
          <!-- 头像 + 未读 -->
          <ElBadge
            :hidden="item.adminUnreadMessageCount === 0"
            :max="99"
            :value="item.adminUnreadMessageCount"
          >
            <ElAvatar :src="item.userAvatar" alt="avatar" />
          </ElBadge>
        </div>
        <div class="ml-10px w-100%">
          <div class="flex justify-between items-center w-100%">
            <span class="username">{{ item.userNickname }}</span>
            <span class="color-[#999]" style="font-size: 13px">
              {{ lastMessageTimeMap.get(item.id) ?? '计算中' }}
            </span>
          </div>
          <!-- 最后聊天内容 -->
          <div
            v-dompurify-html="
              getConversationDisplayText(item.lastMessageContentType, item.lastMessageContent)
            "
            class="last-message flex items-center color-[#999]"
          >
          </div>
        </div>
      </div>
    </div>

    <!-- 右键，进行操作（类似微信） -->
    <ul v-show="showRightMenu" :style="rightMenuStyle" class="right-menu-ul">
      <li
        v-show="!rightClickConversation?.adminPinned"
        class="flex items-center"
        @click.stop="handleUpdateConversationPinned(true)"
      >
        <Icon class="mr-5px" icon="ep:top" />
        置顶会话
      </li>
      <li
        v-show="rightClickConversation?.adminPinned"
        class="flex items-center"
        @click.stop="handleUpdateConversationPinned(false)"
      >
        <Icon class="mr-5px" icon="ep:bottom" />
        取消置顶
      </li>
      <li class="flex items-center" @click.stop="handleDeleteConversation">
        <Icon class="mr-5px" color="red" icon="ep:delete" />
        删除会话
      </li>
      <li class="flex items-center" @click.stop="closeRightMenu">
        <Icon class="mr-5px" color="red" icon="ep:close" />
        取消
      </li>
    </ul>
  </ElAside>
</template>

<style lang="scss" scoped>
.kefu {
  background-color: var(--app-content-bg-color);

  &-conversation {
    height: 60px;
    //background-color: #fff;
    //transition: border-left 0.05s ease-in-out; /* 设置过渡效果 */

    .username {
      max-width: 60%;
      min-width: 0;
    }

    .last-message {
      font-size: 13px;
    }

    .last-message,
    .username {
      display: -webkit-box;
      overflow: hidden;
      text-overflow: ellipsis;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 1;
    }
  }

  .active {
    background-color: rgb(128 128 128 / 50%); // 透明色，暗黑模式下也能体现
  }

  .right-menu-ul {
    position: absolute;
    width: 130px;
    padding: 5px;
    margin: 0;
    list-style-type: none; /* 移除默认的项目符号 */
    background-color: var(--app-content-bg-color);
    border-radius: 12px;
    box-shadow: 0 2px 4px rgb(0 0 0 / 10%); /* 阴影效果 */

    li {
      padding: 8px 16px;
      cursor: pointer;
      border-radius: 12px;
      transition: background-color 0.3s; /* 平滑过渡 */
      &:hover {
        background-color: var(--left-menu-bg-active-color); /* 悬停时的背景颜色 */
      }
    }
  }
}
</style>
