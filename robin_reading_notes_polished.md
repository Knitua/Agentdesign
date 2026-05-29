# Robin 阅读有感

## 一句话判断

Robin 给我的整体观感是：**架构没有 Co-Scientist 那么 fancy，但工作流更清楚，实验结果也更扎实**。它更像是一个串联式、lab-in-the-loop 的 discovery pipeline，而不是一个特别复杂的“万能科学家 agent”。

这个工作真正有参考意义的地方，不是它把 agent 设计得多复杂，而是它把 **文献综述 -> 候选生成 -> 湿实验验证 -> 数据分析 -> 下一轮假设更新** 串成了一个闭环。系统并不炫技，但确实把一个具体疾病问题往前推进了。

---

## 1. Robin 的整体架构

相比 Co-Scientist，Robin 的架构简单很多。它不是一个有复杂 persistent memory、tournament evolution 和多 agent 自我辩论的开放系统，而更像一个固定顺序的工作流。

### 1.1 Fig. 1a：Robin 是 lab-in-the-loop discovery system

Fig. 1a 左边蓝色部分是 **Hypothesis Generation**，也就是提出治疗假设、选择实验模型、生成候选药物。

右边红色部分是 **Experimental Analysis**，也就是实验做完后，Robin 分析原始实验数据，再把结论反馈回假设生成模块。

中间的 **Laboratory Experiments** 是人类实验环节。Robin 不是自己做实验，而是提出实验策略和候选药物，人类实验员执行实验，然后把实验数据交回 Robin。

所以 Robin 不是单轮问答系统，而是一个 **lab-in-the-loop discovery system**：

```text
疾病问题
  ↓
AI 生成机制假设和实验策略
  ↓
人类做湿实验
  ↓
AI 分析实验数据
  ↓
基于结果生成下一轮候选
```

这个闭环是 Robin 最值得借鉴的地方。

### 1.2 Fig. 1b：串联式 pipeline，而不是复杂开放 agent

Fig. 1b 进一步展开了 Robin 的具体流程。它主要分成两大块。

**第一块是 Hypothesis Generation。**

Robin 先不是直接找药，而是先问：这个疾病应该用什么体外模型来测试药效？在 dry AMD 这个任务里，它先让 Crow 做文献综述，提出多个疾病机制和可测试 assay，最后选择了 **增强 RPE phagocytosis** 作为治疗策略，也就是测试药物能否增强视网膜色素上皮细胞的吞噬功能。

在 assay 选定之后，Robin 才开始找候选药物。它围绕 RPE phagocytosis 和 dry AMD 治疗背景做文献综合，提出 30 个候选药物，再让 Falcon 对每个候选做深度评估。

**第二块是 Experimental Analysis。**

实验完成后，研究者上传原始或半处理数据，例如 flow cytometry 的 `.FCS` 文件，或者 RNA-seq gene counts。Robin 再调用 Finch 去做数据分析。

Finch 不是简单套固定模板，而是在 Jupyter notebook 里写分析代码、运行代码、出图、做统计，并生成可解释的分析总结。论文里还让 Finch 跑多个独立分析轨迹，最后做 meta-analysis 得到 consensus conclusion。

这部分非常有参考意义。它和我们做单细胞分析 agent / DFT agent 的思路很像，本质上是一个中等 harness 程度的数据分析层：LLM 不是只回答问题，而是能调用代码环境完成分析。

不过我也觉得，自己搭建 harness 分析模块不一定一定强于 Codex 这类成熟代码 agent。现在 Codex 已经支持脚本化 API 调用，可以作为一个封装完善、功能很强的代码智能体模块直接集成使用。当然，实际用的时候还需要考虑 token 成本和长流程稳定性。

### 1.3 Fig. 1c：三个核心 agent 的分工

Robin 的 agent 分工其实很清楚：

| Agent | 作用 | 我的理解 |
|---|---|---|
| Crow | 简短文献综述 agent | 快速查文献，帮助 Robin 找疾病机制、实验策略和候选方向 |
| Falcon | 深度文献综述 agent | 对每个候选药物做更完整评估，包括机制依据、适用理由和潜在限制 |
| Finch | 数据分析 agent | 分析 flow cytometry 和 RNA-seq 等实验数据，写代码、跑 notebook、做统计和图 |

可以把 Robin 的整体流程理解成：

```text
疾病名：dry AMD
  ↓
Crow：综述文献，找疾病机制和 assay
  ↓
Robin：选择 assay，例如 RPE phagocytosis
  ↓
Crow + Robin：围绕 assay 生成候选药物
  ↓
Falcon：逐个深度评估候选药
  ↓
LLM judge + 人类科学家：选择进入实验的药物
  ↓
实验室做实验
  ↓
Finch：分析 flow cytometry / RNA-seq 数据
  ↓
Robin：提炼实验洞察
  ↓
带着实验结果进入第二轮候选生成
```

