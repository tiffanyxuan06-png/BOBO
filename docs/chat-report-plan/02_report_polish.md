# 02 Report 打磨 (My 7-day report) 详细设计

> 基于 main `fbd1365` 的 `GET /api/report`(server/report.ts)、`public/js/report_rules.js`、`public/js/views/report.js`。
> 决定(yj 3 Dec 同意):Report **不用 AI 文字**,只用规则 + 模板。只改前端,不改 API、不改数据库。
> 来源 Skills(开发时使用):`wshobson/agents@data-storytelling`、内置 `dataviz`、`blader/humanizer`。

## 1. 现在的样子和问题

现在的顺序:本周日期 → 😊 Happier times(列表)→ 🌧️ Harder times(列表)→ 🔎 What showed up together(规律)→ 📋 Based on。

| 问题 | 依据 |
| --- | --- |
| 最有用的"规律"在最下面,要先滑过所有心情卡片 | data-storytelling:先给 "so what" |
| 一周的样子只能靠数卡片 | dataviz:一个简单的 7 天条带比文字快 |
| 部分文字略生硬("No tired, stressed, sad or angry check-ins this week.") | humanizer |

## 2. 冲突与取舍(BOBO 规则优先)

data-storytelling 建议"讲原因、给建议"。BOBO 规则:Report 只说"一起出现",**从不说原因**,不开处方,不羞辱(PRD D23、F05)。所以:
- 只借用"先说重点"和"别堆数据";
- 不写 "because / so you should / try to";
- 保留 "Things that show up together are not always the reason. You know your week best."

## 3. 改完后的页面

```
┌──────────────────────────────┐
│ 27 Nov – 3 Dec   [demo]      │  本周 (不变)
│                              │
│ ★ 本周一句话 (新)             │  headline
│   "Most of your harder       │
│    check-ins had “exam”."    │
│                              │
│ ▢▢▣▣▢▣▢  一周条带 (新)        │  7 格:每天 lighter / harder 次数
│ M T W T F S S                │  + 隐藏表格给读屏
│                              │
│ 🔎 What showed up together    │  ← 移到最上面
│ 😊 Happier times              │
│ 🌧️ Harder times               │
│ 📋 What this is based on      │  (不变)
└──────────────────────────────┘
```

### 3.1 Headline 一句话(纯规则,`headlineText(r)`)

按顺序取第一个成立的:
1. 有 tag 规律 → harder 组优先:`Most of your harder check-ins had “exam”.`(用 count/total,≥ 一半才用 "Most",否则 `“exam” came up in 2 of 5 harder check-ins.`)
2. 有睡眠规律 → `You slept about 40 min more on happier days.`
3. 有手表规律 → `Your watch's stress score was busy or high around 3 of 4 harder check-ins.`
4. 没有规律但有 check-in → `5 check-ins this week: 3 happier, 2 harder.`
5. 没有 check-in → 不显示(走现有空状态)。

全部是"一起出现"句式,无原因、无建议。

### 3.2 一周条带(dataviz)

- 形式:7 个日期格,每格显示 lighter / harder 次数(两段小条,或两个小数字),没 check-in 的日子显示空格,**不写 0**。
- 数据:直接用已有的 `r.lighter` / `r.harder` 的 `date` 字段,和 `r.start..r.end`;**不改 API**。
- 无障碍:SVG 加 `role="img"` 和 `aria-label`(如 "Week: 3 happier and 2 harder check-ins"),旁边一个视觉隐藏的 `<table>`(日期 / happier / harder)。
- 颜色:只用 tokens.css 的变量(CLAUDE.md 规则 11),身份不能只靠颜色,用图例文字 "happier / harder"。具体样式交给设计队友。
- 每格可点/悬停显示 "Tue 1 Dec: 1 happier, 1 harder"(dataviz 的 hover 层;移动端点按即可)。

### 3.3 文字润色(humanizer)

| 原文 | 新文 |
| --- | --- |
| No happy or calm check-ins this week. | No happy or calm check-ins yet this week. |
| No tired, stressed, sad or angry check-ins this week. | No harder check-ins this week. |
| Nothing stood out this week. | Nothing stood out this week. That's fine too. |
| Not enough data yet. Patterns need check-ins on 5 different days; this week has 3. | Patterns show up after check-ins on 5 different days. This week has 3 so far. |

Emoji 保留(设计队友决定)。其他文字不变。

## 4. 页面状态(全部保留)

| 状态 | 表现 |
| --- | --- |
| 加载 | "Making your report…"(`aria-busy`) |
| 空 | 现有空状态 + "How do I feel today?" 按钮;不画条带、不显示 headline |
| 少于 5 天 | headline 用第 4 条(计数句);条带照画;规律区显示新"不够数据"文字 |
| 错误 | "Couldn't make your report." + Retry(重试再调 `api.report()`) |
| demo 数据 | 现有 demo 徽章不变 |

## 5. 代码改动

| 文件 | 改动 |
| --- | --- |
| `public/js/report_rules.js` | 新 `headlineText(r)`、`weekStrip(r)`(返回 7 天 `{date, lighter, harder}`);改 `REPORT_TEXT` 4 句;`patternLines` 改"不够数据"句 |
| `public/js/views/report.js` | 新顺序:intro → headline → strip(+隐藏表格)→ together → happier → harder → based |
| `public/js/copy.js` | 如需新增 `report.headlineLabel` / `report.stripLabel` |
| `test/report_screen.test.ts`、report_rules 测试 | 更新顺序断言;新增 headline、strip 测试 |

不改:`server/report.ts`、`GET /api/report`、Life Replay、Body 页入口 `/body/report`。

## 6. 测试与验收

- `headlineText`:5 个分支各 1 个测试;禁用词测试(because / should / try / you need)。
- `weekStrip`:总是 7 天;没 check-in 的日子 `lighter: null, harder: null`(不是 0);时区边界由服务器 `date` 字段决定,前端不再算时区。
- 页面:有数据时 section 顺序正确;空状态不出 headline/条带;错误状态 Retry 可再加载成功。
- 无障碍:条带有 `aria-label`,隐藏表格 7 行;按钮/格子 ≥ 44 px。
- `test/check_hardcode.test.ts` 通过(无硬编码颜色)。
- 端到端:demo 账号打开 `/body/report` → 看到 headline + 条带;断网 → 错误 + Retry → 恢复网络后点 Retry 成功。
