import { isConversationMode } from './platform.js';
import { hasMcpServer } from './mcp-config.js';
import { existsSync } from "fs";
import { join } from 'path';
import { execSync } from 'child_process';
import { PROJECT_ROOT, findResourceDir } from './paths.js';
import { staleFlagDetail } from './flag-stamp.js';

// 移动端平台事实的唯一出处：用户显式指定（ctx.platform，接受 ios/android/both）
// 或 detectProject 的探测结果（ctx.platforms / ctx.project_type，expo 视为双端）。
// 文件类谓词一律按「目标项目」看，不能用 import 时冻结的 PROJECT_ROOT（= cwd 或
// $MIX_CODING_PROJECT_DIR）—— 那样 `--target 别的项目` 时判定的是引擎自己。
function rootOf(ctx) {
  return ctx?.targetPath || PROJECT_ROOT;
}

function platformFlags(ctx) {
  const explicit = ctx?.platform;
  const detected = ctx?.platforms || {};
  const both = explicit === 'both' || ctx?.project_type === 'expo';
  return {
    ios: both || explicit === 'ios' || detected.ios === true,
    android: both || explicit === 'android' || detected.android === true,
  };
}


const SIMPLE_CONDITIONS = {
  frontend_involved: (ctx) =>
    ctx.selectedTheme === 'animal-island' ||
    ctx.selectedTheme === 'liquid-glass' ||
    /前端|UI|界面|页面|组件|样式|设计/i.test(ctx.prompt || ''),

  selected_theme_liquid_glass: (ctx) =>
    ctx.selectedTheme === 'liquid-glass' ||
    /液态玻璃|liquid.?glass/i.test(ctx.prompt || ''),

  // File-existence guards (used by plan/cicd/setup scenes)
  build_artifacts_exist: (ctx) => ['build', 'dist', '.next'].some((dir) => existsSync(join(rootOf(ctx), dir))),
  planning_files_exist: (ctx) => ['plan.md', 'findings.md', 'progress.md'].some((f) => existsSync(join(rootOf(ctx), f))),
  spec_file_exists: (ctx) => ['spec.md', 'specs'].some((f) => existsSync(join(rootOf(ctx), f))),
  spec_file_not_exists: (ctx) => ['spec.md', 'specs'].every((f) => !existsSync(join(rootOf(ctx), f))),
  setupConfigured: (ctx) => ctx?.setupConfigured === true || ctx?.e2eConfigured === true || ctx?.monitorConfigured === true,
  has_frontend_changes: (ctx) => ctx?.has_frontend_changes === true,
  // 以前这里还有 `|| ctx?.user_confirmed === true`：任何一步确认（哪怕问的是「是否提交代码」）
  // 都会把 SHA256 认证默默打开。认证只看它自己的开关，别沾别人的表态。
  attestation_enabled: (ctx) => ctx?.attestation_enabled === true,
  awesome_design_md_used: (ctx) => ctx?.awesome_design_md_used === true || ctx?.user_selected_brand !== undefined,
  ai_design: (ctx) => Array.isArray(ctx?.selected_modes) && ctx.selected_modes.includes('ai_design'),
  full_audit: (ctx) => Array.isArray(ctx?.selected_modes) && ctx.selected_modes.includes('full_audit'),
  code_review: (ctx) => Array.isArray(ctx?.selected_modes) && ctx.selected_modes.includes('code_review'),
  analyze_only: (ctx) => Array.isArray(ctx?.selected_modes) && ctx.selected_modes.includes('analyze_only'),
  quality_tools: (ctx) => Array.isArray(ctx?.selected_modes) && ctx.selected_modes.includes('quality_tools'),
  security_deep: (ctx) => Array.isArray(ctx?.selected_modes) && ctx.selected_modes.includes('security_deep'),
  // ui-polish 的「落地页设计」模式：选了才跑 0.07 / 9.53 两个 landing-page-design 步骤。
  // 不默认开：该技能会接管文案与具体数值，与品牌预设有正面冲突，
  // 裁决规则写在 .claude/skills/landing-page-design/SKILL.md 文末附录。
  landing_page: (ctx) => Array.isArray(ctx?.selected_modes) && ctx.selected_modes.includes('landing_page'),

  // ui-polish 的「3D Hero 背景」模式：选了才跑 0.08 / 9.54 两个 threeui 步骤。
  // 不默认开：3D 是表现层手段，只有用户明确要做 3D 首屏时才介入，避免对普通美化场景强加。
  three_d_hero: (ctx) => Array.isArray(ctx?.selected_modes) && ctx.selected_modes.includes('three_d_hero'),

  user_confirmed_open_design: (ctx) =>
    ctx.user_confirmed_open_design === true,

  user_confirmed_refactor: (ctx) =>
    ctx.user_confirmed_refactor === true,

  open_design_executed: (ctx) =>
    ctx.open_design_executed === true,

  user_mentioned_competitor_or_domain: (ctx) =>
    /竞品|对比|领域|市场|同类|竞争对手|分析/i.test(ctx.prompt || ''),

  // 需求意图（new-project 靠它决定要不要取 Supabase/Stripe/Resend 模板）。
  // 以前这三个键只出现在 WorkflowContext 的 typedef 里，**没有任何地方给它赋值**，
  // 于是 new-project 的 1.3/1.4/1.5 三步条件恒假 —— 永远不执行。
  database_required: (ctx) =>
    ctx.database_required === true || ctx.databaseRequired === true ||
    /数据库|数据表|表结构|持久化|存储层|database|postgres|supabase|mysql|sqlite|prisma|drizzle/i.test(ctx.prompt || ''),

  payment_required: (ctx) =>
    ctx.payment_required === true || ctx.paymentRequired === true ||
    /支付|付款|订阅|计费|收费|充值|payment|stripe|checkout|subscription|billing/i.test(ctx.prompt || ''),

  email_required: (ctx) =>
    ctx.email_required === true || ctx.emailRequired === true ||
    /邮件|邮箱|通知信|验证信|邮件模板|email|resend|newsletter/i.test(ctx.prompt || ''),

  // CE Plugin — check for actual installation file
  plugin_ce_available: (ctx) => {
    const ceConfig = join(rootOf(ctx), '.claude', 'plugins', 'compound-engineering.json');
    return existsSync(ceConfig);
  },

  // Claude Code skills — not callable from CLI subprocess.
  // Detect CLAUDECODE env var: when running inside a Claude Code session,
  // the Skill tool IS available. When running in a standalone CLI, it's not.
  conversation_mode: () => isConversationMode(),
  mattpocock_skill_available: () => isConversationMode(),
  web_design_engineer_available: () => isConversationMode(),
  ai_friendly_web_design_available: () => isConversationMode(),

  impeccable_available: () => {
    return existsSync(join(findResourceDir('skills', 'impeccable'), 'SKILL.md'));
  },

  awesome_design_md_available: () => {
    return existsSync(join(findResourceDir('skills', 'awesome-design-md'), 'SKILL.md'));
  },

  landing_page_design_available: () => {
    return existsSync(join(findResourceDir('skills', 'landing-page-design'), 'SKILL.md'));
  },

  // ThreeUI（MengTo/threeui）：React + Three.js 3D 组件目录的选用与 Hero 背景集成配方。
  // 与 landing-page-design 同为「设计表现层」技能，条件口径一致：看 SKILL.md 在不在。
  threeui_available: () => {
    return existsSync(join(findResourceDir('skills', 'threeui'), 'SKILL.md'));
  },

  // fast-anything（EL4CTEO/fast-anything，MIT）：把应用里最热的纯函数移植到 Rust，
  // 用录制回放证明等价后可回退地替换。条件口径比设计类 skill 严一档：除了 SKILL.md，
  // 还要 CLI（npm i -g @el4cteo/fast-anything）和 Rust 工具链（cargo）都在，否则
  // /optimize 的移植步骤会跑不起来，直接判不满足跳过。
  fast_anything_available: () => {
    if (!existsSync(join(findResourceDir('skills', 'fast-anything'), 'SKILL.md'))) return false;
    try {
      // eslint-disable-next-line sonarjs/no-os-command-from-path -- tool detection, not user-controlled
      execSync('fast-anything --version', { stdio: 'pipe', timeout: 5000 });
      // eslint-disable-next-line sonarjs/no-os-command-from-path -- tool detection, not user-controlled
      execSync('cargo --version', { stdio: 'pipe', timeout: 5000 });
      return true;
    } catch {
      return false;
    }
  },

  // `frontend_involved` 只认 prompt 里的「前端/UI/界面/页面/组件/样式/设计」，
  // 但 bug 报告的真实措辞是「登录框点了没反应」「弹窗关不掉」—— 一个都不命中。
  // 于是 feature 2.57 / bugfix 5.95 在真项目里恒假（而且唯一会写 has_frontend_changes 的
  // gitDiffNameOnly 不在场景里）。这里补「UI 名词 + 前端扩展名」这一层。
  frontend_surface_mentioned: (ctx) =>
    /按钮|弹窗|弹框|对话框|下拉|菜单|表单|输入框|搜索框|登录框|落地页|首页/i.test(ctx?.prompt || '') ||
    /详情页|列表页|侧栏|导航|布局|动画|滚动|点击|点了|悬浮|抽屉|tooltip|drawer|modal/i.test(ctx?.prompt || '') ||
    /[.](?:tsx|jsx|vue|svelte|astro|html?|css|scss|sass|less)(?:[\s'"`,]|$)/i.test(ctx?.prompt || ''),

  // 薄壳技能：SKILL.md 自带 20+ 条「老写法 → 平台原生」对照表，离线可用；
  // 完整 250 条指南靠 `npx modern-web-guidance` 按需查。所以可用性只看技能文件在不在，
  // 不看 CLI 装没装 —— 装了查得更全，没装也不该把写前 pre-flight 判成「不可用」。
  modern_web_guidance_available: () => {
    return existsSync(join(findResourceDir('skills', 'modern-web-guidance'), 'SKILL.md'));
  },

  mobile_ui_review_available: () => {
    // Skill() tool only available in conversation mode (CLAUDECODE=1)
    if (!isConversationMode()) return false;
    return existsSync(join(findResourceDir('skills', 'mobile-ui-review'), 'SKILL.md'));
  },

  webapp_testing_available: () => isConversationMode(),

  // MCP 条件看的是**真配置**（.pi/mcp.json / ~/.pi/agent/mcp.json / .claude/mcp.json）。
  // 以前这里是 isConversationMode()：在对话里就假定什么 MCP 都有，结果配置里只剩
  // 三个 server 时 github/sentry/tavily/context7 依然判「满足」，场景排了一堆
  // 调用不存在的工具的步骤。缺工具就把步骤跳过，比假装能用诚实。
  github_mcp_available: () => hasMcpServer('github'),
  sentry_mcp_available: () => hasMcpServer('sentry'),
  tavily_mcp_available: () => hasMcpServer('tavily'),
  context7_mcp_available: () => hasMcpServer('context7'),
  codegraph_mcp_available: () => hasMcpServer('codegraph'),
  crg_skill_available: () => isConversationMode(),
  supabase_mcp_available: () => hasMcpServer('supabase'),
  stripe_mcp_available: () => hasMcpServer('stripe'),
  resend_mcp_available: () => hasMcpServer('resend'),
  // memory/codeguardian 是引擎自带的 handler，不依赖 MCP
  memory_mcp_available: () => true,
  codeguardian_mcp_available: () => true,
  playwright_mcp_available: () => hasMcpServer('playwright'),

  // Mobile platform guards
  // `ctx.platform` 全引擎从来没人写（handlers/mobile/audit.js 的 detectProject 写的是
  // `project_type` + `platforms`）—— 只读 ctx.platform 就等于这三条条件恒假，
  // mobile-audit / mobile-release / mobile-onboard 里 iOS·Android 专有步骤永不执行。
  mobile_platform: (ctx) => {
    const flags = platformFlags(ctx);
    return flags.ios || flags.android;
  },
  ios_platform: (ctx) => platformFlags(ctx).ios,
  android_platform: (ctx) => platformFlags(ctx).android,
  // 测试环境真的被验证过（verifySetup 两项都 ok）。用它在「配置完成」通知上把关：
  // 没验证过就发「示例用例已就绪」是假信号。
  e2e_verified: (ctx) => ctx?.e2e_verified === true,

  // Mobile tool availability
  mobsf_mcp_available: () => hasMcpServer('mobsf'),
  mobsfscan_available: () => {
    try {
      // eslint-disable-next-line sonarjs/no-os-command-from-path -- tool detection, not user-controlled
      execSync('pip show mobsfscan 2>&1', { stdio: 'pipe', timeout: 5000 });
      return true;
    } catch { return false; }
  },
  bearer_mcp_available: () => hasMcpServer('bearer'),
  dependencycheck_available: (ctx) => {
    try {
      // eslint-disable-next-line sonarjs/no-os-command-from-path -- tool detection, not user-controlled
      execSync('dependency-check --version 2>&1', { stdio: 'pipe', timeout: 5000 });
      return true;
    } catch { /* not on PATH */ }
    const dcBat = join(rootOf(ctx), 'tools', 'dependency-check', 'bin', 'dependency-check.bat');
    return existsSync(dcBat);
  },
  detox_mcp_available: () => hasMcpServer('detox'),
};

/**
 * 谓词名清单：供契约测试（`conditions-contract.test.js`）枚举。
 * 场景条件里能直接写的名字只有这些（其余都得是 context 上真被写过的键）——
 * 写错一个字母就是一个恒假条件，而「条件不满足 → 跳过」看起来和正常跳过一模一样。
 */
export const CONDITION_PREDICATES = Object.freeze(Object.keys(SIMPLE_CONDITIONS));

// eslint-disable-next-line sonarjs/super-linear-regex
const CMP_RE = /^(\w+)\s*(===?|!==?)\s*(.+)$/;

function evalComparison(trimmed, ctx) {
  const cmpMatch = trimmed.match(CMP_RE);
  if (!cmpMatch) return null;
  const [, key, op, rawVal] = cmpMatch;
  const expected = rawVal.trim().replace(/^['"]|['"]$/g, '');
  // 左边可能是 SIMPLE_CONDITIONS 里的谓词（如 setupConfigured），它比 ctx 里
  // 一个宽松的布尔值更可信：`setupConfigured == false` 以前读 ctx.setupConfigured
  // （从没人赋值）→ String(undefined) !== 'false' → 恒假，失败通知永远不触发。
  const actual = key in SIMPLE_CONDITIONS ? SIMPLE_CONDITIONS[key](ctx) : ctx[key];
  if (op === '===' || op === '==') return String(actual) === expected;
  if (op === '!==' || op === '!=') return String(actual) !== expected;
  return null;
}

const LEN_RE = /^(\w+)\.length\s*(>|<|>=|<=)\s*(\d+)$/;

// Array/string membership: key.includes('value')
// eslint-disable-next-line sonarjs/super-linear-regex
const INCLUDES_RE = /^(\w+)\.includes\(\s*(['"]?)([^'")]+)\2\s*\)$/;

function evalIncludes(trimmed, ctx) {
  const m = trimmed.match(INCLUDES_RE);
  if (!m) return null;
  const [, key, , needle] = m;
  const val = ctx[key];
  if (Array.isArray(val)) return val.includes(needle);
  if (typeof val === 'string') return val.includes(needle);
  return false;
}

function evalLength(trimmed, ctx) {
  const lenMatch = trimmed.match(LEN_RE);
  if (!lenMatch) return null;
  const [, key, op, num] = lenMatch;
  const val = ctx[key];
  const len = Array.isArray(val) || (typeof val === 'string') ? val.length : 0;
  const n = parseInt(num, 10);
  switch (op) {
    case '>': return len > n;
    case '<': return len < n;
    case '>=': return len >= n;
    case '<=': return len <= n;
    default: return null;
  }
}

/**
 * 顶层切分：只在括号外、引号外的 `op` 处切开。
 *
 * 老实现是 `expr.split(' || ')` —— 括号里的 `||` 也被当成顶层的：
 * `(a || b) && c` 被切成 `['(a', 'b) && c']`，按 `a || (b && c)` 求值，
 * 而叶子 `(a` / `b)` 永远取不到值 → 整个条件恒假。`new-project` 的
 * `conversation_mode && frontend_involved && (user_confirmed_open_design || awesome_design_md_used)`
 * 就这么成了一个永远打不开的分支，而「条件不满足 → 跳过」看起来和正常跳过一模一样。
 */
/**
 * 字符状态机：返回字符 ch 对 (depth, quote) 的推进。
 * 单独抽出：splitTopLevel 的认知复杂度来自循环内嵌的引号/括号处理，抽走后主循环只做切分。
 */
function stepDepth(ch, depth, quote) {
  if (quote) {
    return quote === ch ? { depth, quote: '' } : { depth, quote };
  }
  if (ch === '(' || ch === ')') {
    const next = ch === '(' ? depth + 1 : Math.max(0, depth - 1);
    return { depth: next, quote };
  }
  if (ch === "'" || ch === '"') {
    return { depth, quote: ch };
  }
  return { depth, quote };
}

function splitTopLevel(expr, op) {
  const parts = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let i = 0; i < expr.length; i++) {
    const state = stepDepth(expr[i], depth, quote);
    depth = state.depth;
    quote = state.quote;
    if (depth === 0 && quote === '' && expr.startsWith(op, i)) {
      parts.push(expr.slice(start, i));
      i += op.length - 1;
      start = i + 1;
    }
  }
  parts.push(expr.slice(start));
  return parts.length ? parts : [expr];
}

/** 整体被一对括号包住：`(a)` 是，`(a) && b` 不是。 */
function isWrappedInParens(expr) {
  if (expr[0] !== '(' || expr.at(-1) !== ')') return false;
  let depth = 0;
  let quote = '';
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (quote) {
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === "'" || ch === '"') { quote = ch; continue; }
    if (ch === '(') depth++;
    else if (ch === ')' && --depth === 0) return i === expr.length - 1;
  }
  return false;
}

function evalClause(expr, ctx) {
  const trimmed = expr.trim();

  // compound: A || B（只在顶层切 —— 括号内、引号内的 || 不属于这里）
  const orParts = splitTopLevel(trimmed, '||');
  if (orParts.length > 1) {
    return orParts.some((part) => evalClause(part, ctx));
  }

  // compound: A && B
  const andParts = splitTopLevel(trimmed, '&&');
  if (andParts.length > 1) {
    return andParts.every((part) => evalClause(part, ctx));
  }

  // 括号只做分组，不进叶子：`(A)` 与 `A` 同义。
  if (isWrappedInParens(trimmed)) {
    // eslint-disable-next-line unicorn/no-useless-recursion -- 条件求值是树形递归（子表达式逐层裁剪），循环改写需重写整个求值器
    return evalClause(trimmed.slice(1, -1), ctx);
  }

  // comparison: key === value / key !== value
  const cmpResult = evalComparison(trimmed, ctx);
  if (cmpResult !== null) return cmpResult;

  // property access: key.length > N
  const lenResult = evalLength(trimmed, ctx);
  if (lenResult !== null) return lenResult;

  // membership: key.includes('value')
  const includesResult = evalIncludes(trimmed, ctx);
  if (includesResult !== null) return includesResult;

  // negation: !key / !(A && B)
  if (trimmed.startsWith('!')) {
    return !evalClause(trimmed.slice(1), ctx);
  }

  // simple truthy/falsy: key from context
  if (/^\w+$/.test(trimmed)) {
    // Check SIMPLE_CONDITIONS first — they can be called with context
    if (trimmed in SIMPLE_CONDITIONS) {
      return SIMPLE_CONDITIONS[trimmed](ctx);
    }
    return !!ctx[trimmed];
  }

  // lookup in simple conditions table
  const fn = SIMPLE_CONDITIONS[trimmed];
  return fn ? fn(ctx) : false;
}

export function evaluateCondition(condition, context) {
  if (!condition) return true;
  if (condition in SIMPLE_CONDITIONS) {
    return SIMPLE_CONDITIONS[condition](context);
  }
  return evalClause(condition, context);
}

// ── dry-run 可判定性 ──
//
// dry-run 不执行步骤，所以「条件不满足」有两个完全不同的来源：
//   a) 真的不满足（例如 MCP 没配、文件不存在、CLI 没给 --kind）→ 可以相信
//   b) 只是运行时状态还没产生（如 testPassed 要等 test 步骤跑完才有）
// 以前两者都打印「⏭ 跳过」，于是 25 个场景 dry-run 全绿掩盖了 9 个恒假条件。
// 下面两个函数把 b) 单独标出来，让试运行不再充当假绿的背书。

const CONDITION_KEYWORDS = new Set([
  'true', 'false', 'null', 'undefined', 'typeof', 'includes', 'some', 'every',
  'startsWith', 'endsWith', 'length', 'Number', 'String', 'Boolean',
  // 逻辑连接词不是 context 键，但以前会被当成「运行时状态」报出来：
  // `not b` 的输出是「未判定（运行时状态：not, b）」—— 一个名字叫 not 的键？
  'not', 'and', 'or',
]);

/**
 * 真值完全取决于「前置步骤写入的 flag」的谓词（如 testPassed / e2e_verified）。
 * 这类谓词只读 ctx，dry-run 下必然是 false（没人写 flag），因此 false 不具权威性。
 * 反向例子：`build_artifacts_exist` / `*_mcp_available` 读的是文件与配置，现场就能求值。
 *
 * 注意：ctx 里已经有这个键（哪怕是 false）时优先信 ctx —— 白名单不能压过真实值，
 * 否则 plan 7 刚写下的 attestation_enabled=false 会被烘成「未判定」。
 */
const RUNTIME_STATE_PREDICATES = new Set([
  'setupConfigured',
  'has_frontend_changes',
  'attestation_enabled',
  'awesome_design_md_used',
  'user_confirmed_open_design',
  'user_confirmed_refactor',
  'open_design_executed',
  'mobile_platform',
  'ios_platform',
  'android_platform',
  'e2e_verified',
]);

/** 条件表达式里引用到的 context 键（先抹掉字符串字面量）。 */
export function conditionIdentifiers(condition) {
  if (!condition || typeof condition !== 'string') return [];
  const stripped = condition.replace(/'[^']*'/g, "''").replace(/"[^"]*"/g, '""');
  const words = stripped.match(/[A-Za-z_]\w*/g) || [];
  const seen = new Set();
  for (const word of words) {
    if (CONDITION_KEYWORDS.has(word) || /^[A-Z]/.test(word)) continue;
    seen.add(word);
  }
  return [...seen];
}

/**
 * 条件里依赖「运行时状态」的键：既不是内置谓词（可现场求值），
 * 也没在 context 上出现过。dry-run 下这些键的真假无从得知。
 *
 * 注意：context 里已经有这个键（哪怕是 false）就是真答案，不再算未判定。
 * plan 8 的 attestation_enabled 吃过这个亏：plan 7 刚写了 false，
 * 却仍被报成「未判定」—— 明明该「跳过」，输出却说不知道。
 */
function runtimeDependentIdentifiers(condition, context) {
  const ctx = context || {};
  const stale = new Set(staleFlagDetail(ctx).map((item) => item.key));
  return conditionIdentifiers(condition).filter((id) => {
    // 值还在、但本轮没人重新测过（`--iterations N` 上一轮的遗物）—— 那不是「真答案」。
    // 以前只看「键存不存在」：第 2 轮 test 那步没跑，却拿第 1 轮的 testPassed=false
    // 当本轮结论，跳过的理由看上去很硬，实际是本轮没人测。
    if (stale.has(id)) return true;
    // ctx 里已经有这个键（哪怕是 false）就是真答案，不再算「未判定」。
    // plan 8 的 attestation_enabled 吃过这个亏：plan 7 刚写了 false，
    // 却仍被报成「未判定」—— 明明该「跳过」，输出却说不知道。
    if (ctx[id] !== undefined) return false;
    if (RUNTIME_STATE_PREDICATES.has(id)) return true;
    return !(id in SIMPLE_CONDITIONS);
  });
}

/**
 * 三态判定：满足 / 不满足 / 未判定（dry-run 缺运行时状态）。
 *
 * 关键在短路：`a && b` 里 a 已经确定 false 时，结果就是 false，与 b 无关 ——
 * 以前无条件把「表达式里存在未知键」当成未判定，于是一个必然跳过的步骤被报成
 * 「引擎不知道」（黄字 ❓），把真正的未知扇区淹掉了。
 */
export function explainCondition(condition, context) {
  if (!condition) return { met: true, unknown: [], stale: [], determinable: true };
  const ctx = context || {};
  const verdict = definiteVerdict(condition, ctx);
  if (verdict !== null) return { met: verdict, unknown: [], stale: [], determinable: true };
  const unknown = runtimeDependentIdentifiers(condition, ctx);
  // met 永远是「真跑起来会怎么做」；unknown 只用来解释「为什么这次没跑」。
  // 未判定的意义在于「跳过可能是冤枉的」，所以 met=true 时不必报未知。
  const met = evaluateCondition(condition, ctx);
  // 旧值另有账：即使 met=true（这一步照样会跑），也得让读者知道理由是上轮的。
  const stale = staleFlagDetail(ctx).filter((item) => conditionIdentifiers(condition).includes(item.key));
  if (met || unknown.length === 0) return { met, unknown: [], stale, determinable: true };
  return { met, unknown, stale: stale.filter((item) => unknown.includes(item.key)), determinable: false };
}

/**
 * 三值求值：true / false / null（取决于未知键）。
 * 只对 `||` / `&&` / `!` 做短路，叶子交给 evalClause + 未知键判断。
 */
function definiteVerdict(expr, ctx) {
  const trimmed = expr.trim();
  const orParts = splitTopLevel(trimmed, '||');
  if (orParts.length > 1) {
    const parts = orParts.map((p) => definiteVerdict(p, ctx));
    if (parts.includes(true)) return true;
    return parts.every((v) => v === false) ? false : null;
  }
  const andParts = splitTopLevel(trimmed, '&&');
  if (andParts.length > 1) {
    const parts = andParts.map((p) => definiteVerdict(p, ctx));
    if (parts.includes(false)) return false;
    return parts.every((v) => v === true) ? true : null;
  }
  if (isWrappedInParens(trimmed)) return definiteVerdict(trimmed.slice(1, -1), ctx); // eslint-disable-line unicorn/no-useless-recursion -- 同上：树形递归求值，循环改写需重写求值器
  let negated = false;
  let body = trimmed;
  while (body.startsWith('!')) {
    negated = !negated;
    body = body.slice(1).trim();
  }
  const leaf = runtimeDependentIdentifiers(body, ctx).length === 0
    ? (evalClause(body, ctx) === true)
    : null;
  if (leaf === null) return null;
  return negated ? !leaf : leaf;
}
