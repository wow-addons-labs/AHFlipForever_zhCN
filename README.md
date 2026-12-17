# AHFlipForever_zhCN — AH Flip Forever 中文汉化与增强补丁工程

在原版 **AH Flip Forever 1.0.31** 基础上叠加本项目的修改，方便原版更新后重新套用补丁。
原版目录 `..\AHFlipForever` 保持不动，本工程只保存补丁、构建脚本和构建产物。

- 上游发布页：<https://www.curseforge.com/wow/addons/ah-flip-forever>（CurseForge 项目 ID `1799117`）
- GitHub Actions `Bundle Release` 工作流会在每天定时检查 CurseForge 上游：
  发现新版本后先对比上一版与新版上游并调用
  [`ci-plugin/free-model-action`](https://github.com/ci-plugin/free-model-action)
  检查是否有破坏性更新；只有模型明确回复 `BREAKING: YES` 才终止工作流、不发布新版本。
  模型调用失败、输出格式不符或判断为 `NO` 时都继续执行 `build.js` 套用补丁并发布
  `v<版本>` Release（资产 `AHFlipForever-<版本>-zhCN.zip`）。
  也可在 Actions 页面手动触发；勾选 `force` 可在同版本下强制重新构建并覆盖已有资产（同版本重建不做 AI 检查）。
  若上游改动导致补丁无法应用，工作流会失败并停止发布，需要按下面步骤手工适配。

## 目录结构

| 路径 | 说明 |
| --- | --- |
| `AHFlipForever_zhCN.patch` | 相对原版 1.0.31 的统一补丁（11 个文件） |
| `build.js` | 构建脚本：复制原版 → 应用补丁 → 输出 `dist\AHFlipForever` |
| `scripts\make-update-prompt.js` | 生成上游版本差异的 AI 检查 prompt（供工作流使用） |
| `.github\prompts\i-have-adhd.md` | 模型输出风格技能（来自 `ayghri/i-have-adhd`，MIT），通过 `system-file` 传给模型以缩短输出 |
| `.github\workflows\bundle-release.yml` | 检查上游、AI 破坏性更新检查、构建并发布 Release |
| `dist\AHFlipForever\` | 构建产物，安装到游戏的就是这个文件夹（未纳入 git） |

## 构建 / 安装

```bash
node build.js                    # 默认读取 ..\AHFlipForever
node build.js <原版目录>         # 也可以指定其他原版目录
```

- 脚本会先清空并重建 `dist\AHFlipForever`，再把补丁应用到该目录。
- 补丁失败时脚本会删除不完整的产物并以非零状态退出，不会留下半成品。
- 安装：把整个 `dist\AHFlipForever` 文件夹复制到游戏的 `AddOns` 目录，覆盖原版 `AHFlipForever`。
  插件 SavedVariables 仍为 `AHFlipForeverDB`，与安装前一致。

## 如何跟进原版更新

1. 用新版原版插件替换 `..\AHFlipForever` 目录（或保留在多目录，用参数传给 `build.js`）。
2. 运行 `node build.js`。
3. 若补丁干净应用：直接检查版本号并安装 `dist\AHFlipForever`。
   `build.js` 会提示当前原版版本与补丁基准（1.0.31）不同。
4. 若 `git apply` 报冲突（原版改动了补丁涉及的代码或新增了本地化键）：
   - 查看失败文件，对照 `AHFlipForever_zhCN.patch` 把修改手工合入 `dist\AHFlipForever`；
   - 原版新增的界面文本需要在 `Locales.lua` 的 enUS / deDE / zhCN 三张表中补齐；
   - 修改完成后重新生成补丁：

     ```bash
     mkdir .patchtmp
     cp -r ..\AHFlipForever .patchtmp\old
     cp -r dist\AHFlipForever .patchtmp\new
     (cd .patchtmp && git diff --no-index --no-prefix -- old new > ../AHFlipForever_zhCN.patch)
     rm -rf .patchtmp
     ```

5. 确认无误后，把 `build.js` 中的 `TARGET_UPSTREAM_VERSION` 改为新的原版版本号。

## 包含的修改

- **简体中文本地化**：完整 zhCN 词条（含 1.0.31 新增的中立拍卖行、15% 手续费、自动材料刷新等词条），TOC 增加 `Title-zhCN` / `Notes-zhCN`，默认语言设为 `zhCN`；非中文客户端手动切到中文时回退使用 `Fonts\ARHei.ttf`。
- **金币单位本地化**：显示的金/银/铜单位随语言切换。
- **仅支持反作弊/版本保护提示汉化**：Guard 在 zhCN / zhTW 下输出中文提示。
- **自动确认报价选项**：新增 `autoConfirmQuote`（默认关闭），在设置中可开启；报价窗口提示同步说明。
- **购买报价窗口保护**：报价超时 4→3 秒，增加 3 秒报价有效窗口；忽略已被替换或超出窗口的旧报价，供应商单价/数量可用时校验报价上限。
- **购买与扫描节流协调**：`Buy.pending`（含等待报价）期间 `Scan:Pump` 暂停，`PumpMaterials` 延后材料批次截止时间，避免与进行中的购买抢拍卖行节流。
- **滚轮购买**：鼠标悬停在购买按钮上滚动滚轮等同点击一次，购买进行中自动忽略多余滚动。
- **自动扫描开关**：只有开启自动扫描时，打开拍卖行才会自动开始扫描；手动“开始扫描”不受影响。中立拍卖行材料过期刷新也归入该开关（保留 1.0.31 的 `autoMaterialMinutes` 行为）。
- **分解品质筛选回退**：缺少品质枚举名时用 `PoorQuality + 2..4` 筛选精良/稀有/史诗装备，减少无效浏览。
- **材料价格防扫货保护**：
  - 每个拍卖行市场按材料记录近 7 天的价格历史（每次扫描记录一个样本，采样间隔至少 1 小时）；样本达到 3 个且时间跨度至少 6 小时后，取中位数作为历史基线。实时/扫描价高于基线 30% 及以上时按基线估值，正常波动仍采用当前报价；提示框会显示“7 天基线”来源，并标记“疑似被扫货抬高”。
  - 材料扫描在浏览报价后额外读取每种材料的商品价格档位，按累计 20 个（一组）的加权价作为参考报价，不再只按单个最低挂单价估值；详情读取失败时退回最低挂单价。
  - 材料价格安全折扣 `safetyPct` 默认值改为 10%（旧存档升级时应用一次，之后仍可在设置里修改）。
- **材料页签**：新增“材料”页签展示附魔材料价格波动。每次材料扫描按拍卖行市场记录最低挂单价，以及最低价 +5% / +10% / +15% / +20% 区间内挂单的数量加权平均价（保留 7 天、每种材料最多 64 条，同一小时内重复扫描更新当前小时快照）。每种材料显示最新一次扫描的 5 项数值横向对比条；点击材料在右侧独立窗口中查看多曲线价格走势图和按时间倒序的历史表格。材料页金额以金银铜配色数字加逗号分隔显示，不再显示金银铜文字。
- **分解估值策略**：分解页顶部新增“估值策略”选项，可在保守、最低价、+5% / +10% / +15% / +20% 区间加权均价之间切换。保守沿用原有的综合价与 30% 防扫货限制；最低价和区间价直接作为分解材料估值，不再套用异常高价限制。区间挂牌数量过少导致区间价低于当前扫描价时按当前扫描价计算，缺少对应区间数据时也直接使用当前扫描价（不回退保守限制）。切换后立即重新评估当前结果；如果当前市场还没有所选区间的材料扫描数据，会自动补做一次“扫描附魔材料”。
- **README 说明**：英/德文 README 中补充自动扫描开关的前提条件。

## 注意

- 默认原版基准版本：**1.0.31**（`TARGET_UPSTREAM_VERSION`）。
- 原版更新后请勿直接覆盖游戏里的插件，应先完成上面的重新构建流程。
