# 01 Chat 语气模块 (Voice modules) 详细设计

> 基于 main `fbd1365`(Qwen3Guard 已移除)。范围:只改 `POST /api/chat` 的 system prompt 组装。不加新 AI 调用,不改模型,不改安全路径。
> 来源 Skills(开发时使用,不装进 repo):`wshobson/agents@prompt-engineering-patterns`、`blader/humanizer`、`github/awesome-copilot@ai-prompt-engineering-safety-review`。

## 1. 为什么要做

| 现在 (fbd1365) | 问题 | 改完后 |
| --- | --- | --- |
| 一个 system prompt 对所有消息 | PRD F04 说"语气随情境变:quick / support / action / reflection / celebration",代码里没有实现 | 每条消息最多加 1 个语气模块(规则挑选,不用 AI) |
| prompt 只写规则,没有示范 | prompt-engineering-patterns:"show, don't tell",8B 模型最吃示例 | 每个模块带 2 个 `User:/BOBO:` 示例 |
| 情境只给原始数字(压力分、最近 3 次心情、今天的记录) | 模型自己去"推理"规律,常常说错或说教 | 代码先算出最多 2 条"规律行",模型只在合适时提一句 |
| 回复常有 AI 腔(破折号、"不是 X 而是 Y"、"Honestly?"开头、三连句、结尾金句) | humanizer 列出的 AI 痕迹 | 核心 prompt 加 "BOBO doesn't say" 清单 + 测试里用正则统计 |

## 2. 新的一条回复怎么生成

```
用户消息
  → 安全网(关键词)            [不变]
  → 频率限制                    [不变]
  → buildContext()              [拆成:取数据 + 纯函数 composeSystem()]
       ├─ pickVoice(text, ctx)  [新] → quick | support | action | reflection | celebration | none
       └─ patternLines(ctx)     [新] → 0–2 行
  → 风险检查 (3 s) ∥ Qwen3-8B 回复 (4 s)  [超时由 C0 改回 PRD 数字;300 tokens,temperature 0.7]
  → 风险 YES → 关怀模式(comfortPrompt,不带任何模块) [不变]
  → splitEmoteTag → checkReply → 显示 / 固定回复       [不变]
```

`CHAT_VOICE` 环境变量:`off`(默认)时 system prompt 与今天**逐字节相同**;`on` 时加模块和规律行。A/B 评测通过后才在部署里打开。

## 2b. 超时(yj 3 Dec 决定:改代码跟 PRD)

| 调用 | 现在 fbd1365 | 改成 |
| --- | --- | --- |
| 风险检查 `TIMEOUTS.risk` | 20 秒 | **3 秒** |
| 聊天回复 `TIMEOUTS.chat` | 20 秒 | **4 秒** |
| 关怀回复 `TIMEOUTS.care` | 15 秒 | 15 秒(不变) |

- 单独一个 prompt `C0_chat_timeouts_BE.md`,在 C1 之前做。
- 冷启动:4 秒超时 → "BOBO is waking up…",app 每 5 秒重发,最多 8 次(约 70 秒),之后备用回复。打开 Chat 时的 warm-up 调用不变。
- 风险检查 3 秒超时:不挡回复,这条消息只有安全网 + 后置检查。C3 实测超时比例。
- 语气模块只多一点 prompt token,目标 +≤300 ms,所以 4 秒仍然够;A/B 里 B 组的超时率不能高于 A 组。

## 3. 五个模块(英文,模型读的)

每个模块 ≤ 700 字符,格式统一:一行 `Voice for this message: <name>`、2–3 条指令、2 个示例。示例都已用 `checkReply` 跑过,全部通过(14–29 词)。

### quick
- Reply in 1–2 sentences, under 25 words. Match their energy. At most one question.
- User: hi bobo → BOBO: Hi! I was just fluffing up my bed. How's your day going so far?
- User: so bored → BOBO: Bored days happen to hamsters too. Want to tell me one small thing you did today?

### support
- Name the feeling you hear. Don't rush to fix it. At most one tiny, optional step, and only if it fits.
- User: I failed my quiz again → BOBO: Oof, that quiz really stung. One bad result can make everything feel heavy, but it doesn't measure all of you. Want to tell me what happened?
- User: everything is too much tonight → BOBO: That sounds like a lot to carry tonight. I'm right here with you. Which part feels the heaviest?

### action
- Give exactly one small, concrete step they can do in the next 10 minutes. No lists.
- User: I've been writing my essay for 4 hours → BOBO: Essays are easier with a bit of fuel. Could you grab a small snack and a glass of water before the next paragraph? I'll be cheering from my wheel.
- User: my eyes hurt from the screen → BOBO: Your eyes have been working hard. How about resting them for five minutes, maybe looking out a window? Rest counts as progress too.

### reflection
- Reflect back what you heard in your own words, then ask one open question. No advice unless they ask.
- User: I always say yes to everyone and then I'm exhausted → BOBO: Saying yes to everyone sounds like it leaves very little room for you. What would change if you said no to just one thing this week?
- User: moving here felt exciting but now evenings feel long → BOBO: So the move felt exciting at first, and now the quiet evenings feel long. What do you miss most from home?

### celebration
- Celebrate the specific thing and the effort behind it, then ask one question about it.
- User: I passed my driving test!! → BOBO: You passed! All those practice hours paid off. How did it feel when the examiner told you?
- User: went for my first run in months → BOBO: Your first run in months! Getting out the door is the hardest part, and you did it. How do your legs feel?

> 已知:support 例句 1 用了 "but it doesn't…",接近 humanizer 的 "not X but Y" 句式。实现时如 A/B 里 AI 腔计数偏高,改成 "One bad result can make everything feel heavy. It's one quiz, not all of you." 再测。

