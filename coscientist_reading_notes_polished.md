# Co-Scientist 阅读有感

> 一个“科学 agent”叙事的亮点、证据强度与可借鉴之处

**整理说明：**在保留原始阅读判断的基础上，补全架构、评估与三个验证案例。

## 一句话结论

这篇工作最强的地方，不是已经证明了 **AI 可以自主完成科学发现**，而是把多个真实实验结果组织进了一个非常完整的 **AI-assisted discovery** 叙事框架中。它的实验结果有价值，但系统本身的可复现性、贡献比例和相对最新强模型的优势，仍然需要更严格的验证。

---

## 1. Co-Scientist 的架构：看起来很宏大，本质是科学假设生成系统

Co-Scientist 被设计成一个可以处理开放科学问题的 multi-agent 系统。科学家用自然语言提出 research goal，系统围绕这个目标生成假设、查文献、互相辩论、排序、修改，并不断把高分假设继续推进。整体看起来很 fancy，但本质上仍然是一个大型的、工程化的 **科学假设生成与问答系统**。

| 模块 | 主要职能 | 我的理解 |
|---|---|---|
| **Supervisor agent** | 解析用户目标，把任务分配给不同 worker agents。 | 相当于总调度器，决定谁去生成、谁去审查、谁去排序。 |
| **Generation agent** | 提出初始 research hypotheses，可从不同策略切入。 | 负责“发散”，尽量产生多个可能方向。 |
| **Reflection agent** | 检查假设的新颖性、正确性和证据基础，可调用 web search。 | 像 reviewer，主要用于防止模型把已有结果说成新发现，或提出缺乏依据的假设。 |
| **Ranking agent** | 通过 scientific debate 和 pairwise comparison 给假设排序，并形成 Elo 分数。 | 负责“比优劣”，也是整套系统最核心的评价机制。 |
| **Evolution agent** | 对高分假设继续改写、补充、组合和优化。 | 不是一次生成完就结束，而是让假设持续迭代。 |
| **Proximity agent** | 判断假设之间的相似性，帮助聚类、去重和组织假设空间。 | 避免系统一直围绕同一类想法打转。 |
| **Meta-review agent** | 总结多轮 review 中反复出现的问题，给后续生成和审查提供高层反馈。 | 像一个总审稿意见汇总器。 |

**我的判断：**这个架构非常完整，但也正因为它太通用，几乎可以被包装成“解决任何科学问题的系统”。从外部读者角度看，很难完全判断每个 agent 对最终发现到底贡献了多少。

---

## 2. Benchmark 和 ablation：证明了系统在作者框架下有效，但评价体系主要是自定义的

文章做了一系列系统评估，目的是说明 multi-agent 架构不是单纯包装。它主要包括三类：内部自动评价、专家评价、以及模块消融。

### 自动评价

作者使用 **Elo tournament** 来衡量假设质量。系统生成的假设互相比较，胜出的假设获得更高 Elo 分数。然后他们在 203 个 research goals 上观察到：随着 test-time compute 增加，后期假设的 Elo 分数上升。

### 模型对比

他们用 15 个专家策划的 biomedical goals 比较 Co-Scientist、Gemini、OpenAI o1/o3-mini-high、DeepSeek-R1 和人类专家 best guess。结果显示 Co-Scientist 在作者的 Elo 体系下逐渐超过其他模型。

### 专家评价

在 11 个目标上，专家盲评不同模型的输出，打分维度包括 novelty、impact 和 preference。Co-Scientist 得分较高，但样本量较小，且评价本身仍然有主观性。

### 消融实验

作者分别考察 Generation、Reflection、Ranking、Evolution、Meta-review 和 Proximity 等模块。例如 Reflection 接入 web search 后更能识别“并不新颖”的假设；Ranking 的 debate prompt 可降低位置偏差；Evolution 可提高部分任务的结果质量。

