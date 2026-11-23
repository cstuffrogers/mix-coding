import { isConversationMode } from './lib/platform.js';

/**
 * @typedef {object} WorkflowContext
 * @property {string} [_sceneId] - Current workflow scene ID
 * @property {string} [prompt] - User's original task description
 * @property {string[]} [completedSteps] - Steps that have finished
 * @property {string} [targetPath] - Target project path
 * @property {string} [selectedTheme] - UI theme selection
 * @property {string} [selectedOption] - User's chosen option
 * @property {string} [design_selected] - Selected design variant
 * @property {boolean} [user_confirmed_open_design] - Open Design consent
 * @property {boolean} [user_confirmed_refactor] - Refactor consent
 * @property {boolean} [user_confirmed] - General user consent
 * @property {boolean} [open_design_executed] - Open Design ran
 * @property {boolean} [lowFi_generated] - Low-fi designs generated
 * @property {boolean} [testPassed] - Verification result
 * @property {boolean} [lastStepFailed] - Previous step failed
 * @property {boolean} [gateBlocked] - Quality gate blocked
 * @property {boolean} [lintPassed] - ESLint check passed
 * @property {boolean} [typecheckPassed] - TypeScript check passed
 * @property {boolean} [analyzeCompleted] - Competitive analysis completed
 * @property {boolean} [fixApplied] - Auto-fix was applied
 * @property {boolean} [high_severity_found] - Security scan found high/critical issues
 * @property {number} [codeMetricsFindings] - Complexity violations found
 * @property {number} [antiPatternFindings] - Anti-patterns found
 * @property {string[]} [refactor_points] - Identified refactor targets
 * @property {boolean} [database_required] - Feature needs database
 * @property {boolean} [payment_required] - Feature needs payments
 * @property {boolean} [email_required] - Feature needs email
 */

// Handler imports (also re-exported for ui-polish.js and other consumers)
import { handleMemoryRecall, handleMemoryRemember, handleConsolidate, handleListMemories, handleAutoRemember, handleMemoryPrune } from './handlers/memory.js';
import { handleCodeScan, handlePerformanceProfile, handleCodeMetrics, handleDetectAntiPatterns, handleGenerateReport } from './handlers/code-metrics.js';
import { handleSecurityScan, handleGitLeaks, handleSecBugHunt, handleAnalyzeSecurityVulnerabilities, handleLogSanitization, handleCorsCheck, handleEnvVarLeak, handleSensitiveFileCheck, handleDeprecatedDeps } from './handlers/security-scanning.js';
import { handleKnipCheck, handleBuildLeakCheck, handleDeadLinkCheck, handleSecurityHeaders, handleRecheckCli, handleSkillspectorScan, handleActionlint, handleZizmor, handleJscpd, handleCrap, handleSizeLimit, handleStryker, handleSpectral, handleMarkdownlint, handlePa11yCi, handleDesignMdLint, handleDesignMdExport, handleCodeGraphImpact, handleCodeGraphTrace } from './handlers/external-tool-checks.js';
import { handleCodeGuardianOptimize } from './handlers/codeguardian.js';
import { handleSemgrepScan } from './handlers/deep-review-tools.js';
import { handlePropertyTestScout } from './handlers/logic-testing.js';
import { handleInsecureDefaults } from './handlers/security/insecure-defaults.js';
import { handleLighthouseGate } from './handlers/lighthouse.js';
import { handleOpenRedirectScan } from './handlers/open-redirect.js';
import { handleI18nAudit } from './handlers/i18n.js';
import { handleTestCoverage, handleTestUnit, handleRunSuite, handleRunAffected, handleRunCI, handleGenerateTest, handleLoadTest } from './handlers/testing.js';
import { handleFenceCapture, handleFenceVerify, handleFenceRestore } from './handlers/fence.js';
import { handleImpactReport } from './handlers/impact.js';
import { handleDetectorReport } from './handlers/detector-report.js';
import { handleEnclosureMetrics } from './handlers/enclosure-metrics.js';
import { handleCreateBranch, handleCommitPush, handleCreatePR, handleAutoUpdate, handleBumpVersion, handleCreateTag, handleDeploy, handleCreateRelease, handleListReleases, handleRollback, handleCreateIssue, handleGitDiffNameOnly, handleScopePrecheck } from './handlers/git.js';
import { handleMapRoutes, handleLoadPages, handleTestInteractions, handleVisualCheck, handleA11yScan, handleClassifyBugs, handleGenerateQAReport } from './handlers/qa.js';
import { handleGenerateDesign, handleAnalyzeConsistency, handleExportAssets, handlePersist, handleDesignInput, handleHuashuBrandProtocol, handleHuashuExpertReview, handleHuashuPrototype, handleHuashuReleaseAnimation, handleHuashuReleaseDeck, handleHuashuInfographic, handleAwmBrandList, handleAwmBrandImport, handleOdBrandList, handleOdBrandPick, handleOdBrandImport, handleOdTemplateList, handleOdTemplatePreview, handleOdSkillLoad, handleOdFrameList, handleOdFrameApply, handleOdPromptTemplateList, handleOdPromptTemplateLoad, handleOdDeckList, handleOdDeckLoad } from './handlers/design.js';
import { handleIssueQuery, handleLocate, handleAnalyzeDependencies, handleFix, handleVerifyFix, handleRegression, handleCloseTicket } from './handlers/issues.js';
import { handleBuild, handleApplyTemplate, handleImplementLogic, handleCleanup, handleAutoFix, handleGenerateRefactorPlan, handleApplyTransformations, handleAnalyzeInterface, handleDetectLanguage, handleLanguageBuild, handleLanguageTest } from './handlers/quality.js';
import { handleCheckOutdated, handleUpdateDeps, handleCheckBreakingChanges } from './handlers/deps.js';
import { handleRunReview, handleReviewFull, handleVerifyVisual, handleAiFriendlyReview, handleGenerateReviewReport } from './handlers/review.js';
import { handleApiDocs, handleChangelog, handleDevDocs } from './handlers/docs.js';
import { handleMigrationReview } from './handlers/migration.js';
import { handleSetupMonitor } from './handlers/monitor.js';
import { handleSetupCI } from './handlers/cicd.js';
import { handleSetupBackup } from './handlers/backup.js';
import { handleIncidentRunbook } from './handlers/incident.js';
import { handleSetupE2E } from './handlers/e2e.js';
import { handleSetupDocker } from './handlers/docker.js';
import { handleGenerateChangeLog } from './handlers/changelog.js';
import { handleReleaseChecks, handleMobileBumpVersion, handleMobileGenerateChangelog, handleGrayReleaseConfig, handleIosRelease, handleAndroidRelease } from './handlers/mobile-release.js';
import { handleSetupSBOM } from './handlers/sbom.js';
import { handleSetupLogging } from './handlers/logging.js';
import { handleAnalyzeUI, handleCheckConsistency, handleAddAnimations, handleVisualRegression, handleCheckAPIConsistency, handleApplyDaisyUI, handleApplyComponents, handleWebDesignVerify, handleApplyHuashuStyle, handleReconcileDesignTokens, handleImpeccableCritique, handleIconUpgrade, handleMicroInteractions } from './handlers/ui-tools.js';
import {
  handleSelect, handleConfirm, handleChoose, handleReport, handleAskUser, handleCheckGate,
  handleInstallDeps, handleDocsUpdate, handleCheckEnvFile,
  handleGenerateEnv, handleStartDevServer, handleVerify,
  handleSend, handleNotify, handleCeAction, handleAnalyze,
} from './handlers/flow-control.js';
import { handleCheckPrerequisites } from './handlers/prerequisites.js';
import { handleVerifyHandlers } from './handlers/handler-verify.js';
import { handleCheckSmoke, handleCheckGateFlags, handleSelfCheckReport } from './handlers/engine-check.js';
import { handleScanUpdates, handleDetectConflicts, handleAutoUpdateSafe, handleWriteUpdateLog, handleUpdateReport } from './handlers/update.js';

