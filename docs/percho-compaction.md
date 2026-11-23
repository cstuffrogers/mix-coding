# Percho 压缩（compaction）的真实机制

> 本文件里的结论全部来自 `resources/app.asar` 里的**实际实现**，不是文档转述。
> 复核命令写在每节末尾 —— 换了 Percho 版本要重跑。

## 一句话

**`reserveTokens` 管「什么时候压缩」，`model.maxTokens` 管「摘要能写多长」。**
搞混这两个，就会去调错开关。

---

## 1. `reserveTokens` 不影响摘要长度

`app.asar` 里压缩模块的函数签名（打包后变量名被压过，注释还在）：

```js
export async function generateSummary(
  currentMessages: Message[],
  model: Model<any>,
  // Unused. Kept for existing callers; summaries use the model's output limit (#9512).
  _reserveTokens: number | undefined,
  ...
)
```

参数名前面带下划线 + 注释明说 **Unused**。所以：

| 你改 `reserveTokens` | 实际效果 |
|---|---|
| 变大 | 压缩**更早**触发（剩余空间还多时就开始） |
| 变小 | 压缩**更晚**触发 |

触发条件是 `contextTokens > contextWindow - reserveTokens`。`reserveTokens` 只是
「留多少空闲空间」的门槛，**跟摘要写多长没有关系**。

`~/.pi/agent/settings.json` 里它躺在 `compaction` 下面，看起来像压缩调参 —— 这是最容易误判的地方。

### 复核

```bash
node -e "const s=require('fs').readFileSync(process.argv[1]).toString('latin1');
const i=s.indexOf('summaries use the model\'s output limit');
console.log(s.slice(i-260,i+120).replace(/[^\x20-\x7e]/g,'?'))" \
  "C:/Users/Administrator/AppData/Local/Programs/Percho/resources/app.asar"
```

---

## 2. 摘要预算 = `model.maxTokens`（再按上下文余量夹一次）

```js
const CONTEXT_SAFETY_TOKENS = 4096;
const MIN_MAX_TOKENS = 1;

function clampMaxTokensToContext(model, context, maxTokens) {
  if (model.contextWindow <= 0) return Math.max(MIN_MAX_TOKENS, maxTokens);
  const available = model.contextWindow - estimateContextTokens(context).tokens - CONTEXT_SAFETY_TOKENS;
  return Math.min(maxTokens, Math.max(MIN_MAX_TOKENS, available));
}
```

摘要请求本身**不传 `maxTokens`**（`createSummarizationOptions()` 只装 signal / apiKey /
reasoning 等），于是下游用 `options?.maxTokens ?? model.maxTokens` —— 也就是**模型的输出上限**。

两层夹取：

1. 先被 `model.maxTokens` 封顶；
2. 再被 `contextWindow - 当前对话 token - 4096` 夹一次（`contextWindow <= 0` 时跳过）。

第 2 层意味着：**对话越大，留给摘要输出的空间越小**。所以让压缩更早触发（`reserveTokens` 调大）
反而对「摘要被截断」有利 —— 触发时对话更小，`available` 更大。

---

## 3. `generation hit the token cap` 到底什么意思

```js
function getSummarizationFailure(response, label) {
  if (response.stopReason === 'error') return `${label} failed: ${response.errorMessage || 'Unknown error'}`;
  if (response.stopReason === 'length')
    return `${label} failed: generation hit the token cap and the summary is incomplete`;
}
```

`stopReason === 'length'` = 模型正好吐满 `maxTokens` 然后被切断。
**不是网络错误、不是超时、不是额度问题** —— 是「摘要需要写的字数超过了你给的上限」。

排查顺序：

1. 这个模型的 `maxTokens` 是多少？
2. 上游服务商真的允许这么大吗？

---

## 4. 自定义 provider 的兜底值：`maxTokens` 16384 / `contextWindow` 128000

`~/.pi/agent/models.json` 里自定义 provider 的模型条目，缺字段时：

```js
contextWindow: definition.contextWindow ?? 128000,
maxTokens: definition.maxTokens ?? 16384,
```

也就是说 —— **写了 `id` 不写 `maxTokens`，摘要上限就是 16384**。这个默认值不显眼，
而它正是「压缩失败」最常见的成因。

顺带：`config.json` 不存在不奇怪，Percho 的模型配置在 `models.json`（providers 数组）+ `settings.json`。

### 复核

```bash
node -e "const s=require('fs').readFileSync(process.argv[1]).toString('latin1');
const i=s.indexOf('maxTokens:definition.maxTokens??16384');
console.log(i>0 ? s.slice(i-200,i+60).replace(/[^\x20-\x7e]/g,'?') : '未命中')" \
  "C:/Users/Administrator/AppData/Local/Programs/Percho/resources/app.asar"
```

---

## 5. 改完必须重启 Percho

`~/.pi/agent/settings.json` 与 `models.json` **只在启动时读一次**。
改完不重启 = 没改。重启后想验证，看下一次自动压缩是否还报
`generation hit the token cap`。

---

## 6. 一次真实的排查记录（2026-10-27）

Percho 报 `Summarization failed: generation hit the token cap and the summary is incomplete`。

- 当时活动模型：`myapi / cn:deepseek-v4.1-flash`
- `models.json` 里该条目**只有 `id`，没有 `maxTokens`** → 落到兜底 **16384**
- 摘要写不完 → `stopReason: 'length'` → 报「token cap」

修法：给该条目补 `maxTokens: 32768`（同一个模型在另一个 provider 下也是这个值）。
**需要重启 Percho 生效。**

同一个 `models.json` 里其它 provider 的条目如果也没写 `maxTokens`，同样落到 16384 ——
不是故障，但和别的模型不一致，值得逐条核一遍。

---

## 7. 别信「`0.8 × reserveTokens`」这个公式

排查过程中出现过「摘要输出预算 = `min(0.8 × reserveTokens, maxTokens)`」的说法 ——
**在 Percho 0.6.5 的 `app.asar` 里找不到任何对应的实现**。全文只有 `reserveTokens` 作为
触发门槛出现，摘要预算从头到尾用 `model.maxTokens`。

这类「看起来很像」的公式一旦进了文档，就会让人去调错开关（把 `reserveTokens` 调大，
以为摘要能变长，实际只是压缩更早触发）。**要么贴出源码位置，要么不写。**