**需要谨慎的地方：**这些评估证明了系统在作者设定的框架里是有效的，但大部分评价标准是自定义的。它并没有充分证明：这个系统一定优于更强的后续基础模型，或者一定优于一个更简单的“强模型 + 文献检索 + 专家迭代”流程。考虑到这基本是 2024–2025 年模型能力背景下的系统，后续更强模型很可能会显著缩小甚至超过它的优势。

---

## 3. 三个验证体系：证据强度并不均衡

### 3.1 Drug repurposing：AML 是唯一展开最完整的案例

药物重定位是本文最严肃、最系统展开的验证案例。整体任务是：

```text
2300 个 approved drugs × 34 个 cancer types
        ↓
Co-Scientist 生成 drug-cancer repurposing proposals
        ↓
Co-Scientist review score + DepMap score 过滤
        ↓
专家预筛 / 专家评价
        ↓
78 个 NIH Specific Aims proposals 进入专家评价
        ↓
选择 AML 方向进入更深入的 wet-lab validation
```

这里要区分两层：上游的 34 癌种大筛选主要用于证明“系统能生成看起来合理的 drug-cancer proposal”；真正做细胞实验验证的是 AML。AML 是 34 个 cancer types 中的一个。

#### AML 实验验证的两条线

**专家监督候选验证：**Co-Scientist 生成 AML hypotheses 后，将 30 个 top-ranked drug candidate hypotheses 给肿瘤专家审查；专家从中选出 5 个进入第一轮 wet-lab validation，做 AML 细胞系 dose-response / viability assay。最后并不是 5 个都有效，而是部分候选显示了抑制活性。

**新颖单药候选：**另一部分是让系统在较少外部输入的情况下提出 novel single-agent AML candidates。这里强调“更自主”，但最后进入实验的候选仍然经过 domain experts review and selection。

此外，文章还让 Co-Scientist 做了一个 **structured translational analysis**，相当于把“AI 找到候选药 + 细胞系实验有效”往临床转化问题上推进一步。它会综合患者人口学特征、ELN2022 风险分层、分子特征、preclinical activity、安全性和 PK/PD 数据，回答更临床的问题：这个药适合哪类患者？可能放在什么治疗场景？有哪些药物相互作用和转化风险？

**我的判断：**AML 案例的实验结果是本文最扎实的部分，但它也存在明显的 expert-in-the-loop 和候选预筛选过程，因此不能简单理解成“AI 完全自主发现有效药物”。更准确地说，是 **AI + 专家筛选 + 体外实验** 得到了一批有初步生物活性的候选。

---

### 3.2 肝纤维化靶点发现：Nature 主文很简略，详细验证在 Advanced Science

在 Co-Scientist 的 Nature 主文和 SI 中，肝纤维化案例只被简要提及。更完整的实验验证主要在 2025 年的 Advanced Science 论文 *AI-Assisted Drug Re-Purposing for Human Liver Fibrosis* 中展开。

```text
输入问题：肝纤维化中有哪些表观遗传改变可能驱动 myofibroblast formation？
        ↓
Co-Scientist 生成并排序候选表观遗传靶点
        ↓
专家选择 3 个 top-ranked epigenetic targets
        ↓
研究者选择靶向这些 epigenetic modifiers 的药物
        ↓
在人源肝脏类器官 + live-cell imaging 中测试抗纤维化效果和毒性
        ↓
3 个候选方向中，2 类药物显示显著抗纤维化活性且无明显细胞毒性
其中一个有效药物是 FDA 已批准癌症药 Vorinostat
```

这里比较 subtle 的地方是：Co-Scientist 主要贡献是提出 **epigenomic modifiers** 这个靶点方向，例如 HDAC、DNMT1、BRD4；具体实验药物的选择和验证主要由研究者完成。因此这不是一个 AI 从头到尾独立完成的案例，而是一个 AI 提供机制假说、研究者完成药物选择和实验验证的合作案例。

**对我们有参考价值的地方：**这个案例和表观遗传调控非常相关。它说明 AI 不一定只做 drug screening，也可以帮助提出“疾病机制层面的靶点方向”。但在写作时需要诚实地区分：AI 提出了什么，专家选择了什么，实验真正验证了什么。

---

