export const FORMULA_MODE_OPTIONS = [
  { label: '行内公式（$...$）', value: 'inline' },
  { label: '独立成行（$$...$$）', value: 'block' }
] // 公式的排版方式选项

export const FORMULA_TEMPLATES = [
  { label: '分数', latex: '\\frac{a}{b}' },
  { label: '平方根', latex: '\\sqrt{x}' },
  { label: 'n 次根号', latex: '\\sqrt[n]{x}' },
  { label: '上下标', latex: 'x_{i}^{2}' },
  { label: '求和', latex: '\\sum_{i=1}^{n} x_i' },
  { label: '定积分', latex: '\\int_{a}^{b} f(x)\\,\\mathrm{d}x' },
  { label: '极限', latex: '\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1' },
  { label: '求根公式', latex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}' },
  { label: '二阶矩阵', latex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
  { label: '方程组', latex: '\\begin{cases} x + y = 1 \\\\ x - y = 0 \\end{cases}' },
  { label: '三角与希腊字母', latex: '\\sin^2\\theta + \\cos^2\\theta = 1' },
  {
    label: '化学方程式',
    latex: '\\mathrm{2H_2 + O_2 \\xrightarrow{\\text{点燃}} 2H_2O}'
  }
] // 常用公式模板

/**
 * 依次匹配：转义的 \$（跳过）、$$...$$（第 1 组）、$...$（第 2 组）
 *
 * 避免把货币当成公式：行内公式的首尾不能是空白，结尾的 $ 后面不能是数字，例如「$100 和 $200」；
 * 开头不能是数字加中文，例如「单价 $100，求 $x$」中的 $100
 */
const FORMULA_REGEX =
  /\\\$|\$\$((?:\\[\s\S]|[^$\\])+)\$\$|\$(?![\s$]|\d+(?:[.,]\d+)*\s*[\u3000-\u303F\u4E00-\u9FFF\uFF00-\uFFEF])((?:\\[\s\S]|[^$\\])*?(?:\\\S|[^\s$\\]))\$(?!\d)/g

const SKIP_SELECTOR = 'code, pre, script, style, .katex, .katex-error' // 不解析公式的元素

let katexLoader: ReturnType<typeof importKatex> | undefined // 只加载一次，所有公式共用

/** 动态导入 KaTeX 与样式，不进入首屏主包 */
async function importKatex() {
  const [{ default: katex }] = await Promise.all([
    import('katex'),
    import('katex/dist/katex.min.css')
  ])
  return katex
}

/** 加载 KaTeX；失败后清空缓存，下次可以重试 */
function loadKatex() {
  katexLoader ??= importKatex().catch((error) => {
    katexLoader = undefined
    throw error
  })
  return katexLoader
}

/** 查找文本中的公式 */
export function matchFormulas(text: string) {
  return [...text.matchAll(FORMULA_REGEX)].filter((match) => match[1] || match[2])
}

/** 是否包含公式 */
export function hasFormula(text?: string) {
  return !!text && matchFormulas(text).length > 0
}

/** 将 LaTeX 渲染为 HTML */
export async function renderFormulaToString(
  latex: string,
  displayMode: boolean,
  throwOnError = false
) {
  const katex = await loadKatex()
  return katex.renderToString(latex.replaceAll('\u00A0', ' '), {
    displayMode,
    throwOnError,
    strict: false, // 允许公式中直接书写中文
    maxSize: 20 // 限制自定义尺寸，避免超大公式遮挡页面，单位：em
  })
}

/** 查找元素内包含公式的文本节点 */
function getFormulaTextNodes(el: HTMLElement) {
  const walker = document.createTreeWalker(
    el,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    (node) => {
      if (node instanceof Element) {
        return node.matches(SKIP_SELECTOR) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP
      }
      return hasFormula(node.textContent ?? '') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP
    }
  )
  const nodes: Text[] = []
  while (walker.nextNode()) {
    nodes.push(walker.currentNode as Text)
  }
  return nodes
}

/** 将文本转换为文档片段：公式渲染为 span，其余内容仍是文本节点 */
async function buildFormulaFragment(text: string) {
  const fragment = document.createDocumentFragment()
  let lastIndex = 0
  for (const match of matchFormulas(text)) {
    const displayMode = !!match[1]
    const span = document.createElement('span')
    span.innerHTML = await renderFormulaToString(match[1] || match[2], displayMode)
    if (displayMode) {
      span.style.cssText = 'display: block; overflow: auto hidden' // 公式过长时，在自身区域内横向滚动
    }
    fragment.append(text.slice(lastIndex, match.index), span)
    lastIndex = match.index + match[0].length
  }
  fragment.append(text.slice(lastIndex))
  return fragment
}

/**
 * 渲染元素内的公式：只替换文本节点，不改动已有标签与属性
 *
 * @param el 元素
 * @param isActive 渲染结果是否仍然有效；返回 false 时不再写入
 */
export async function renderFormulasInElement(el: HTMLElement, isActive = () => true) {
  const nodes = getFormulaTextNodes(el)
  const fragments = await Promise.all(nodes.map((node) => buildFormulaFragment(node.data)))
  if (!isActive()) {
    return
  }
  // 等待期间已被移除的节点，无需替换
  nodes.forEach((node, index) => {
    if (el.contains(node)) {
      node.replaceWith(fragments[index])
    }
  })
}

/** 将公式追加到富文本末尾：最后是段落时接在段落内，否则新增段落 */
export function appendFormulaToHtml(html: string, formula: string) {
  const content = formula.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  return /<\/p>\s*$/i.test(html)
    ? html.replace(/<\/p>\s*$/i, () => `${content}</p>`) // 使用函数，避免 $$ 被当成替换符
    : `${html}<p>${content}</p>`
}
