# Emma's Minimal Pairs Studio

原创的美式英语 minimal-pair 练习网站。独立整理 40 个音素按钮、29 种常见对比、304 组词对和 480 个单词，未使用参考站的代码、视觉素材或词库导出。

## 打开网站

在本目录运行 `python3 -m http.server 8765 --bind 127.0.0.1`，然后打开 http://127.0.0.1:8765 。也可以直接双击 `index.html`：页面随附可供 `file://` 使用的内嵌数据清单，不依赖浏览器读取本地 JSON。HTML/CSS/JavaScript 无构建步骤，可整体放入静态网站托管服务。

## 已实现

- 音标图双槽选择：先在全宽的元音区、辅音区点击音素 A、音素 B，任意组合即时筛选；完成选择后自动进入听音与对比区，音素按钮显示该音在词库中的覆盖量。
- Sound-first 数据模型：每个 sound 使用稳定的 `sound_id`，并在 `notations` 中保存 IPA phonetic value、DJ、KK、Modern British、Modern American；单词、词对、舌位与音频均通过 `sound_id` 关联。
- 顶部 Notation Display Switcher 支持 Modern IPA、DJ、KK、Compare；每个音素详情卡含 Notation Comparison，另有 `notation-comparison.html` 横向对照页，并优先突出 DRESS、FLEECE、LOT、THOUGHT、GOAT、NURSE。
- 页面解释 Sound ≠ Symbol，并简要区分 `/ /` phonemic transcription 与 `[ ]` phonetic transcription。
- 点击任意音标按钮会同时完成选择并播放声音；40 个音标按钮使用 Sounds American IPA Chart 的真人音素 sprite，按原始文件中的时间片段播放，因此播放的是音素而不是单词；详情中显示作者、口音、许可与来源。
- 展开“舌位与嘴形详情”可对照两个音素的舌位、唇形、开口、发音部位、声带状态和气流方式。
- 清浊/部位/方式/元音分类、词首/词中/词尾筛选。
- 英文/中文搜索，组合过滤，结果数量，空状态，重置。
- 单词卡片、变化音素高亮；练习结果只显示双方真人录音都齐全的词对。
- 真人录音播放、停止、A→B 连播、交换顺序、复制当前词对。
- URL 保存筛选状态，手机布局，键盘操作、来源详情弹窗。
- 每词独立音频映射、许可和署名信息、失败提示和补录清单。

当前映射中有 356 个单词带已核对许可的真人美音，180 组词对两边录音都齐全。练习页面只显示这 180 组可播放词对；其余词对保留在数据清单和补录清单中，不会混入练习结果。

音素按钮的参考样本已覆盖 40/40 个音素。样本来自 Sounds American IPA Chart 的 General American 音频 sprite；每条记录保存片段起点和时长，浏览器只播放相应音素片段。/ɚ/ 与 /ɝ/ 使用该图中各自的 R-colored vowel 片段，并在详情中提醒其弱读差异。

## 维护音频

`data/catalog.json` 是 sound-first 主清单：`soundInventory` 保存可选择 sound_id，`sounds` 保存每个 sound 的 `notations`；单词使用 `sound_ids`，词对使用 `contrasts[].sound_ids`。`data/audio-map.json` 是单词的主发布映射；`data/phoneme-guide.json` 保存以 sound_id 为键的舌位说明、sprite 文件 URL、片段起点/时长、作者/口音/许可和维护备注。为支持直接双击打开，三个 JSON 都会同步生成对应的浏览器清单。每个词含一个主录音和 `alternatives` 数组，备用条目使用同一结构。只有 `status=licensed`、`kind=human`、`accent=en-US` 且署名许可齐全的单词条目可播放；音素 sprite 遵循 Sounds American 的 CC BY-NC-ND 4.0 条款，仅远程播放原始文件的指定片段，不制作裁剪副本。主录音错误时依次尝试已许可的备用真人录音；全部失败则提示错误。`missing` / `pending` / `rejected` 都不播放。

修改 `catalog.json`、`audio-map.json` 或 `phoneme-guide.json` 后运行 `python3 tools/sync_embedded_data.py`，同步对应的 `.js` 清单，这样 `file://` 与本地服务器看到的是同一份数据。

`python3 tools/discover_audio.py` 只生成 `audio-candidates.json` 候选，不覆盖已发布映射。当前发现器仅检查一种明确的 Commons 文件命名和两种美音描述模式，找不到不代表该词不存在真人录音。不能仅凭文件名判定口音；许可证只从文件 Licensing 段落提取，不能使用网站页脚的文本许可证。

核对候选的文件描述、作者和许可后，把条目写入发布映射。再听辨单词/词义/口音、清晰度、头尾是否裁切，记录审核结果。第一版 `qualityReview=pending-listening` 如实表示尚未逐条人工听审；不能把自动元数据检查理解成教学质量认证。异读词必须拆成独立词义和录音映射。

运行 `python3 tools/validate.py` 检查词对和音频字段，并更新 `data/audio-gaps.json`。程序检查每对分段音素长度一致、仅一处不同、变化符合对比定义、位置正确。/tʃ/、/aɪ/ 等分别视作一个音素单元；ankle/uncle 的 /ə/ 与 /l/ 分开存储，重音另设位置字段。

## 授权与托管

本版从 Commons 的实际文件 URL 播放原始 Ogg 音频，不修改、不打包复制音频。来源弹窗保留作者、文件页面和所选 CC 许可，音频依各自许可证使用，不由本项目重新授权。浏览器点击播放会向 Wikimedia 发起请求，网络可用性取决于用户所在地区和外部服务。Commons 允许热链但不推荐长期依赖；生产版本应在许可允许时自行托管，保留归属和许可记录。自托管/格式转换需记录修改；CC BY-SA 的改编音频按兼容条款发布。

暂无 Forvo 或词典 API 密钥、无 TTS、无账户与遥测。音素样本来自 Sounds American 的真人 General American 音频 sprite；其网站条款允许非商业、署名和不改编的使用，商业发布或改编前需取得书面许可。单词样本仍来自 Wikimedia Commons 的公开许可真人录音。若以后接入付费 API，密钥保留在服务器，按合同落实署名、缓存、调用量和商业许可。

## 当前边界

这是一份可运行的扩展版，包含音频缺口，而非完整商业词典。尚未逐条人工听感审核。Ogg 的兼容性依浏览器版本；不支持时明确报错，可在完成许可记录后添加 MP3 真人转码副本为备用资源。词库采用 broad IPA，未编码全部重音与美音变体，不将 /ɾ/ 当作独立音位使用。音标图提供 40 个常见按钮，暂无词例的 /h/、/ʒ/、/ɝ/、/ɚ/ 仍可选择并会显示空结果，便于以后扩库。/ɑ/、/ɔ/ 的词例已补入；不同地区可能把 cot/caught 合流，页面保留提示。


## 发布到 GitHub Pages

这是一个纯静态网站，可直接用 GitHub Desktop 发布。将仓库推送到 GitHub 后，在仓库的 **Settings → Pages** 中选择 **Deploy from a branch**、`main`、`/ (root)`，保存后即可获得可分享的网址。