### 3.3 AMR/cf-PICI：AI 命中了核心机制方向，但不是完整复现实验模型

第三个案例是让 Co-Scientist 解释 cf-PICIs 为什么能跨细菌物种传播。cf-PICIs 可以理解为一种“噬菌体相关的细菌染色体岛/卫星遗传元件”，可以携带毒力基因和抗生素耐药基因，在不同细菌物种之间传播。

```text
人类实验团队：
多年研究 cf-PICI 跨物种传播机制
        ↓
发现核心机制：cf-PICIs 借助 / 劫持 diverse phage tails 扩大宿主范围
        ↓
结果当时尚未完成同行评审

Co-Scientist：
只得到少量背景信息
        ↓
被问：为什么同一个 cf-PICI 能出现在不同细菌物种中？
        ↓
生成多个机制假说
        ↓
排名最高假说：cf-PICIs 与 diverse phage tails 互作以扩大宿主范围
        ↓
与人类实验研究核心发现吻合
```

这个案例在 Nature 主文和 SI 中披露很少。后来独立的 Cell 文章给了更多细节：他们声明 AI 测试时实验论文尚未公开，只给了一个极简公开背景文档；AI 生成了 5 个 ranked hypotheses，其中最高排名方向是 capsid-tail interactions。Cell 论文评价认为，这个假说确实概括了实验论文的核心结果：cf-PICI DNA 被自身 capsid 包装，但这些 capsids 没有 tail，不能独立感染新宿主；细胞裂解后，tail-less cf-PICI particles 与来自不同物种噬菌体的 tails 结合，形成有感染能力的 chimeric particles。由于宿主范围由 tail 决定，因此接上不同 tail 就能进入不同宿主。

不过，作者也承认 AI 没有提出完整模型。例如它没有完整提出有些 helper phages 只能诱导 cf-PICI 但不能提供兼容 tail、某些情况下需要两个 helper phages、以及 tail-less cf-PICI capsids 有时无需 phage induction 也能形成等细节。

**我的判断：**这个案例比 Nature 主文里看起来更有细节，但仍然不是完全可审计的完整运行记录。更准确的说法是：**AI 提中了核心机制方向，但没有完整复现实验模型**。它很有展示价值，但不能被过度解读为 AI 完成了完整机制发现。

---

## 4. 总体评价：这是一篇很会讲故事的 proof-of-concept

1. **架构完整，但评估体系主要是作者自定义。** Co-Scientist 的 multi-agent 架构很完整，但核心评估依赖 Elo tournament、LLM-as-a-judge 和小规模专家评价。它更像是一个 2024–2025 年模型能力背景下的 proof-of-concept，而不是已经建立标准优势的科学发现系统。

2. **三个验证案例证据强度不均衡。** AML 药物重定位是唯一系统展开的案例，但存在专家监督和候选预筛选。肝纤维化和 AMR 更多依赖同期或外部合作论文，Co-Scientist 的实际贡献比例相对不易界定。

3. **框架设定很宏大，但本质仍是工程化假设生成系统。** 它被包装成通用科学发现引擎，但从实际工作流看，仍然是基于已有文献、专家输入和外部工具生成 hypothesis。外部读者很难完全审计它和普通强模型对话流程之间的本质差异。

4. **实验结果是真的，系统贡献需要更严谨归因。** 这篇文章最强的地方是把多个真实实验结果放进了 AI-assisted discovery 叙事中。实验结果本身有价值，但系统是否可复现、是否有稳定命中率、是否显著优于更简单流程，还需要更严格的前瞻性验证。

---

## 对我们工作的启发

我们不一定要做一个非常 fancy 的 agent 架构。更重要的是做出一个 **可复现、可审计、可量化评估、有真实实验闭环** 的 discovery pipeline。

如果我们做类似方向，应该重点强调：清晰的问题边界、标准化候选生成流程、完整运行记录、强 baseline 对照、阴性结果报告，以及真正能验证候选价值的实验体系。

---

注：本稿基于原始阅读笔记整理，保留了较直接的个人判断，但将表达调整为更适合组会/项目讨论的版本。