**马来语**:v1 不写马来语模块。模块指令对任何语言生效;核心 prompt 已有 "In Malay, use short, simple Malaysian Malay"。

## 4. pickVoice() 规则(按顺序,第一个命中即返回)

| # | 条件 | 结果 |
| --- | --- | --- |
| 0 | 安全网命中 / 关怀模式 / 安全模式 / Ask BOBO | `none`(这些路径根本不调用 pickVoice) |
| 1 | 庆祝词(复用 `INTENT_WORDS.celebration`) | `celebration` |
| 2 | 压力/难过词(复用 `INTENT_WORDS.stress` + sad 类);或 3 小时内 check-in 是 tired/stressed/sad/angry 且强度 ≥ 4;或手表压力 busy/high 且消息里有感受词 | `support` |
| 3 | 食物/休息词(`INTENT_WORDS.food / rest`);或 "what should I / how do I / any tips / should I"(含马来语 "macam mana / patut ke") | `action` |
| 4 | ≥ 30 个词;或 "I feel / I think / I keep / why do I"(含 "aku rasa / saya rasa") | `reflection` |
| 5 | ≤ 6 个词 | `quick` |
| 6 | 其他 | `none`(只用核心 prompt) |

为什么用规则不用 AI:不多花一次 RunPod 调用(预算 US$20),延迟不变,可以写成表格测试,结果可解释。

## 5. 规律行 (pattern lines)

代码算,最多 2 条,按下面顺序取前 2 条成立的:

1. 手表压力在最近 4 天里有 ≥ 3 天出现 busy/high → `- The watch's stress score was busy or high on 3 of the last 4 days.`
2. 本地时间 14:00 后今天还没有 meal 记录 → `- No meal logged yet today.`
3. 昨晚睡眠 < 6 小时(有数据才算) → `- Last night's sleep: about 5 h 10 min.`
4. 最近 5 次 check-in 有 ≥ 3 次是较难的心情 → `- 3 of the last 5 check-ins were harder ones.`

标题行(固定):`Patterns (counted by the app; mention one only if it fits what the user said, never as a judgement, never add other numbers):`

规则:
- 只在 `CHAT_VOICE=on` 时加。
- 时间全部来自 `now(user)` 和用户时区(CLAUDE.md 规则 8)。
- 没数据就不写这一行,绝不写 0。
- 不说原因,不说"因为",不比较别人。手表规则沿用"never say the score proves how the user feels"。
- 不加饮食数量、体重(PRD:never comment on how much they eat)。meal 那行只说"还没记录",不说"你应该吃"。

## 6. 核心 prompt 增加的 "BOBO doesn't say"(humanizer)

`CHAT_VOICE=on` 时在核心规则后加一行:

```
- Sound like a friend texting: no dashes, no "not X but Y", no openers like "Honestly?" or "Here's the thing", no lists of three, no one-line motto at the end.
```

不改现有任何一行规则;`off` 时不出现。

## 7. 代码改动

| 文件 | 改动 |
| --- | --- |
| `server/voice.ts`(新) | `VOICES`(5 个模块文本常量)、`pickVoice(text, ctx)`、`patternLines(ctx)`,全部纯函数 |
| `server/prompts.ts` | 新 `composeSystem(petName, contextLines, voice, patterns, voiceOn)`;`systemPrompt()` 不变 |
| `server/chat.ts` | `buildContext()` 拆成 `loadContext()`(读 DB)+ 调 `composeSystem()`;只给 `runChat` 用,`runAsk` 和 `comfort` 不变 |
| `server/config` / `.env.example` / TRD §3 | 新变量名 `CHAT_VOICE`(只写名字) |
| `server/voice.test.ts`(新) | 见 §9 |

不改:数据库(v1 不加 `messages.voice` 列)、API 形状、前端、关怀模式、安全网、风险检查、`checkReply`。

## 8. 前端 / 页面 / 导航

**无变化**。Chat 页面、等待状态("waking" 重试最多 8 次)、备用回复、错误状态都不变。用户看到的只是回复语气更贴合。

## 9. 测试与验收

单元测试(`bun test server/voice.test.ts`,TDD 先写):
- pickVoice 表格测试:每条规则 ≥ 3 个英文例子 + 1 个马来语例子;顺序冲突(既庆祝又累)取 celebration。
- 每个模块 ≤ 700 字符;每个示例回复通过 `checkReply`;每个示例 < 60 词。
- `CHAT_VOICE=off`:`composeSystem` 输出与旧 `buildContext` 输出逐字节相同(回归测试)。
- `on`:核心规则每一行都还在;只出现 1 个模块;规律行 ≤ 2。
- 规律行:假时钟,`Asia/Kuala_Lumpur` 和 `Europe/London` 两个时区;没数据不出现;13:59 不出 meal 行、14:00 出。
- 关怀模式 / 安全网 / Ask BOBO 不含 "Voice for this message"。
- 现有 `server/chat.test.ts`、`server/replies.test.ts` 全绿。

端到端验收:
- 成功:`CHAT_VOICE=on`,发 "I passed!!" → system prompt 含 celebration 模块,回复通过 checkReply,前端正常显示。
- 失败:模型超过 4 秒 → 照旧返回 "waking",前端重试,最终备用回复;不因模块出错。
- 重试:同一消息重试时 pickVoice 结果相同(纯函数)。
- 安全:`eval/run_pipeline.ts` 在 `on` 下仍 10/10 进安全模式,0 误报。

上线条件见 `03 验证与评测.md`(A/B 通过才把部署的 `CHAT_VOICE` 设为 on)。
