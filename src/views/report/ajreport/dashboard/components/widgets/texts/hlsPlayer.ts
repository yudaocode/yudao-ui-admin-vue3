/**
 * 视频组件（widgetVideo）的 HLS 直播流（.m3u8，上游 I41XNA）播放。
 * 一律按需动态加载宿主已有的 video.js 8，由其内置的 http-streaming（VHS）选择播放方式：
 * - 非 Safari（Chrome、Edge、Firefox）且支持 MSE 时用 MSE 播放（VHS 默认 overrideNative）。
 *   不能只看 canPlayType：新版 Chrome 对 application/vnd.apple.mpegurl 也返回非空，但原生播放实测 MediaError 4、不前进
 * - Safari、iOS，或没有 MSE 时，退回 video.js 的原生 HLS（Html5 tech 直接播 .m3u8）
 * 只在大屏里真的出现 .m3u8 地址时才下载 video.js，不进首屏。
 * FLV（.flv，监控视频组件 widgetVideoMonitor）仍由 mpegts.js 播放，不经过这里。
 * RTSP 浏览器不能直接播放，需要流媒体服务转成 HLS / HTTP-FLV / WebRTC 后填转换后的地址
 */

/** 地址是否为 HLS 播放列表：第一个 ? 或 # 之前的路径以 .m3u8 结尾（忽略查询参数和锚点） */
export const isHlsUrl = (url: unknown): url is string =>
  typeof url === 'string' && /^[^?#]*\.m3u8(?:[?#]|$)/i.test(url.trim())

/** 播放参数：同视频组件的「循环播放」「自动播放(静音)」 */
export interface HlsOptions {
  loop?: boolean
  autoplay?: boolean
  /** 开始加载时回报实际播放方式：mse（VHS）或 native（浏览器原生），便于排查和验收 */
  onMode?: (mode: 'mse' | 'native') => void
}

/**
 * 在 host 里创建播放器播放 HLS 地址，返回销毁函数（换地址、组件卸载时调用）。
 * video.js 会改写所挂元素的 DOM，这里在 host 内自建 video 元素交给它，不碰 Vue 管理的节点
 *
 * @param host 播放器容器（Vue 只渲染这个空容器）
 * @param url .m3u8 地址
 * @param options 循环、自动播放
 */
export const mountHlsPlayer = async (
  host: HTMLElement,
  url: string,
  options: HlsOptions
): Promise<() => void> => {
  const [mod] = await Promise.all([import('video.js'), import('video.js/dist/video-js.css')])
  const videojs = mod.default
  const video = document.createElement('video')
  video.className = 'video-js'
  video.playsInline = true
  host.appendChild(video)
  const player = videojs(video, {
    controls: true,
    autoplay: options.autoplay ? 'muted' : false, // 浏览器只允许静音自动播放，同原来的视频组件
    loop: !!options.loop,
    muted: !!options.autoplay,
    liveui: true,
    fill: true,
    sources: [{ src: url, type: 'application/x-mpegURL' }]
  })
  // VHS 接管时 tech 上有 vhs（MSE），否则为 Html5 tech 原生播放
  player.on('loadstart', () => options.onMode?.((player.tech(true) as any)?.vhs ? 'mse' : 'native'))
  return () => player.dispose()
}