这里 Generation 部分更考验 prompt engineering 和文献检索质量；Analysis 部分更考验工具编排、代码执行和结果一致性。

---

## 2. Robin 的实验故事

Robin 选择的体系是 **dry age-related macular degeneration，干性年龄相关性黄斑变性，dry AMD**。

这个疾病本身有明确的临床需求，也有可以快速测试的体外 assay，因此很适合做 AI-assisted drug discovery 的 proof-of-concept。

### 2.1 先选 assay，而不是直接找药

我觉得这点很重要。Robin 不是一上来就问“dry AMD 用什么药”，而是先问：**dry AMD 的哪个机制可以被体外实验快速验证？**

它先综述 151 篇论文，提出 10 个相关疾病机制和实验策略。最后系统选择了 **增强 RPE phagocytosis** 作为治疗方向。

这个选择很合理，因为 RPE 细胞吞噬 photoreceptor outer segments 是视网膜稳态的重要过程，而 RPE phagocytosis 功能下降和 AMD 有关联。这样问题就从一个很大的疾病治疗问题，变成了一个可以实验检测的功能 assay：

```text
dry AMD 治疗问题
  ↓
RPE phagocytosis 下降可能参与疾病
  ↓
测试药物是否能增强 RPE 吞噬能力
```

这一步其实很关键。很多 AI discovery 工作容易停留在“提出很大的疾病假说”，但 Robin 先把问题落到了一个可实验验证的 assay 上。

### 2.2 第一轮候选：找到 ROCK inhibitor 方向

Assay 选好之后，Robin 又综述了大约 400 篇关于 RPE phagocytosis 和 dry AMD 治疗景观的文献，生成 30 个候选药物。

之后 Falcon 对每个候选药做详细报告，LLM judge 进行排序，人类科学家从中选择药物做实验。

第一轮实验测试了 5 个候选：

- Exendin-4
- Fingolimod
- MFGE8
- Y-27632
- AICAR + TUDCA 组合

其中 **MFGE8** 是已知可以增强 RPE phagocytosis 的正对照。实验结果里，**Y-27632** 这个 ROCK inhibitor 显示出增强 RPE phagocytosis 的效果。

这个结果不是完全凭空发现，因为 ROCK inhibition 增强 RPE phagocytosis 在已有文献里有依据；但 Robin 的价值在于，它把这个方向从大量文献中组织出来，并放进了一个可执行的实验闭环中。

### 2.3 Robin 进一步建议 RNA-seq，并提出 ABCA1 线索

第一轮实验后，Robin 没有停在“Y-27632 有效”这个结论，而是建议做 RNA-seq，看看 ROCK inhibition 对 RPE 细胞的转录影响。

Finch 分析 RNA-seq 后发现，Y-27632 处理会显著上调 **ABCA1**。ABCA1 是一个脂质外排泵，与 RPE 功能和 AMD 相关。这个结果提供了一个新的机制线索：ROCK inhibitor 可能不仅通过细胞骨架调节吞噬过程，也可能影响脂质代谢和细胞清除功能。

我觉得这部分是 Robin 文章里比较漂亮的地方：它不是只做候选筛选，而是通过后续数据分析，把一个实验 hit 延伸成了新的机制假设。

### 2.4 第二轮候选：Ripasudil 和 KL001

基于第一轮结果，Robin 又进行了第二轮候选生成。研究者测试了 10 个药物，Finch 继续分析实验数据。

这一次比较重要的结果是：

- **Ripasudil**：一个已经在日本用于青光眼的 ROCK inhibitor，增强 RPE phagocytosis 的效果优于 Y-27632。
- **KL001**：一个 circadian clock modulator，也在 primary human RPE-SC 中显示出增强 phagocytosis 的效果。

Ripasudil 的意义更偏 drug repurposing，因为它已经是眼科临床使用药物，安全性和转化基础更好。KL001 则更像一个新的机制方向，因为它把 circadian regulation 和 RPE phagocytosis 联系起来。

后面他们还在 primary human RPE-SC 中用更接近生理的 photoreceptor outer segment substrate 做验证，Ripasudil 和 Y-27632 仍然是 hit，KL001 也出现效果。这让实验故事比单纯 ARPE-19 细胞筛选更扎实。

---

## 3. Validation of the Robin architecture

这部分是 Robin 相比很多 AI discovery 工作做得比较好的地方。它没有只说“我这个架构有效”，而是专门做了一些架构消融和对照。

### 3.1 Crow / Falcon 消融：证明文献 agent 不是摆设

他们把 Crow 和 Falcon 替换成普通的 o4-mini 调用，观察候选报告质量和引用幻觉情况。

结果显示，去掉 Falcon，或者同时去掉 Crow 和 Falcon，会明显增加 hallucinated references。Crow 负责快速文献检索，Falcon 负责更深的候选评估，两者配合可以降低文献幻觉，提高候选报告可信度。