// Mobile handlers
import {
  handleDetectProject, handleCheckTools, handleMobileAutoInstall, handleBuildApp,
  handleScanSource, handleScanDependencies, handleMasvsCheck, handlePerfBaseline,
  handleStoreCompliance, handleMobileGenerateReport, handleMobileAutoFix,
  handleMeasureBaseline, handleAnalyzeBundle, handleAnalyzeAssets, handleAnalyzeNetwork,
  handleDetectMobileAntipatterns, handleGenerateOptimizePlan, handleExecuteOptimize,
  handleRemeasure, handleRunUITest, handleRunAgent, handleAggregateReport,
  handleMobsfUpload, handleMobsfScan, handleBearerScan,
} from './handlers/mobile.js';
import { handleSetupE2EConfig, handleVerifySetup, handleGenerateCIConfig } from './handlers/mobile-testing.js';
import {
  handleCheckRnDoctor, handleCheckAndroidSDK,
  handleSetupEnv, handleSetupEmulator, handleVerifyBuild,
} from './handlers/mobile-onboard.js';
import { handleAislopScan } from './handlers/aislop.js';
import { handleDepcruiseArchitecture } from './handlers/dependency-cruiser.js';
import { handleInvokeSkill } from './handlers/skill-runner.js';
import {
  handleLobsterTrapInstall, handleLobsterTrapConfig, handleHoneytoolSetup,
  handleDiffTest, handleWhitelistValidate, handleEgressBenchmark, handleLlmProxyReport,
} from './handlers/llm-proxy-audit.js';
import {
  handleSessionCatchup, handleInitPlanningFiles, handleReadSpec, handleGatherRequirements,
  handleCreatePlan, handleCreateFindings, handleCreateProgress, handleConfirmAttestation,
  handleAttestPlan, handleDisplaySummary, handleUpdatePhaseStatus, handleLogError,
  handleAppendProgress, handleCheckComplete,
} from './handlers/plan-service.js';
import { handleAnalyze10x, handleDetectScopeCreep, handleUserImpactMatrix, handleCategorize, handleGenerateCEOReport } from './handlers/ceo-review.js';
import { handleFanoutPrepare, handleFanoutCreateWorktrees, handleFanoutDispatch, handleFanoutCollectDiffs, handleFanoutBoard, handleFanoutCompare, handleFanoutMerge, handleFanoutCleanup } from './handlers/fanout.js';

// Re-export for direct consumers (ui-polish.js)
export { handleCheckConsistency, handleVisualRegression, handleCheckAPIConsistency, handleAddAnimations, handleAnalyzeUI, handleIconUpgrade, handleMicroInteractions };

// ── Action registry ──

