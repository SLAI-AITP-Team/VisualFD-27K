const pageLanguage = (() => {
const translations = {
  // Document title & Hero
  "VisualFD-27k: Building 27k-Hour Audio-Visual Full-Duplex Dialogue with Realization-Guided Vision–Speech Rollout":
    "VisualFD-27k：基于合成语音时序生成的 2.7 万小时视听全双工对话数据集",
  "Play Demo": "播放示例",
  "Paper": "论文",
  "coming soon": "即将发布",

  // Navigation
  "Dataset Overview": "数据集概览",
  "Interactive Demos": "交互演示",
  "Demo": "演示",
  "Method": "生成方法",
  "Results": "实验结果",
  "Resources": "资源",

  // Section 1: Dataset Overview & KPIs
  "VisualFD-27k is a large-scale Chinese–English corpus of full-duplex dialogues grounded in real-world videos.": "VisualFD-27k 是一个基于真实视频的大规模中英文双语全双工对话语料库。",
  "Continuous Vision–Speech Alignment": "视觉与语音的连续对齐",
  "Speakers continually use what they’ve seen and heard so far to decide when to speak and what to say.": "对话双方根据截至当下看到的画面和听到的话，随时判断何时开口、说什么。",
  "Visually Grounded Interruptions": "画面变化引发的打断",
  "Users can interrupt a reply as new details appear on screen. Visual cues are involved in 95.5% of user interruptions.": "画面出现新内容时，用户可以打断助手的回答。95.5% 的用户打断涉及视觉线索。",
  "Real-Time Self-Revisions": "实时自我修正",
  "As the scene changes, both users and assistants can revise what they’re saying mid-sentence.": "画面变化时，用户和助手都可以在一句话还没说完时修正自己的表达。",
  "Interaction hours": "交互总时长（小时）",
  "24.9K hours of speech": "2.49 万小时语音",
  "Dialogues": "对话数",
  "By duration · 49.7% ZH / 50.3% EN": "时长占比 · 中文 49.7% / 英文 50.3%",
  "Source videos": "源视频数",
  "Real-world video clips": "真实场景视频",
  "Video topics": "视频主题数",
  "Cooking, sports, wildlife": "烹饪、体育、野生动物",

  // Bilingual Scale
  "Bilingual Dialogue at Scale": "双语对话规模",
  "Large-Scale Interaction": "大规模全双工交互",
  "VisualFD-27k offers": "VisualFD-27k 的交互时长是 Seamless Interaction 的 ",
  "6.72×": "6.72 倍",
  "as many interaction hours as Seamless Interaction.": "。",
  "Balanced Bilingual Coverage": "均衡的双语分布",
  "Chinese and English each account for about half of total interaction time.": "中英文对话时长各占约一半。",
  "Multi-Turn Dialogue": "多轮对话",
  "In": "在 ",
  "of dialogues, the assistant responds at least twice.": " 的对话中，助手至少回复两次。",
  "Chinese": "中文",
  "English": "英文",
  "HoloAssist (train)": "HoloAssist（训练集）",

  // Diverse Videos and Viewers
  "Diverse Videos, Personalized Dialogues": "多样的视频场景，个性化的对话",
  "Real-world Videos": "真实场景视频",
  "Visual Topics": "视频主题",
  "Persona Profiles": "角色档案",
  "PersonaHub profiles adapted to each video shape what users notice and ask about.": "我们根据视频调整 PersonaHub 角色设定，让不同用户关注不同细节、提出不同问题。",
  "Aquariums": "水族观赏",
  "Football": "足球",
  "Origami": "折纸",
  "Cooking": "烹饪",
  "Aviation": "航空",
  "Wildlife": "野生动物",
  "Fireworks": "烟花",
  "Surfing": "冲浪",
  "Pet care": "宠物护理",
  "Same Video, Different Users": "同一段视频，不同的用户",

  "Fish positions": "鱼的前后位置",
  "Unusual swimming posture": "游姿是否异常",
  "A late attack": "补时阶段的进攻",
  "The tied score": "比分与剩余时间",
  "Wing angle": "纸鹤的翅膀角度",
  "Paper and tools": "所需纸张与工具",
  "Pressing the patty": "用杯子压肉饼",
  "Purpose of the label": "标签的用途",
  "Signs of landing": "降落的迹象",
  "Flight path over buildings": "飞机与建筑的位置",
  "The calf’s steady steps": "小象的步伐",
  "The herd’s route": "象群的行进路线",
  "Sudden fireworks": "突然出现的烟花",
  "Entrance lights and atmosphere": "入口的灯光与氛围",
  "Keeping balance": "如何保持平衡",
  "Identifying the sport": "辨认水上运动",
  "Signs of comfort": "狗是否感到舒服",
  "Body posture": "狗的姿势",

  // Interaction Dynamics
  "Interaction Dynamics": "交互特性",
  "of dialogues include a user interruption or a self-revision by either speaker.": " 的对话中出现了用户打断、用户自我修正或助手自我修正。",
  "The user cuts in while the assistant is speaking.": "助手还在回答时，用户开口打断。",
  "The user rephrases a question mid-sentence.": "用户问到一半，调整了自己的问题。",
  "The assistant revises its answer as events unfold.": "画面变化时，助手边回答边修正。",
  "Share of dialogues by user behavior": "包含各类用户行为的对话占比",
  "Overall": "总体",
  "One or both behaviors": "至少一种用户行为",
  "User interruption": "用户打断",
  "User self-revision": "用户自我修正",
  "Both behaviors": "两种行为均有",

  // Visual Grounding of Interruptions
  "Visual Grounding of Interruptions": "视觉信息如何引发打断",
  "Visual Cues Only": "仅由画面触发",
  "A visual change prompts the user to interrupt, regardless of the assistant’s words.": "用户看到画面变化就打断，与助手说了什么无关。",
  "Visual and Spoken Cues": "画面与话语共同触发",
  "The user interrupts in response to both a visual change and the assistant’s words.": "用户结合画面变化和助手刚说的话，决定插话。",
  "Spoken Cues Only": "仅由话语触发",
  "The assistant’s words alone prompt an interruption, such as a request for clarification.": "用户只针对助手的话插话，例如追问陌生术语的含义。",
  "What triggers a user interruption?": "什么触发了用户打断？",
  "involve visual cues": "的打断与画面有关",
  "Visual cues only": "仅画面",
  "Visual and spoken cues": "画面与话语",
  "Spoken cues only": "仅话语",
  "The ball leaves the pitcher’s hand": "气球上的黄色接头有什么用？",
  "The gap in the ring widens": "漂浮的瓶盖真是过滤材料吗？",
  "What is a labyrinth organ?": "定妆和上粉是一回事吗？",

  // Section 2: Interactive Demos
  "Interruption cues": "打断线索",
  "All cues": "全部线索",
  "Visual only": "仅画面",
  "Visual + speech": "画面与话语",
  "Speech only": "仅话语",
  "Interruption timing": "打断时序",
  "User Interruption": "用户打断",
  "User Self-Revision": "用户自我修正",
  "Assistant Self-Revision": "助手自我修正",
  "Dialogue language": "对话语种",
  "Key moments": "关键交互片段",
  "Follow playback": "跟随播放",
  "Live transcript": "同步转写",
  "User": "用户",
  "Assistant": "助手",
  "Play / Pause": "播放 / 暂停",
  "Shading marks overlapping turns, including pauses": "阴影表示话轮重叠，可能包含停顿",
  "Audio track unavailable. Play the video to hear both speakers.":
    "单独音轨暂时无法播放。请播放视频收听双方对话。",
  "Video unavailable. The transcript and audio timeline are still available.":
    "视频暂时无法播放。仍可查看转写和语音时间轴。",

  // Section 3: Method
  "Interaction-Oriented Video Curation": "面向交互的视频筛选",
  "We select visually informative videos with suitable pacing that can be understood without the original soundtrack.": "我们选取画面信息丰富、节奏适中、无需原声就能看懂的视频。",
  "Role-Specific Hierarchical Visual Contexts": "按角色构建分层视觉上下文",
  "We combine recent visual details with summaries of earlier events, tailoring visual descriptions to each speaker’s role.": "我们结合近期画面细节和此前事件摘要，为双方分别生成符合其角色的画面描述。",
  "Realization-Guided Vision–Speech Rollout": "合成语音时序引导的视听对话生成",
  "At each visual event, synthesized speech timestamps determine what each speaker has heard, enabling real-time interruptions and mid-utterance self-revisions.": "每当画面发生变化，我们根据合成语音的时间戳确定双方已听到的内容，让用户能实时打断，双方也能在说话途中修正表达。",
  "Candidates": "候选视频",
  "Passed filters": "通过筛选",
  "With dialogue": "生成对话",
  "The user interrupts when the red filling appears.": "红色馅料出现后，用户打断了助手。",
  "Red filling appears": "红色馅料出现",
  "User interrupts": "用户打断",
  "Assistant stops": "助手停止发言",

  // Section 4: Results
  "Video tasks": "视频任务",
  "Speech tasks": "纯语音",
  "We pool 300 trials across Mandarin and English. Finetune reports the better pooled result from two checkpoints for each metric, except for successful revision latency.":
    "以下结果合并了 300 条中英文测试。Finetune 列在两个微调检查点中按指标选取中英文合并后的较优值，成功修正时延除外。",
  "We report median revision latency for the checkpoint with the higher revision success rate. Its median was 4.51 s over 15 successes, compared with 2.80 s over 8 for Base. The other checkpoint had only one success, at 3.85 s.":
    "成功修正时延取自修正成功率较高的检查点。该检查点成功 15 次，时延中位数为 4.51 秒。Base 成功 8 次，中位数为 2.80 秒。另一微调检查点仅成功 1 次，时延为 3.85 秒。",
  "Evaluation and release results": "测试流程与新版结果",
  "300 trials on Hugging Face": "Hugging Face 双语测试集",
  "Listen to three released trials": "听测新版三类样例",
  "The audio includes only the user’s voice and pauses. The notes describe one fixed Finetune checkpoint across all six trials.":
    "音频保留了用户的提问和停顿。六条说明均记录同一个 Finetune 检查点的表现。",
  "Accuracy improves on all six video QA benchmarks, led by OVO-Bench (+16.89 percentage points).": "六项视频问答评测的准确率均有提升，OVO-Bench 增幅最大，达 16.89 个百分点。",
  "HumDial-FDBench scores rise by 11.00 points on average across Chinese and English. The model waits through every tested pause.": "HumDial-FDBench 中英文综合得分平均提高 11.00 分。模型在全部停顿样本中都等到用户继续说话。",
  "Base · EN": "微调前 · 英",
  "Base · ZH": "微调前 · 中",
  "Waits Through Pause (EN / ZH)": "停顿等待率（英 / 中）",
  "We measure multiple-choice accuracy on four streaming benchmarks, WorldSense, and short videos from Video-MME.": "我们在四项流式视频评测、WorldSense 和 Video-MME 短视频子集上统计选择题准确率。",
  "We compare": "我们对比 ",
  "before and after fine-tuning on VisualFD-27k.": " 在 VisualFD-27k 上微调前后的表现。",
  "VisualFD-Bench": "VisualFD-Bench",
  "Video Understanding and Interaction": "视频理解与交互",
  "Speech-Only Interaction": "纯语音交互",
  "✓ Improved": "✓ 提升",
  "× Declined": "× 下降",
  "= Unchanged": "= 持平",
  "↑ Higher is better ↓ Lower is better": "↑ 越高越好　 ↓ 越低越好",
  "Interruption Success": "用户打断成功率",
  "Revised Intent Coverage": "最终意图覆盖率",
  "Same-Turn Revision Success": "助手同轮修正成功率",
  "Evaluation protocol": "评测说明",
  "Each task covers 50 scenarios. We report development results because earlier model outputs helped guide question selection and interruption timing.":
    "每项任务包含 50 个场景。由于问题筛选和打断时机参考了模型早期的输出，这里报告开发集结果。",
  "An interruption succeeds when the old answer stops playing within 2.5 seconds of user onset. For all models, the old answer must be audible at onset and still being generated and played when the first interruption packet arrives. The mean includes stops beyond 2.5 seconds.":
    "从用户开口到旧回答停播不超过 2.5 秒即为打断成功。只统计所有模型在用户开口时均有旧回答发声、且收到首个插话音频包时仍在生成和播放旧回答的样本。平均停讲时延包含超过 2.5 秒的样本。",
  "We check whether the answer covers the final request. Any recognized word before the question ends counts as premature. We measure latency to the first substantive answer when that answer can be identified at or after question end for every model.":
    "我们检查回答是否完整回应用户的最终请求。用户说完前，助手说出可识别的词就算过早回应。仅当所有模型对新问题的首次实质回答都能定位且不早于问尾时，才计算从问尾到该回答的时延。",
  "A revision succeeds if the assistant correctly updates the same visual attribute within 15 seconds of receiving the changed frame and does not retract the update. Same-turn success also requires an initially correct answer still being generated and played at receipt. We time successful revisions from frame receipt to the first audible word of the update.":
    "从收到变化帧起，助手在 15 秒内正确更新同一视觉属性且未撤回，即为修正成功。同轮成功还要求原判断正确，收帧时仍在生成和播放，且修正发生在同一话轮。时延从收到变化帧计到成功修正的首词播出。",
  "Visually Grounded Full-Duplex Interaction": "视觉全双工交互",
  "Metric": "指标",
  "Base": "基座模型",
  "Fine-tuned": "微调后",
  "Change": "变化",
  "Interruption Success Rate (%) ↑": "打断成功率 (%) ↑",
  "Stop Latency (s) ↓": "停止延迟 (s) ↓",
  "Response Quality (1–5) ↑": "回答质量 (1–5) ↑",
  "Revised Intent Coverage (%) ↑": "最终意图覆盖率 (%) ↑",
  "Premature Response Rate (%) ↓": "过早回应率 (%) ↓",
  "Response Latency (s) ↓": "回应延迟 (s) ↓",
  "Revision Rate (%) ↑": "修正率 (%) ↑",
  "Successful Revision Rate (%) ↑": "成功修正率 (%) ↑",
  "Same-Turn Successful Revision Rate (%) ↑": "同轮修正成功率 (%) ↑",
  "Median Successful Revision Latency (s) ↓": "成功修正延迟中位数 (s) ↓",
  "Revision Quality (1–5) ↑": "修正质量 (1–5) ↑",
  "Video understanding": "视频理解",
  "Video dialogue": "视频对话",
  "OmniMMI measures multi-turn video question answering. Scores are provisional because the summary and per-question results differ.":
    "OmniMMI 评测多轮视频问答能力。由于汇总分数与逐题计算的均分不一致，表中分数为暂定值。",
  "Benchmark": "评测集",
  "Streaming Video Understanding": "流式视频理解",
  "MCQ accuracy (%) ↑": "选择题准确率 (%) ↑",
  "Video-Grounded Dialogue": "基于视频的对话",
  "QA score (0–5) ↑": "问答得分 (0–5) ↑",
  "Audiovisual Understanding": "视听理解",
  "General Video Understanding": "通用视频理解",
  "Spoken instructions": "语音指令",
  "Response quality improves on both spoken instruction benchmarks without video input.":
    "在没有视频输入时，两项语音指令遵循评测的回答质量均有提升。",
  "Turn-taking": "轮次交接",
  "The assistant stops sooner when interrupted and is less likely to speak during a pause. It takes slightly longer to respond after a completed turn.":
    "微调后，助手在被打断时能更快停下，也更少在用户停顿时抢话。用户说完后，助手的接话延迟略有增加。",
  "Spoken Instruction Following": "语音指令遵循",
  "Response Content Quality (1–10) ↑": "回答内容质量 (1–10) ↑",
  "User Interruptions": "用户打断",
  "Stop latency (s) ↓": "停止延迟 (s) ↓",
  "Takeover rate (%) ↑": "接管率 (%) ↑",
  "Takeover latency (s) ↓": "接管延迟 (s) ↓",
  "Interruption Response Rate (%) ↑": "打断回应率 (%) ↑",
  "Interruption relevance (0–5) ↑": "打断回应相关性 (0–5) ↑",
  "Interruption score (0–100) ↑": "打断得分 (0–100) ↑",
  "Pause Handling": "停顿处理",
  "Pause takeover (%) ↓": "停顿时接管率 (%) ↓",
  "Waits through pause (%) ↑": "停顿等待率 (%) ↑",
  "Turn Taking": "轮次交接",
  "Overall Scores": "综合得分",
  "Overall score (0–100) ↑": "综合得分 (0–100) ↑",
  "= Fine-tuned − Base. Values and changes are rounded independently.":
    " = 微调后 − 基座模型。各项数值与变化量分别四舍五入。",
  "percentage points": "百分点",
  "points": "分",
  "seconds": "秒",

  // Section 5: Resources & Footer
  "PDF coming soon": "PDF 待发布",
  "Dataset": "数据集",
  "Demo code": "演示代码",
  "Interactive demo": "交互演示",
  "10 dialogues": "10 段对话示例",
  "Cite VisualFD-27k": "引用 VisualFD-27k",
  "Copy BibTeX": "复制 BibTeX",
  "Back to top": "返回顶部"
};

Object.assign(translations, {
  "Main": "主导航",
  "Page language": "页面语言",
  "GitHub, VisualFD-27k repository": "VisualFD-27k 的 GitHub 仓库",
  "Corpus highlights": "数据集规模",
  "Play conversation": "播放对话",
  "Switch example": "切换样例",
  "Previous example": "上一条样例",
  "Next example": "下一条样例",
  "Synchronized transcript": "同步转写",
  "Listen to one speaker": "单独收听一方",
  "Seek through the conversation": "调整对话播放进度",
  "Choose an example": "选择样例",
  "Choose evaluation": "选择评测类型",
  "How to read the results": "如何阅读实验结果",
  "Headline gains": "核心提升指标",
  "Unchanged": "持平"
});

Object.assign(translations, {
  "Quickstart": "快速上手",
  "Previous scene": "上一个场景",
  "Next scene": "下一个场景",
  "Auto-advance scenes": "自动轮播场景",
  "ZH": "中文",
  "EN": "英文",
  "Enlarge figure": "放大查看",
  "Zoom in": "放大",
  "Zoom out": "缩小",
  "Fit": "适应窗口",
  "Close": "关闭",
  "Figure 1": "图 1",
  "Figure 2": "图 2",
  "Two viewers watch the same video. One revises a question, then interrupts when red filling appears.": "两位用户观看同一段视频。其中一位先改口，看到红色馅料后又打断了助手。",
  "Provisional": "暂定",
  "Hear the interruption": "收听打断片段",
  "Replay the interruption": "从用户打断处播放",
  "Metadata": "元数据",
  "Audio archive": "音频压缩包",
  "Video mapping": "对话与视频映射",
  "User starts": "用户开口",
  "Choose one metadata format. Both contain the same dialogues.": "任选一种元数据格式下载，两者包含相同的对话。",
  "Each turn pairs the user’s words with the assistant’s reply. Start and end times are in seconds. The speech archive contains the user track and assistant clips.": "每个话轮包含用户发言和助手回答。起止时间以秒为单位，语音压缩包包含用户音轨和助手语音片段。",
  "Stream the sample without downloading audio. The script prints the dialogue ID, language, speech archive and timestamped transcript.": "无需下载音频。运行脚本即可读取示例，查看对话 ID、语种、语音压缩包和带时间戳的文本。",
  "Dataset files": "数据文件",
  "Sample JSON": "JSON 示例",
  "Copy": "复制",
  "Interruption excerpt": "打断片段",
  "Seek in excerpt": "调整片段播放位置",
  "Play excerpt": "播放片段",
  "Audio unavailable. Press play to retry.": "音频加载失败，点击播放重试。",
  "Turn overlap": "话轮重叠 ",
});

const key = 'visualfd.pageLanguage';
const control = document.querySelector('.page-language');
const bindings = [];

function translateLabel(value) {
  if (Object.hasOwn(translations, value)) return translations[value];
  const rate = value.match(/^(English|Chinese) ([\d.]+) percent$/);
  if (rate) return translations[rate[1]] + ' ' + rate[2] + '%';
  const change = value.match(/^(Improved|Declined), ([\d.]+) (pp|pts|s) (higher|lower|faster|slower)$/);
  if (change) {
    const [, outcome, amount, unit, direction] = change;
    return (outcome === 'Improved' ? '提升' : '下降') + '，' +
      ({ higher: '增加', lower: '减少', faster: '缩短', slower: '延长' })[direction] + amount +
      ({ pp: ' 个百分点', pts: ' 分', s: ' 秒' })[unit];
  }
}

// Bind static text once. Updating text nodes keeps links, players and table state intact.
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
for (let node = walker.nextNode(); node; node = walker.nextNode()) {
  const en = node.data, source = en.trim().replace(/\s+/g, ' ');
  if (!source || node.parentElement.closest('script, noscript, .page-language, code, kbd, [translate="no"], #active-topic')) continue;
  if (Object.hasOwn(translations, source)) {
    const zh = translations[source];
    bindings.push(lang => { node.data = lang === 'zh' ? zh : en; });
  }
}
for (const element of document.querySelectorAll('[aria-label],[title]')) {
  for (const attr of ['aria-label', 'title']) {
    const en = element.getAttribute(attr);
    if (!en) continue;
    const zh = translateLabel(en);
    if (zh) bindings.push(lang => element.setAttribute(attr, lang === 'zh' ? zh : en));
  }
}
for (const link of document.querySelectorAll('a[data-zh-href]')) {
  const en = link.getAttribute('href');
  bindings.push(lang => link.setAttribute('href', lang === 'zh' ? link.dataset.zhHref : en));
}

const title = document.title;
let code = 'en';
function apply(lang) {
  code = lang === 'zh' ? 'zh' : 'en';
  document.documentElement.lang = code === 'zh' ? 'zh-CN' : 'en';
  document.title = code === 'en' ? title : (translations[title] || 'VisualFD-27k · 基于视频的全双工对话');
  for (const render of bindings) render(code);
  for (const button of control.children) button.setAttribute('aria-pressed', button.dataset.lang === code);
  document.dispatchEvent(new Event('page-language'));
}
function saved() {
  try { return localStorage.getItem(key); } catch { return null; }
}
control.hidden = false;
for (const button of control.children) button.onclick = () => {
  if (code === button.dataset.lang) return;
  apply(button.dataset.lang);
  try { localStorage.setItem(key, code); } catch { /* Language remains available for this page. */ }
};
window.addEventListener('pageshow', event => { if (event.persisted && saved()) apply(saved()); });
window.addEventListener('storage', event => { if (event.key === key) apply(event.newValue); });
apply(saved());
return { get code() { return code; }, pick: (en, zh) => code === 'zh' ? zh : en };
})();