他们还用 Claude Sonnet 3.7 作为 judge 做 head-to-head tournament，比较 wild-type Robin 和 ablated Robin 生成的候选。结果是，去掉 Crow、Falcon 或两者都会降低最终 drug proposal 的质量。

这部分说明：文献 agent 不只是形式包装，至少在减少幻觉和提高候选报告质量方面有作用。

### 3.2 Finch 验证：证明数据分析 agent 有一定稳定性

他们也评估了 Finch 在 flow cytometry 和 RNA-seq 分析任务上的表现。

在给定任务特异性 prompt 和实验数据的情况下，Finch 在 flow cytometry 分析上表现很稳定，RNA-seq 分析也能较好符合专家制定的 rubric。

同时他们也测试了更难的 BixBench 生信/统计问题。Finch 明显强于不带 harness 的 Claude Sonnet 3.7，但整体正确率仍然不算高，尤其多步 bioinformatics pipeline 仍然比较难。

这点很真实：Finch 有价值，但还不是万能分析员。它在明确任务和良好 prompt 下表现不错，但复杂多步骤生信分析仍然需要专家监督。

### 3.3 Deep Research 对照：证明不是随便一个通用 agent 都能找到同样结果

他们还做了一个对照：把同样的 candidate generation prompt 给 OpenAI Deep Research，让它生成 19 个候选药，然后在 RPE-SC 中筛选。

结果是 Deep Research 生成的候选没有一个成为 hit，而且没有提出 ROCK inhibition 作为增强 RPE phagocytosis 的策略。

这个对照很有说服力。它说明 Robin 的成功不只是“随便让一个强模型查文献就行”，而是它的 assay-first workflow、Crow/Falcon 文献检索、候选排序和实验反馈闭环确实有贡献。

当然，这个对照也不是完美的。因为不同系统的提示词、搜索深度、时间预算、工具能力都可能不一样。但它至少比完全没有 architecture validation 要好很多。

---

## 4. 我的整体评价

### 4.1 Robin 没有那么 fancy，但更容易落地

Robin 的架构比 Co-Scientist 简单很多，更像一个串联式 workflow，而不是一个宏大的 self-improving scientific thinking engine。

但这反而是它的优点。它的每一步都比较清楚：

```text
找机制 -> 选 assay -> 生成候选 -> 做实验 -> 分析数据 -> 生成下一轮候选
```

这比一个非常复杂但很难审计的 multi-agent 系统更容易理解，也更容易复现。

### 4.2 成功很大程度来自扎实湿实验

这个工作能成立，离不开扎实的湿实验体系。RPE phagocytosis assay、flow cytometry、RNA-seq、primary human RPE-SC 验证，这些才是真正让论文有说服力的地方。

AI 在这里更像是加速文献综合和候选提出，而不是替代实验科学家。它提出方向，但实验体系、候选选择、实验执行和结果判断仍然需要很强的领域能力。

所以我觉得这个工作给我的启发是：AI discovery 不是只拼 agent 架构，最后还是要落在一个可靠、快速、能闭环的实验体系上。

### 4.3 简洁有效比 fancy 更重要

Robin 说明，AI discovery 不一定需要特别复杂的系统。一个结构清楚、任务明确、每一步都有输出的 pipeline，也可以做出有价值的结果。

相比 Co-Scientist 的大框架，Robin 更像是“把一个具体科学问题做实”。它没有试图证明自己能解决所有问题，而是围绕 dry AMD 建立了一个相对完整的发现闭环。

这对我们很有参考意义。我们不一定需要做一个看起来很宏大的 agent system，而是可以围绕一个清晰任务，做出一个可复现、可评估、能实验验证的 pipeline。

---

## 5. 总结

1）整体来看，Robin 的架构比 Co-Scientist 简单很多，更像是一个串联式工作流：先让文献 agent 做综述和候选生成，再让数据分析 agent 处理实验结果，最后根据结果进入下一轮假设更新。它的核心不是复杂的 multi-agent 设计，而是把文献检索、候选提出、湿实验验证和数据分析串成了一个闭环。这个工作之所以成立，很大程度上是因为实验结果做得好，因此对我们很有参考价值。

2）Robin 说明，AI discovery 工作不一定需要特别 fancy 的系统架构。真正关键的是问题定义清楚、实验体系扎实、候选能快速验证、实验结果能反馈到下一轮假设中。相比复杂框架，一个简洁但有效的 pipeline 反而更容易解释、复现和落地。

3）不过，这类工作仍然需要专门说明 architecture 的有效性。篇幅不需要很长，但至少要证明每个模块确实有用，例如文献 agent 是否减少幻觉、深度评估 agent 是否提高候选质量、数据分析 agent 是否能稳定复现实验分析结果。Robin 这一点做得不错：它做了 Crow/Falcon 消融、Finch 分析能力评估和 Deep Research 对照，虽然还不完美，但已经能说明系统设计不是单纯形式包装。

**对我们的启发是：系统架构可以保持克制，重点应放在清晰任务、可靠实验、可复现分析和模块有效性验证上。**
