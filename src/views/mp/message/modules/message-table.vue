<script lang="ts" setup>
import type { MpMessageRespVO } from '@/api/mp/message'

import { MpMsgType } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { WxLocation } from '@/views/mp/components/wx-location'
import { WxMusic } from '@/views/mp/components/wx-music'
import { WxNews } from '@/views/mp/components/wx-news'
import { WxVideoPlayer } from '@/views/mp/components/wx-video-play'
import { WxVoicePlayer } from '@/views/mp/components/wx-voice-play'

const props = defineProps<{
  list: MpMessageRespVO[]
  loading: boolean
}>()

const emit = defineEmits<{ send: [userId: number] }>()
</script>

<template>
  <div>
    <ElTable v-loading="props.loading" :data="props.list">
      <ElTableColumn
        label="发送时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="消息类型" align="center" prop="type" width="80" />
      <ElTableColumn label="发送方" align="center" prop="sendFrom" width="80">
        <template #default="scope">
          <ElTag v-if="scope.row.sendFrom === 1" type="success">粉丝</ElTag>
          <ElTag v-else type="info">公众号</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="用户标识" align="center" prop="openid" width="300" />
      <ElTableColumn label="内容" prop="content">
        <template #default="scope">
          <!-- 【事件】区域 -->
          <div v-if="scope.row.type === MpMsgType.Event && scope.row.event === 'subscribe'">
            <ElTag type="success">关注</ElTag>
          </div>
          <div v-else-if="scope.row.type === MpMsgType.Event && scope.row.event === 'unsubscribe'">
            <ElTag type="danger">取消关注</ElTag>
          </div>
          <div v-else-if="scope.row.type === MpMsgType.Event && scope.row.event === 'CLICK'">
            <ElTag>点击菜单</ElTag>
            【{{ scope.row.eventKey }}】
          </div>
          <div v-else-if="scope.row.type === MpMsgType.Event && scope.row.event === 'VIEW'">
            <ElTag>点击菜单链接</ElTag>
            【{{ scope.row.eventKey }}】
          </div>
          <div
            v-else-if="scope.row.type === MpMsgType.Event && scope.row.event === 'scancode_waitmsg'"
          >
            <ElTag>扫码结果</ElTag>
            【{{ scope.row.eventKey }}】
          </div>
          <div
            v-else-if="scope.row.type === MpMsgType.Event && scope.row.event === 'scancode_push'"
          >
            <ElTag>扫码结果</ElTag>
            【{{ scope.row.eventKey }}】
          </div>
          <div v-else-if="scope.row.type === MpMsgType.Event && scope.row.event === 'pic_sysphoto'">
            <ElTag>系统拍照发图</ElTag>
          </div>
          <div
            v-else-if="
              scope.row.type === MpMsgType.Event && scope.row.event === 'pic_photo_or_album'
            "
          >
            <ElTag>拍照或者相册</ElTag>
          </div>
          <div v-else-if="scope.row.type === MpMsgType.Event && scope.row.event === 'pic_weixin'">
            <ElTag>微信相册</ElTag>
          </div>
          <div
            v-else-if="scope.row.type === MpMsgType.Event && scope.row.event === 'location_select'"
          >
            <ElTag>选择地理位置</ElTag>
          </div>
          <div v-else-if="scope.row.type === MpMsgType.Event && scope.row.event === 'SCAN'">
            <ElTag type="success">扫码</ElTag>
          </div>
          <div v-else-if="scope.row.type === MpMsgType.Event">
            <ElTag type="danger">未知事件类型</ElTag>
          </div>
          <!-- 【消息】区域 -->
          <div v-else-if="scope.row.type === MpMsgType.Text">{{ scope.row.content }}</div>
          <div v-else-if="scope.row.type === MpMsgType.Voice">
            <WxVoicePlayer :url="scope.row.mediaUrl" :content="scope.row.recognition" />
          </div>
          <div v-else-if="scope.row.type === MpMsgType.Image">
            <a target="_blank" :href="scope.row.mediaUrl">
              <img :src="scope.row.mediaUrl" style="width: 100px" />
            </a>
          </div>
          <div v-else-if="scope.row.type === MpMsgType.Video || scope.row.type === 'shortvideo'">
            <WxVideoPlayer :url="scope.row.mediaUrl" style="margin-top: 10px" />
          </div>
          <div v-else-if="scope.row.type === MpMsgType.Link">
            <ElTag>链接</ElTag>
            ：
            <a :href="scope.row.url" target="_blank">{{ scope.row.title }}</a>
          </div>
          <div v-else-if="scope.row.type === MpMsgType.Location">
            <WxLocation
              :label="scope.row.label"
              :location-y="scope.row.locationY"
              :location-x="scope.row.locationX"
            />
          </div>
          <div v-else-if="scope.row.type === MpMsgType.Music">
            <WxMusic
              :title="scope.row.title"
              :description="scope.row.description"
              :thumb-media-url="scope.row.thumbMediaUrl"
              :music-url="scope.row.musicUrl"
              :hq-music-url="scope.row.hqMusicUrl"
            />
          </div>
          <div v-else-if="scope.row.type === MpMsgType.News">
            <WxNews :articles="scope.row.articles" />
          </div>
          <div v-else>
            <ElTag type="danger">未知消息类型</ElTag>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="emit('send', scope.row.userId)"
            v-hasPermi="['mp:message:send']"
          >
            消息
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </div>
</template>
