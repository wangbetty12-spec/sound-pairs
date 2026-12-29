# Emma’s Minimal Pairs Studio

美式英语发音练习室，兼容原站的分享链接和 GitHub Pages 静态托管。直接用浏览器打开 `index.html` 即可使用，也可在本目录运行 `python3 -m http.server 8765 --bind 127.0.0.1` 后访问 http://127.0.0.1:8765/ 。无需安装前端依赖。

## 课堂使用

- **音标学习**　点选 16 个元音或 24 个辅音中的任意一个，听真人示范。每个音配有三个高亮拼写的例词、舌位、唇形、声带与气流提示，以及一句跟读建议。顶部可关闭自动发音。
- **口腔透视**　从侧面观察舌头、口腔、鼻腔与气流，左下角同步展示正面唇形。可放大、暂停、拖动进度、半速演示与重播。双元音可以直接定位到起音，塞音可定位到闭塞阶段。动画按教学节奏演示，不与原录音等时。系统开启减少动态效果后，默认展示静态发音姿势，仍可手动播放。
- **印刷体对照**　选一个写法，从六款真实字体中观察同一串字符的样子。点击样本放大、切换或复制。以 sheep 为例，页面区分美式宽式 /i/、词典中常见的 /iː/、用普通冒号替代的 i:，并将表示半长的 ˑ 单独对照。字体来源及子集授权见 [fonts/README.md](fonts/README.md)。
- **词对练习**　从任意有配对的音进入推荐练习，或手动指定 A、B。支持中英文搜索、发音特征与位置筛选、试听、连播、交换顺序、复制词对及查看录音来源。词卡的转写按美音保留。
- **音标对照**　横向查看美式 IPA、常见新版教材 DJ、KK 以及英美词典的代表性标音。不同版本与口音可能存在差异，切换标音不会切换录音口音。旧入口 `notation-comparison.html` 会跳到新版表格。

## 内容与文件

保留 40 个常用音素和 29 种对比。词库收录 480 个单词、303 组最小对，356 个单词已有录音来源和许可记录。网页提供两边录音齐全的 180 组，缺口清单另列 124 个词。原词库的 line–lawn、our–oar、sour–soar 因发音不满足相应对比而移出，补入 why–wow 与 lack–rack。修正部分旧词标音、重音、译义及 DJ、KK 标注，保留原单词及音频映射。

- `index.html`、`style.css`、`app.js` 负责界面、选音、词对、网址状态和字体对照。
- `data/teaching.js` 保存 40 个音的课堂说明和 120 个例词。例词以一对星号标出要强调的拼写。
- `tract.js` 绘制口腔和正面唇形，按音素控制关键位置与过渡。图为教学示意，不能反映每位说话人或所有语境下的动作。/h/ 以 hat 中的舌位为例，美音 r 选取一种常见姿势。
- `audio.js` 使用原始真人音频地址，以媒体进度管理音素片段。网页无账户和跟踪脚本。
- 运行 `python3 tools/build_standalone.py ../Emma-Sound-Studio.html` 可导出含图形、数据、样式、六款字体与许可的单文件。录音继续从原始来源联网播放。

## 内容参考

发音说明和示意图参考 [Iowa State University 的元音教学](https://iastate.pressbooks.pub/teachingpronunciation/chapter/chapter-3-vowels/) 与 [辅音教学](https://iastate.pressbooks.pub/teachingpronunciation/chapter/4-consonants/)。符号和标音差异可对照 [国际音标表](https://www.internationalphoneticassociation.org/content/ipa-chart)、[剑桥词典的标音指南](https://dictionary.cambridge.org/help/phonetics.html) 和 [DJ 与 KK 研究](https://doi.org/10.6519/TJL.2014.12(1).2)。

## 维护音频

`data/catalog.json` 是 sound-first 主清单：`soundInventory` 保存可选择 sound_id，`sounds` 保存每个 sound 的 `notations`；单词使用 `sound_ids`，词对使用 `contrasts[].sound_ids`。`data/audio-map.json` 是单词的主发布映射；`data/phoneme-guide.json` 保存以 sound_id 为键的舌位说明、sprite 文件 URL、片段起点/时长、作者/口音/许可和维护备注。为支持直接双击打开，三个 JSON 都会同步生成对应的浏览器清单。每个词含一个主录音和 `alternatives` 数组，备用条目使用同一结构。只有 `status=licensed`、`kind=human`、`accent=en-US` 且署名许可齐全的单词条目可播放；音素 sprite 遵循 Sounds American 的 CC BY-NC-ND 4.0 条款，仅远程播放原始文件的指定片段，不制作裁剪副本。主录音错误时依次尝试已许可的备用真人录音；全部失败则提示错误。`missing` / `pending` / `rejected` 都不播放。

修改 `catalog.json`、`audio-map.json` 或 `phoneme-guide.json` 后运行 `python3 tools/sync_embedded_data.py`，同步对应的 `.js` 清单，这样 `file://` 与本地服务器看到的是同一份数据。

`python3 tools/discover_audio.py` 只生成 `audio-candidates.json` 候选，不覆盖已发布映射。当前发现器仅检查一种明确的 Commons 文件命名和两种美音描述模式，找不到不代表该词不存在真人录音。不能仅凭文件名判定口音；许可证只从文件 Licensing 段落提取，不能使用网站页脚的文本许可证。

核对候选的文件描述、作者和许可后，把条目写入发布映射。再听辨单词/词义/口音、清晰度、头尾是否裁切，记录审核结果。第一版 `qualityReview=pending-listening` 如实表示尚未逐条人工听审；不能把自动元数据检查理解成教学质量认证。异读词必须拆成独立词义和录音映射。

运行 `python3 tools/validate.py` 检查词对和音频字段，并更新 `data/audio-gaps.json`。程序检查每对分段音素长度一致、仅一处不同、变化符合对比定义、位置正确。/tʃ/、/aɪ/ 等分别视作一个音素单元；ankle 与 uncle 的词尾通过隐藏的 syllabic-l 单元展示为 /əl/，重音另设位置字段。

## 授权与托管

本版从 Commons 的实际文件 URL 播放原始 Ogg 音频，不修改、不打包复制音频。来源弹窗保留作者、文件页面和所选 CC 许可，音频依各自许可证使用，不由本项目重新授权。浏览器点击播放会向 Wikimedia 发起请求，网络可用性取决于用户所在地区和外部服务。Commons 允许热链但不推荐长期依赖；生产版本应在许可允许时自行托管，保留归属和许可记录。自托管/格式转换需记录修改；CC BY-SA 的改编音频按兼容条款发布。

暂无 Forvo 或词典 API 密钥、无 TTS、无账户与遥测。音素样本来自 Sounds American 的真人 General American 音频 sprite；其网站条款允许非商业、署名和不改编的使用，商业发布或改编前需取得书面许可。单词样本仍来自 Wikimedia Commons 的公开许可真人录音。若以后接入付费 API，密钥保留在服务器，按合同落实署名、缓存、调用量和商业许可。


## 托管

将本目录内容放在 GitHub Pages 的发布根目录中，保持 `index.html`、`data/`、`fonts/`、JavaScript 和 CSS 文件的相对位置。保留 `.nojekyll`、字体授权文件与原音频来源说明。