export const ACTION_REGISTRY = {
  select: handleSelect,
  confirm: handleConfirm,
  choose: handleChoose,
  report: handleReport,
  askUser: handleAskUser,
  checkGate: handleCheckGate,
  testCoverage: handleTestCoverage,
  'test-coverage': handleTestCoverage,
  checkCoverage: handleTestCoverage,
  verify: handleVerify,
  testUnit: handleTestUnit,
  'test-unit': handleTestUnit,
  installDeps: handleInstallDeps,
  docsUpdate: handleDocsUpdate,
  'docs-update': handleDocsUpdate,
  apiDocs: handleApiDocs,
  'api-docs': handleApiDocs,
  changelog: handleChangelog,
  devDocs: handleDevDocs,
  'dev-docs': handleDevDocs,
  checkPrerequisites: handleCheckPrerequisites,
  checkEnvFile: handleCheckEnvFile,
  generateEnv: handleGenerateEnv,
  startDevServer: handleStartDevServer,
  reviewFull: handleReviewFull,
  'review-full': handleReviewFull,
  send: handleSend,
  notify: handleNotify,
  notifyComplete: handleNotify,
  'notify-complete': handleNotify,
  memoryRecall: handleMemoryRecall,
  'memory-recall': handleMemoryRecall,
  recall: handleMemoryRecall,
  memoryRemember: handleMemoryRemember,
  'memory-remember': handleMemoryRemember,
  remember: handleMemoryRemember,
  runReview: handleRunReview,
  runSuite: handleRunSuite,
  run_suite: handleRunSuite,
  fenceCapture: handleFenceCapture,
  'fence-capture': handleFenceCapture,
  fenceVerify: handleFenceVerify,
  'fence-verify': handleFenceVerify,
  fenceRestore: handleFenceRestore,
  'fence-restore': handleFenceRestore,
  impactReport: handleImpactReport,
  'impact-report': handleImpactReport,
  detectorReport: handleDetectorReport,
  'detector-report': handleDetectorReport,
  enclosureMetrics: handleEnclosureMetrics,
  'enclosure-metrics': handleEnclosureMetrics,
  runAffected: handleRunAffected,
  run_affected: handleRunAffected,
  generateDesign: handleGenerateDesign,
  analyzeConsistency: handleAnalyzeConsistency,
  persist: handlePersist,
  input: handleDesignInput,
  exportAssets: handleExportAssets,
  verifyVisual: handleVerifyVisual,
  analyze: handleAnalyze,
  consolidate: handleConsolidate,
  pruneMemories: handleMemoryPrune,
  memoryPrune: handleMemoryPrune,
  listMemories: handleListMemories,
  autoRemember: handleAutoRemember,
  analyzeUI: handleAnalyzeUI,
  checkConsistency: handleCheckConsistency,
  addAnimations: handleAddAnimations,
  iconUpgrade: handleIconUpgrade,
  microInteractions: handleMicroInteractions,
  visualRegression: handleVisualRegression,
  build: handleBuild,
  productionBuild: handleBuild,
  checkAPIConsistency: handleCheckAPIConsistency,
  'check-api-consistency': handleCheckAPIConsistency,
  createBranch: handleCreateBranch,
  autoUpdate: handleAutoUpdate,
  commitPush: handleCommitPush,
  bumpVersion: handleBumpVersion,
  createTag: handleCreateTag,
  applyTemplate: handleApplyTemplate,
  implementLogic: handleImplementLogic,
  autoFix: handleAutoFix,
  checkOutdated: handleCheckOutdated,
  mapRoutes: handleMapRoutes,
  loadPages: handleLoadPages,
  testInteractions: handleTestInteractions,
  visualCheck: handleVisualCheck,
  'a11y-scan': handleA11yScan,
  classifyBugs: handleClassifyBugs,
  generateQAReport: handleGenerateQAReport,
  updateDeps: handleUpdateDeps,
  checkBreakingChanges: handleCheckBreakingChanges,
  scanUpdates: handleScanUpdates,
  'scan-updates': handleScanUpdates,
  detectConflicts: handleDetectConflicts,
  'detect-conflicts': handleDetectConflicts,
  autoUpdateSafe: handleAutoUpdateSafe,
  'auto-update-safe': handleAutoUpdateSafe,
  writeUpdateLog: handleWriteUpdateLog,
  'write-update-log': handleWriteUpdateLog,
  updateReport: handleUpdateReport,
  'update-report': handleUpdateReport,
  runCI: handleRunCI,
  codeScan: handleCodeScan,
  securityScan: handleSecurityScan,
  performanceProfile: handlePerformanceProfile,
  codeMetrics: handleCodeMetrics,
  detectAntiPatterns: handleDetectAntiPatterns,
  generateReport: handleGenerateReport,
  knipCheck: handleKnipCheck,
  'knip-check': handleKnipCheck,
  skillspectorScan: handleSkillspectorScan,
  'skillspector-scan': handleSkillspectorScan,
  aislopScan: handleAislopScan,
  'aislop-scan': handleAislopScan,
  aislopFix: handleAislopScan,
  'aislop-fix': handleAislopScan,
  depcruiseArchitecture: handleDepcruiseArchitecture,
  'depcruise-architecture': handleDepcruiseArchitecture,
  gitLeaks: handleGitLeaks,
  'git-leaks': handleGitLeaks,
  generateChangelog: handleChangelog,
  generateTest: handleGenerateTest,
  generateRefactorPlan: handleGenerateRefactorPlan,
  analyzeInterface: handleAnalyzeInterface,
  issueQuery: handleIssueQuery,
  locate: handleLocate,
  analyzeDependencies: handleAnalyzeDependencies,
  fix: handleFix,
  verifyFix: handleVerifyFix,
  regression: handleRegression,
  closeTicket: handleCloseTicket,
  createPR: handleCreatePR,
  applyTransformations: handleApplyTransformations,
  cleanup: handleCleanup,

  loadTest: handleLoadTest,
  'load-test': handleLoadTest,
  loadtest: handleLoadTest,

  // Migration review
  migrationReview: handleMigrationReview,
  'migration-review': handleMigrationReview,
  migrate: handleMigrationReview,

  // Monitoring (Upptime)
  setupMonitor: handleSetupMonitor,
  'setup-monitor': handleSetupMonitor,
  monitoring: handleSetupMonitor,
  monitorSetup: handleSetupMonitor,

  // CI/CD (Act + Task)
  setupCI: handleSetupCI,
  'setup-ci': handleSetupCI,
  cicd: handleSetupCI,

  // Backup (Restic)
  setupBackup: handleSetupBackup,
  'setup-backup': handleSetupBackup,
  backup: handleSetupBackup,

  // Incident (Runme)
  incidentRunbook: handleIncidentRunbook,
  'incident-runbook': handleIncidentRunbook,
  incident: handleIncidentRunbook,

  // E2E (MSW + Supertest + Schemathesis)
  setupE2E: handleSetupE2E,
  'setup-e2e': handleSetupE2E,
  e2e: handleSetupE2E,

  // Docker
  setupDocker: handleSetupDocker,
  'setup-docker': handleSetupDocker,
  docker: handleSetupDocker,

  // Changelog
  genChangelog: handleGenerateChangeLog,
  'gen-changelog': handleGenerateChangeLog,
  'generate-changelog': handleGenerateChangeLog,
  'change-log': handleGenerateChangeLog,

  // SBOM
  sbom: handleSetupSBOM,
  'generate-sbom': handleSetupSBOM,
  'license-check': handleSetupSBOM,

  // Logging
  setupLogging: handleSetupLogging,
  'setup-logging': handleSetupLogging,
  log: handleSetupLogging,
  logging: handleSetupLogging,

  // Release / Rollback / Deploy
  deploy: handleDeploy,
  createRelease: handleCreateRelease,
  listReleases: handleListReleases,
  rollback: handleRollback,
  createIssue: handleCreateIssue,
  'git diff --name-only': handleGitDiffNameOnly,
  scopePrecheck: handleScopePrecheck,
  'scope-precheck': handleScopePrecheck,

  // Language detection / build / test
  detectLanguage: handleDetectLanguage,
  languageBuild: handleLanguageBuild,
  languageTest: handleLanguageTest,

  // Security deep scan
  secBugHunt: handleSecBugHunt,
  'sec-bug-hunt': handleSecBugHunt,
  analyzeSecurityVulnerabilities: handleAnalyzeSecurityVulnerabilities,
  buildLeakCheck: handleBuildLeakCheck,
  'build-leak-check': handleBuildLeakCheck,
  deadLinkCheck: handleDeadLinkCheck,
  'dead-link-check': handleDeadLinkCheck,
  lighthouseGate: handleLighthouseGate,
  'lighthouse-gate': handleLighthouseGate,
  openRedirectScan: handleOpenRedirectScan,
  'open-redirect-scan': handleOpenRedirectScan,
  i18nAudit: handleI18nAudit,
  'i18n-audit': handleI18nAudit,
  securityHeaders: handleSecurityHeaders,
  'security-headers': handleSecurityHeaders,
  recheckCli: handleRecheckCli,
  'recheck-cli': handleRecheckCli,
  logSanitization: handleLogSanitization,
  'log-sanitization': handleLogSanitization,
  corsCheck: handleCorsCheck,
  'cors-check': handleCorsCheck,
  envVarLeak: handleEnvVarLeak,
  'env-var-leak': handleEnvVarLeak,
  sensitiveFileCheck: handleSensitiveFileCheck,
  'sensitive-file-check': handleSensitiveFileCheck,
  deprecatedDeps: handleDeprecatedDeps,
  'deprecated-deps': handleDeprecatedDeps,

  // Meta verification
  verifyHandlers: handleVerifyHandlers,
  'verify-handlers': handleVerifyHandlers,

  // Engine self-check
  checkSmoke: handleCheckSmoke,
  'check-smoke': handleCheckSmoke,
  checkGateFlags: handleCheckGateFlags,
  'check-gate-flags': handleCheckGateFlags,
  selfCheckReport: handleSelfCheckReport,
  'self-check-report': handleSelfCheckReport,

	// GitHub Actions lint & security (actionlint + zizmor)
	actionlint: handleActionlint,
	'actionlint-check': handleActionlint,
	zizmor: handleZizmor,
	'zizmor-audit': handleZizmor,
	// Code duplication + bundle size
	jscpd: handleJscpd,
	'jscpd-check': handleJscpd,
	// CRAP 指数（复杂度×覆盖率）：/review 的可选步骤，咨询式，永不 fail
	crap: handleCrap,
	'crap-check': handleCrap,
	size_limit: handleSizeLimit,
	'size-limit-check': handleSizeLimit,
	// Mutation testing + API lint + Markdown lint
	stryker: handleStryker,
	'stryker-check': handleStryker,
	spectral: handleSpectral,
	'spectral-lint': handleSpectral,
	markdownlint: handleMarkdownlint,
	'markdownlint-check': handleMarkdownlint,
	'pa11y-ci': handlePa11yCi,
	pa11yCi: handlePa11yCi,
	'design-md-lint': handleDesignMdLint,
	designMdLint: handleDesignMdLint,
	'design-md-export': handleDesignMdExport,
	designMdExport: handleDesignMdExport,

	// 深层逻辑/IO 缺陷扫描（对齐 CodeQL / Semgrep / Sonar 这类工具的能力面，只接本机能离线真跑的）
	// 只保留能离线真跑的：semgrep（模式+污点规则包）。CodeQL 需要 ~1GB bundle 且私有仓库
// 要 GitHub Advanced Security 许可，本机网络到不了 GitHub，留着就是永久 noop。
	// SonarQube / open-code-review / ai-codereviewer 需要自建服务器、无本地 CLI 或仅 Action 形态，
	// 留在工作流里只会产生永久 noop，接入方式改由 review-checklist skill 记录。
	semgrep: handleSemgrepScan,
	'semgrep-scan': handleSemgrepScan,

	// 逻辑错检测（运行时）：属性测试 / 变异测试。静态分析抓不到这类缺陷。
	propertyTestScout: handlePropertyTestScout,
	'property-test-scout': handlePropertyTestScout,

	// 不安全默认值的确定性候选扫描：规则集读 vendored 的 insecure-defaults 技能，
	// 只产出候选（种子命中 ≠ 漏洞），证伪由 4.64 的 invokeSkill 接力。
	insecureDefaultsScan: handleInsecureDefaults,
	'insecure-defaults-scan': handleInsecureDefaults,

  aiFriendlyReview: handleAiFriendlyReview,
  'ai-friendly-review': handleAiFriendlyReview,
  generateReviewReport: handleGenerateReviewReport,
  'generate-review-report': handleGenerateReviewReport,
  applyDaisyUI: handleApplyDaisyUI,
  applyComponents: handleApplyComponents,
  webDesignVerify: handleWebDesignVerify,
  reconcileDesignTokens: handleReconcileDesignTokens,
  'impeccable-critique': handleImpeccableCritique,
  // Huashu integrations
  huashuBrandProtocol: handleHuashuBrandProtocol,
  'huashu-brand-protocol': handleHuashuBrandProtocol,
  huashuExpertReview: handleHuashuExpertReview,
  'huashu-expert-review': handleHuashuExpertReview,
  applyHuashuStyle: handleApplyHuashuStyle,
  'apply-huashu-style': handleApplyHuashuStyle,
  huashuPrototype: handleHuashuPrototype,
  'huashu-prototype': handleHuashuPrototype,
  huashuReleaseAnimation: handleHuashuReleaseAnimation,
  'huashu-release-animation': handleHuashuReleaseAnimation,
  huashuReleaseDeck: handleHuashuReleaseDeck,
  'huashu-release-deck': handleHuashuReleaseDeck,
  huashuInfographic: handleHuashuInfographic,
  'huashu-infographic': handleHuashuInfographic,
  'web-design-verify': handleWebDesignVerify,

  // Awesome Design MD
  awmBrandList: handleAwmBrandList,
  'awm-brand-list': handleAwmBrandList,
  awmBrandImport: handleAwmBrandImport,
  'awm-brand-import': handleAwmBrandImport,

  // Open Design brand
  odBrandList: handleOdBrandList,
  'od-brand-list': handleOdBrandList,
  odBrandPick: handleOdBrandPick,
  'od-brand-pick': handleOdBrandPick,
  odBrandImport: handleOdBrandImport,
  'od-brand-import': handleOdBrandImport,

  // Open Design templates
  odTemplateList: handleOdTemplateList,
  'od-template-list': handleOdTemplateList,
  odTemplatePreview: handleOdTemplatePreview,
  'od-template-preview': handleOdTemplatePreview,

  // Open Design skill loader
  odSkillLoad: handleOdSkillLoad,
  'od-skill-load': handleOdSkillLoad,

  // Open Design device frames
  odFrameList: handleOdFrameList,
  'od-frame-list': handleOdFrameList,
  odFrameApply: handleOdFrameApply,
  'od-frame-apply': handleOdFrameApply,

  // Open Design prompt templates
  odPromptTemplateList: handleOdPromptTemplateList,
  'od-prompt-list': handleOdPromptTemplateList,
  odPromptTemplateLoad: handleOdPromptTemplateLoad,
  'od-prompt-load': handleOdPromptTemplateLoad,

  // Open Design deck templates
  odDeckList: handleOdDeckList,
  'od-deck-list': handleOdDeckList,
  odDeckLoad: handleOdDeckLoad,
  'od-deck-load': handleOdDeckLoad,

  // MCP actions — available in conversation mode (CLAUDECODE=1), skipped in CLI mode
  listIssues: (_a, _p) => isConversationMode()
    ? 'GitHub MCP: Issues 查询就绪（对话模式 MCP 工具执行）'
    : 'GitHub MCP: Issues 查询已跳过（需对话模式 + GitHub MCP）',
  listPullRequests: (_a, _p) => isConversationMode()
    ? 'GitHub MCP: Pull Requests 查询就绪（对话模式 MCP 工具执行）'
    : 'GitHub MCP: Pull Requests 查询已跳过（需对话模式 + GitHub MCP）',
  search: (_a, _p) => isConversationMode()
    ? 'Tavily MCP: 在线搜索就绪（对话模式 MCP 工具执行）'
    : 'Tavily MCP: 在线搜索已跳过（需对话模式 + Tavily MCP）',
  getDocumentation: (_a, _p) => isConversationMode()
    ? 'Context7 MCP: 文档获取就绪（对话模式 MCP 工具执行）'
    : 'Context7 MCP: 文档获取已跳过（需对话模式 + Context7 MCP）',
  getSchema: (_a, _p) => isConversationMode()
    ? 'Supabase MCP: Schema 获取就绪（对话模式 MCP 工具执行）'
    : 'Supabase MCP: Schema 获取已跳过（需对话模式 + Supabase MCP）',
  getPaymentFlow: (_a, _p) => isConversationMode()
    ? 'Stripe MCP: 支付流程获取就绪（对话模式 MCP 工具执行）'
    : 'Stripe MCP: 支付流程获取已跳过（需对话模式 + Stripe MCP）',
  getEmailTemplate: (_a, _p) => isConversationMode()
    ? 'Resend MCP: 邮件模板获取就绪（对话模式 MCP 工具执行）'
    : 'Resend MCP: 邮件模板获取已跳过（需对话模式 + Resend MCP）',
  searchRepositories: (_a, _p) => isConversationMode()
    ? 'GitHub MCP: 仓库搜索就绪（对话模式 MCP 工具执行）'
    : 'GitHub MCP: 仓库搜索已跳过（需对话模式 + GitHub MCP）',

  // Matt Pocock skills — available in conversation mode (CLAUDECODE=1), skipped in CLI mode
  mpTriage: (_a, _p) => isConversationMode()
    ? 'mp-triage: TypeScript 问题分诊就绪（对话模式 Skill 调用）'
    : 'mp-triage: TypeScript 问题分诊已跳过（需对话模式 + Matt Pocock skill）',
  'mp-triage': (_a, _p) => isConversationMode()
    ? 'mp-triage: TypeScript 问题分诊就绪（对话模式 Skill 调用）'
    : 'mp-triage: TypeScript 问题分诊已跳过（需对话模式 + Matt Pocock skill）',
  mpDiagnose: (_a, _p) => isConversationMode()
    ? 'mp-diagnose: TypeScript 诊断就绪（对话模式 Skill 调用）'
    : 'mp-diagnose: TypeScript 诊断已跳过（需对话模式 + Matt Pocock skill）',
  'mp-diagnose': (_a, _p) => isConversationMode()
    ? 'mp-diagnose: TypeScript 诊断就绪（对话模式 Skill 调用）'
    : 'mp-diagnose: TypeScript 诊断已跳过（需对话模式 + Matt Pocock skill）',
  mpGrillMe: (_a, _p) => isConversationMode()
    ? 'mp-grill-me: 代码审查就绪（对话模式 Skill 调用）'
    : 'mp-grill-me: 代码审查已跳过（需对话模式 + Matt Pocock skill）',
  'mp-grill-me': (_a, _p) => isConversationMode()
    ? 'mp-grill-me: 代码审查就绪（对话模式 Skill 调用）'
    : 'mp-grill-me: 代码审查已跳过（需对话模式 + Matt Pocock skill）',
  mpTdd: (_a, _p) => isConversationMode()
    ? 'mp-tdd: TDD 工作流就绪（对话模式 Skill 调用）'
    : 'mp-tdd: TDD 工作流已跳过（需对话模式 + Matt Pocock skill）',
  'mp-tdd': (_a, _p) => isConversationMode()
    ? 'mp-tdd: TDD 工作流就绪（对话模式 Skill 调用）'
    : 'mp-tdd: TDD 工作流已跳过（需对话模式 + Matt Pocock skill）',
  mpHandoff: (_a, _p) => isConversationMode()
    ? 'mp-handoff: 交接就绪（对话模式 Skill 调用）'
    : 'mp-handoff: 交接已跳过（需对话模式 + Matt Pocock skill）',
  'mp-handoff': (_a, _p) => isConversationMode()
    ? 'mp-handoff: 交接就绪（对话模式 Skill 调用）'
    : 'mp-handoff: 交接已跳过（需对话模式 + Matt Pocock skill）',
  mpToPrd: (_a, _p) => isConversationMode()
    ? 'mp-to-prd: PRD 生成就绪（对话模式 Skill 调用）'
    : 'mp-to-prd: PRD 生成已跳过（需对话模式 + Matt Pocock skill）',
  'mp-to-prd': (_a, _p) => isConversationMode()
    ? 'mp-to-prd: PRD 生成就绪（对话模式 Skill 调用）'
    : 'mp-to-prd: PRD 生成已跳过（需对话模式 + Matt Pocock skill）',
  mpToIssues: (_a, _p) => isConversationMode()
    ? 'mp-to-issues: Issues 生成就绪（对话模式 Skill 调用）'
    : 'mp-to-issues: Issues 生成已跳过（需对话模式 + Matt Pocock skill）',
  'mp-to-issues': (_a, _p) => isConversationMode()
    ? 'mp-to-issues: Issues 生成就绪（对话模式 Skill 调用）'
    : 'mp-to-issues: Issues 生成已跳过（需对话模式 + Matt Pocock skill）',
  mpGitGuardrails: (_a, _p) => isConversationMode()
    ? 'mp-git-guardrails: Git 规范检查就绪（对话模式 Skill 调用）'
    : 'mp-git-guardrails: Git 规范检查已跳过（需对话模式 + Matt Pocock skill）',
  'mp-git-guardrails': (_a, _p) => isConversationMode()
    ? 'mp-git-guardrails: Git 规范检查就绪（对话模式 Skill 调用）'
    : 'mp-git-guardrails: Git 规范检查已跳过（需对话模式 + Matt Pocock skill）',
  mpPrototype: (_a, _p) => isConversationMode()
    ? 'mp-prototype: 原型生成就绪（对话模式 Skill 调用）'
    : 'mp-prototype: 原型生成已跳过（需对话模式 + Matt Pocock skill）',
  'mp-prototype': (_a, _p) => isConversationMode()
    ? 'mp-prototype: 原型生成就绪（对话模式 Skill 调用）'
    : 'mp-prototype: 原型生成已跳过（需对话模式 + Matt Pocock skill）',
  mpImproveCodebaseArchitecture: (_a, _p) => isConversationMode()
    ? 'mp-improve-codebase-architecture: 架构改进就绪（对话模式 Skill 调用）'
    : 'mp-improve-codebase-architecture: 架构改进已跳过（需对话模式 + Matt Pocock skill）',
  'mp-improve-codebase-architecture': (_a, _p) => isConversationMode()
    ? 'mp-improve-codebase-architecture: 架构改进就绪（对话模式 Skill 调用）'
    : 'mp-improve-codebase-architecture: 架构改进已跳过（需对话模式 + Matt Pocock skill）',

  // ── Matt Pocock skills — 新增（grill-with-docs / zoom-out / review / setup-pre-commit） ──
  mpGrillWithDocs: (_a, _p) => isConversationMode()
    ? 'mp-grill-with-docs: 需求收集 + ADR/CONTEXT.md 同步就绪（对话模式 Skill 调用）'
    : 'mp-grill-with-docs: 已跳过（需对话模式 + Matt Pocock skill）',
  'mp-grill-with-docs': (_a, _p) => isConversationMode()
    ? 'mp-grill-with-docs: 需求收集 + ADR/CONTEXT.md 同步就绪（对话模式 Skill 调用）'
    : 'mp-grill-with-docs: 已跳过（需对话模式 + Matt Pocock skill）',
  mpZoomOut: (_a, _p) => isConversationMode()
    ? 'mp-zoom-out: 高层架构视角就绪（对话模式 Skill 调用）'
    : 'mp-zoom-out: 已跳过（需对话模式 + Matt Pocock skill）',
  'mp-zoom-out': (_a, _p) => isConversationMode()
    ? 'mp-zoom-out: 高层架构视角就绪（对话模式 Skill 调用）'
    : 'mp-zoom-out: 已跳过（需对话模式 + Matt Pocock skill）',
  mpReview: (_a, _p) => isConversationMode()
    ? 'mp-review: Standards + Spec 双轴审查就绪（对话模式 Skill 调用）'
    : 'mp-review: 已跳过（需对话模式 + Matt Pocock skill）',
  'mp-review': (_a, _p) => isConversationMode()
    ? 'mp-review: Standards + Spec 双轴审查就绪（对话模式 Skill 调用）'
    : 'mp-review: 已跳过（需对话模式 + Matt Pocock skill）',
  mpSetupPreCommit: (_a, _p) => isConversationMode()
    ? 'mp-setup-pre-commit: Husky pre-commit 配置就绪（对话模式 Skill 调用）'
    : 'mp-setup-pre-commit: 已跳过（需对话模式 + Matt Pocock skill）',
  'mp-setup-pre-commit': (_a, _p) => isConversationMode()
    ? 'mp-setup-pre-commit: Husky pre-commit 配置就绪（对话模式 Skill 调用）'
    : 'mp-setup-pre-commit: 已跳过（需对话模式 + Matt Pocock skill）',

  // ── Mobile: Core (MobileService) ──
  detectProject: handleDetectProject,
  checkTools: handleCheckTools,
  autoInstall: handleMobileAutoInstall,
  buildApp: handleBuildApp,
  scanSource: handleScanSource,
  scanDependencies: handleScanDependencies,
  masvsCheck: handleMasvsCheck,
  perfBaseline: handlePerfBaseline,
  storeCompliance: handleStoreCompliance,
  mobileGenerateReport: handleMobileGenerateReport,
  mobileAutoFix: handleMobileAutoFix,
  measureBaseline: handleMeasureBaseline,
  analyzeBundle: handleAnalyzeBundle,
  analyzeAssets: handleAnalyzeAssets,
  analyzeNetwork: handleAnalyzeNetwork,
  detectMobileAntipatterns: handleDetectMobileAntipatterns,
  generateOptimizePlan: handleGenerateOptimizePlan,
  executeOptimize: handleExecuteOptimize,
  remeasure: handleRemeasure,
  runUITest: handleRunUITest,
  aggregateReport: handleAggregateReport,

  // ── Mobile: Agent Runner ──
  runAgent: handleRunAgent,

  // ── Mobile: Release ──
  releaseChecks: handleReleaseChecks,
  mobileBumpVersion: handleMobileBumpVersion,
  mobileGenerateChangelog: handleMobileGenerateChangelog,
  grayReleaseConfig: handleGrayReleaseConfig,
  iosRelease: handleIosRelease,
  androidRelease: handleAndroidRelease,

  // ── Mobile: Testing (E2E) ──
  setupE2EConfig: handleSetupE2EConfig,
  verifySetup: handleVerifySetup,
  generateCIConfig: handleGenerateCIConfig,

  // ── Mobile: Onboard ──
  checkRnDoctor: handleCheckRnDoctor,
  checkAndroidSDK: handleCheckAndroidSDK,
  setupEnv: handleSetupEnv,
  setupEmulator: handleSetupEmulator,
  verifyBuild: handleVerifyBuild,

  // ── Mobile: MCP placeholders ──
  upload: handleMobsfUpload,
  mobsfUpload: handleMobsfUpload,
  scan: handleMobsfScan,
  mobsfScan: handleMobsfScan,
  bearerScan: handleBearerScan,

  // ── CE Plugin ──
  'ce-compound': handleCeAction,
  'ce-plan': handleCeAction,
  'ce-review': handleCeAction,
  'ce-debug': handleCeAction,
  'ce-brainstorm': handleCeAction,
  'ce-work': handleCeAction,
  // CodeGraph / CodeGuardian MCP
  codegraph_impact: handleCodeGraphImpact,
  codegraph_trace: handleCodeGraphTrace,
  codeguardian_optimize: handleCodeGuardianOptimize,


  // ── Skill ──
  invokeSkill: handleInvokeSkill,

  // ── LLM Proxy Audit ──
  lobsterTrapInstall: handleLobsterTrapInstall,
  'lobster-trap-install': handleLobsterTrapInstall,
  lobsterTrapConfig: handleLobsterTrapConfig,
  'lobster-trap-config': handleLobsterTrapConfig,
  honeytoolSetup: handleHoneytoolSetup,
  'honeytool-setup': handleHoneytoolSetup,
  diffTest: handleDiffTest,
  'diff-test': handleDiffTest,
  whitelistValidate: handleWhitelistValidate,
  'whitelist-validate': handleWhitelistValidate,
  egressBenchmark: handleEgressBenchmark,
  'egress-benchmark': handleEgressBenchmark,
  llmProxyReport: handleLlmProxyReport,
  'llm-proxy-report': handleLlmProxyReport,

  // ── PlanService (planning-with-files integration) ──
  sessionCatchup: handleSessionCatchup,
  'session-catchup': handleSessionCatchup,
  initPlanningFiles: handleInitPlanningFiles,
  'init-planning-files': handleInitPlanningFiles,
  readSpec: handleReadSpec,
  'read-spec': handleReadSpec,
  gatherRequirements: handleGatherRequirements,
  'gather-requirements': handleGatherRequirements,
  createPlan: handleCreatePlan,
  'create-plan': handleCreatePlan,
  createFindings: handleCreateFindings,
  'create-findings': handleCreateFindings,
  createProgress: handleCreateProgress,
  'create-progress': handleCreateProgress,
  confirmAttestation: handleConfirmAttestation,
  'confirm-attestation': handleConfirmAttestation,
  attestPlan: handleAttestPlan,
  'attest-plan': handleAttestPlan,
  displaySummary: handleDisplaySummary,
  'display-summary': handleDisplaySummary,
  updatePhaseStatus: handleUpdatePhaseStatus,
  'update-phase-status': handleUpdatePhaseStatus,
  logError: handleLogError,
  'log-error': handleLogError,
  appendProgress: handleAppendProgress,
  'append-progress': handleAppendProgress,
  checkComplete: handleCheckComplete,
  analyze10x: handleAnalyze10x,
  detectScopeCreep: handleDetectScopeCreep,
  userImpactMatrix: handleUserImpactMatrix,
  categorize: handleCategorize,
  generateCEOReport: handleGenerateCEOReport,
  'check-complete': handleCheckComplete,
  // ── /fanout：worktree-per-agent 并行编排（参考 orca 模型） ──
  fanoutPrepare: handleFanoutPrepare,
  fanoutCreateWorktrees: handleFanoutCreateWorktrees,
  fanoutDispatch: handleFanoutDispatch,
  fanoutCollectDiffs: handleFanoutCollectDiffs,
  fanoutBoard: handleFanoutBoard,
  fanoutCompare: handleFanoutCompare,
  fanoutMerge: handleFanoutMerge,
  fanoutCleanup: handleFanoutCleanup,
};

