import { isDarkColor } from '@/utils/color'
import { SURVEY_COLOR_PATTERN } from '@/views/survey/components/schema'

export const WIDGET_DEFAULT_TEXT = '填写问卷' // 按钮的默认文案
export const WIDGET_DEFAULT_COLOR = '#409eff' // 按钮的默认背景色，问卷没有主色时使用
export const WIDGET_DEFAULT_WIDTH = 460 // 抽屉的默认宽度，像素
export const WIDGET_MIN_WIDTH = 320 // 抽屉的最小宽度，像素
export const WIDGET_MAX_WIDTH = 800 // 抽屉的最大宽度，像素

/** 侧边悬浮挂件的配置 */
export interface SurveyWidgetConfig {
  url: string // 问卷链接
  text: string // 按钮文案，为空时使用默认文案
  color: string // 按钮背景色，6 位十六进制
  position: 'left' | 'right' // 悬浮位置
  width: number // 抽屉宽度，像素
}

/** 转为可放入 script 标签的 JSON；转义尖括号与行分隔符，避免内容提前结束标签或破坏语法 */
function toScriptJson(value: unknown): string {
  return JSON.stringify(value, null, 2).replace(
    /[<>\u2028\u2029]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`
  )
}

/**
 * 生成侧边悬浮挂件的嵌入代码：悬浮按钮，点击后滑出加载问卷的抽屉
 *
 * 代码运行在第三方网页，不依赖任何库，也不写全局变量；内容放在 Shadow DOM 内，与网页的样式互不影响
 */
export function buildWidgetCode({ color, position, text, url, width }: SurveyWidgetConfig): string {
  const buttonColor = SURVEY_COLOR_PATTERN.test(color) ? color : WIDGET_DEFAULT_COLOR
  const config = toScriptJson({
    url,
    text: text.trim() || WIDGET_DEFAULT_TEXT,
    color: buttonColor,
    textColor: isDarkColor(buttonColor) ? '#ffffff' : '#1f2937',
    position,
    width
  }).replace(/\n/g, '\n  ') // 与代码的缩进一致
  return `<script>
(function () {
  var config = ${config};
  var font = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';

  function create(tag, css, parent) {
    var element = document.createElement(tag);
    element.style.cssText = css;
    parent.appendChild(element);
    return element;
  }

  function init() {
    var left = config.position === 'left';
    var side = left ? 'left:0;' : 'right:0;';
    var hidden = left ? 'translateX(-100%)' : 'translateX(100%)';
    var opened = false;
    var overflow = '';

    var host = create('div', 'all:initial;position:fixed;top:0;left:0;z-index:2147483000;', document.body);
    var root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;

    // 悬浮按钮
    var button = create('button', side + 'position:fixed;top:50%;transform:translateY(-50%);box-sizing:border-box;max-height:90vh;padding:14px 9px;border:0;border-radius:' + (left ? '0 8px 8px 0' : '8px 0 0 8px') + ';background:' + config.color + ';color:' + config.textColor + ';font:14px/20px ' + font + ';letter-spacing:2px;writing-mode:vertical-rl;cursor:pointer;box-shadow:0 2px 12px rgba(0,0,0,.2);', root);
    button.type = 'button';
    button.textContent = config.text;
    button.setAttribute('aria-haspopup', 'dialog');

    // 遮罩与抽屉
    var mask = create('div', 'position:fixed;top:0;right:0;bottom:0;left:0;background:rgba(0,0,0,.45);opacity:0;visibility:hidden;transition:opacity .25s,visibility .25s;', root);
    var panel = create('div', side + 'position:fixed;top:0;bottom:0;display:flex;flex-direction:column;width:' + config.width + 'px;max-width:100vw;background:#fff;box-shadow:0 0 24px rgba(0,0,0,.2);visibility:hidden;transform:' + hidden + ';transition:transform .25s,visibility .25s;', root);
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', config.text);
    var header = create('div', 'display:flex;flex:none;align-items:center;justify-content:space-between;box-sizing:border-box;height:44px;padding:0 4px 0 16px;border-bottom:1px solid #e5e7eb;color:#1f2937;font:600 15px/22px ' + font + ';', panel);
    create('span', '', header).textContent = config.text;
    var close = create('button', 'width:40px;height:40px;padding:0;border:0;background:transparent;color:#6b7280;font:24px/40px ' + font + ';cursor:pointer;', header);
    close.type = 'button';
    close.textContent = '\\u00d7';
    close.setAttribute('aria-label', '关闭');
    var frame = create('iframe', 'flex:1;width:100%;min-height:0;border:0;', panel);
    frame.title = config.text;
    frame.allow = 'geolocation; camera';

    function toggle(visible) {
      if (opened === visible) {
        return;
      }
      opened = visible;
      // 首次打开时加载问卷，关闭后保留已填内容
      if (visible && !frame.src) {
        frame.src = config.url;
      }
      mask.style.opacity = visible ? '1' : '0';
      mask.style.visibility = visible ? 'visible' : 'hidden';
      panel.style.visibility = visible ? 'visible' : 'hidden';
      panel.style.transform = visible ? 'none' : hidden;
      // 打开时禁止网页滚动，关闭后恢复
      if (visible) {
        overflow = document.documentElement.style.overflow;
        document.documentElement.style.overflow = 'hidden';
        close.focus();
      } else {
        document.documentElement.style.overflow = overflow;
        button.focus();
      }
    }

    button.addEventListener('click', function () { toggle(true); });
    close.addEventListener('click', function () { toggle(false); });
    mask.addEventListener('click', function () { toggle(false); });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        toggle(false);
      }
    });
  }

  if (document.body) {
    init();
  } else {
    document.addEventListener('DOMContentLoaded', init);
  }
})();
</script>`
}

/** 生成预览网页，用与嵌入代码相同的脚本展示实际效果 */
export function buildWidgetPreviewHtml(code: string): string {
  const line = (width: number) =>
    `<div style="width:${width}%;height:12px;margin-top:14px;border-radius:6px;background:#e5e7eb"></div>`
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="utf-8"><title>挂件预览</title></head>
<body style="margin:0;padding:24px 64px;background:#f9fafb">
<div style="width:30%;height:20px;border-radius:6px;background:#d1d5db"></div>
${[92, 86, 90, 60, 88, 82, 45].map(line).join('\n')}
${code}
</body>
</html>`
}
