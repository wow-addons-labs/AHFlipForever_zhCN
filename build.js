// 把原版 AHFlipForever 复制到 dist/AHFlipForever，再应用本项目的补丁。
// 用法: node build.js [原版目录]
// 默认原版目录: 本工程上一级目录下的 AHFlipForever

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const projectDir = __dirname;
const patchFile = path.join(projectDir, "AHFlipForever_zhCN.patch");
const upstreamDir = path.resolve(process.argv[2] || path.join(projectDir, "..", "AHFlipForever"));
const outDir = path.join(projectDir, "dist", "AHFlipForever");
const TARGET_UPSTREAM_VERSION = "1.0.31";

function fail(message) {
    console.error("构建失败: " + message);
    process.exit(1);
}

if (!fs.existsSync(path.join(upstreamDir, "AHFlipForever.toc"))) {
    fail("找不到原版 AHFlipForever.toc: " + upstreamDir + "\n用法: node build.js [原版目录]");
}
if (!fs.existsSync(patchFile)) {
    fail("找不到补丁文件: " + patchFile);
}

const toc = fs.readFileSync(path.join(upstreamDir, "AHFlipForever.toc"), "utf8");
const versionMatch = toc.match(/^##\s*Version:\s*(.+)$/m);
const upstreamVersion = versionMatch ? versionMatch[1].trim() : "(未知)";
console.log("原版目录: " + upstreamDir);
console.log("原版版本: " + upstreamVersion + "（补丁基准: " + TARGET_UPSTREAM_VERSION + "）");
if (upstreamVersion !== TARGET_UPSTREAM_VERSION) {
    console.warn("警告: 原版版本与补丁基准不同，仍尝试应用补丁；若失败请更新补丁。");
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.dirname(outDir), { recursive: true });
fs.cpSync(upstreamDir, outDir, { recursive: true });

const apply = spawnSync("git", ["apply", "-p1", "--whitespace=nowarn", patchFile], {
    cwd: outDir,
    encoding: "utf8",
});

if (apply.error) {
    fs.rmSync(outDir, { recursive: true, force: true });
    fail("无法运行 git apply: " + apply.error.message);
}
if (apply.status !== 0) {
    fs.rmSync(outDir, { recursive: true, force: true });
    console.error(apply.stderr || apply.stdout || "");
    fail("补丁未完全应用。原版可能已更新，请对照 AHFlipForever_zhCN.patch 调整。");
}

console.log("完成: " + outDir);
console.log("把整个 dist\\AHFlipForever 文件夹复制到游戏的 AddOns 目录（覆盖原版 AHFlipForever）。");