// ── Dispatch ──

/**
 * 场景 step 的 action 到底有没有落点？试运行和巡检都靠它，
 * 别只靠「跑一遍看看有没有报错」—— 没有处理器的步颩看起来什么都没发生。
 */
export function hasActionHandler(action) {
  return typeof ACTION_REGISTRY[action] === 'function';
}

export async function executeAction(sceneId, action, params, context, targetPath) {
  try {
    if (action.startsWith('ce-')) {
      return handleCeAction(action, params, targetPath, context);
    }

    const handler = ACTION_REGISTRY[action];
    if (handler) {
      const result = handler(action, params, targetPath, context);
      return result instanceof Promise ? await result : result;
    }

    // 未知动作以前静默返回「执行完成」—— 场景里 action 名写错也报 ✓ pass。
    // 第十七轮把它从 warn 改成 skip：warn 的合同是「真的跑了、但有发现」，
    // 而这里根本没有处理器 —— 一步没跑却报 warn，验收门禁（PASSING_RE 含 warn）
    // 就会把写错的 `verifyy` 当成「验证已跑过」，实测 exit 0（假绿）。
    // 没执行 = skip，而且 skip 也要出声：控制台、日志、返回值三处说同一件事。
    console.warn(`\n⚠️ 未知动作 "${action}"（ACTION_REGISTRY 里没有处理器）—— 这一步什么都没做`);
    // 兜底文案不再用 data/action-messages.js 里那一句「XXX 执行完成」：
    // 那张表唯一的读者就是这个分支 —— 一句「完成」永远只在最不该相信它的时候
    // 被引用（处理器根本没有）。文案也不是实现证据：四个扫描器曾把「表里有条
    // 文案」当成「这个 action 存在」的免死金牌。现在只说实话：不认识、没执行。
    return { status: 'skip', message: `未找到动作 "${action}" 的处理器（这一步没有执行，不是通过）` };
  } catch (error) {
    if (context) context.lastStepFailed = true;
    console.error(`\n⚠️ 执行 ${action} 时出错: ${error.message}`);
    // 以前这里返回裸字符串「动作 X 执行完成（部分操作可能失败）」：
    // console.error 不是状态，只有 context.lastStepFailed 在撑；而 context 可能
    // 不存在（executeAction 的第 4 个参数可省），那时一个抛异常的动作会被记成
    // ✓ pass —— 抛错反而比正常返回更好看的经典假绿。
    return { status: 'fail', message: `动作 ${action} 执行失败：${String(error.message).split('\n')[0].slice(0, 120)}` };
  }
}
