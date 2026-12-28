# 亡者世界图鉴 · DeceasedCraft Atlas

**Allegiance 版共同开发** · [gfor14415](https://github.com/gfor14415) & [davidOfficial2006](https://github.com/davidOfficial2006) · [署名与许可](LICENSE.md)

[查看未匹配清单](未匹配清单.md) · **[打开中文图鉴](Markdown/中文版/00%20目录.md) · [English guide](Markdown/English/00%20Contents.md) · [维护说明](Markdown/README.md)**

查物品配方、建筑战利品和怪物属性，可以直接在 GitHub 上读图鉴。想试装枪械、查看 3D 载具或开车试驾，可以下载完整仓库，在浏览器里离线使用。

## 从哪里开始

| 想查什么 | 打开章节 |
| --- | --- |
| 刚进游戏，先了解生存规则和任务 | [基础机制](Markdown/中文版/01%20基础机制.md) · [任务书](Markdown/中文版/05%20任务书.md) |
| 去哪里搜物资，会遇到什么敌人 | [地图与建筑](Markdown/中文版/02%20地图与建筑.md) · [怪物](Markdown/中文版/03%20怪物.md) · [NPC](Markdown/中文版/04%20NPC.md) |
| 手里的枪用什么子弹，能装哪些配件 | [枪械](Markdown/中文版/物品/01%20枪械.md) · [弹药](Markdown/中文版/物品/03%20弹药.md) · [枪械配件](Markdown/中文版/物品/02%20枪械配件.md) |
| 受伤后怎么处理，状态图标代表什么 | [食物与医疗](Markdown/中文版/物品/07%20食物与医疗.md) · [状态效果与流体](Markdown/中文版/07%20状态效果与流体.md) |
| 查车辆、零件和制作材料 | [载具](Markdown/中文版/物品/10%20载具.md) |
| 目录里找不到某件物品 | [小黑屋](Markdown/中文版/小黑屋.md) · [获取途径核验记录](Markdown/数据源/获取核验.md) |

**举个例子**，捡到一把 [绍沙轻机枪](Markdown/中文版/物品/01%20枪械.md#k-gun-bf1-chauchat) 后，在它的「弹药」一栏点开 [.30-06 春田步枪弹](Markdown/中文版/物品/03%20弹药.md#k-ammo-tacz-30-06)，就能接着查子弹怎么获得。配方里的材料也可以这样逐项点开。

## 离线打开交互版

1. 点击仓库顶部的 **Code → Download ZIP**，下载后完整解压。
2. 双击 `HTML/index.html`，用浏览器打开图鉴首页。进入「世界 → 载具」即可打开车库。
3. 如果只想查文字和图片，用 Markdown 阅读器打开 `Markdown/中文版/00 目录.md` 或 `Markdown/English/00 Contents.md`。

浏览图鉴无需安装游戏或生成器。移动文件夹时请保留下面六个目录的相对位置，单独复制 `HTML` 会缺少图片、样式和模型。若 GitHub 无法预览较大的章节，也可以直接用离线版查阅。

## 版本与数据说明

交互版已更新至 **5.11.23 · v0.3.0 beta**，包含 119 本剧情书及 13 篇主线新闻动画和 1 篇国王赌场独立特刊。点击章节封面播放双语字幕成片，前 11 篇也可以切换到原有的实时渲染版。中英文手册、可获取物品、配方及数值仍按仓库的 Markdown 表同步。旧载具保留在「小黑屋」供查阅。

## 项目署名与许可

- **图鉴主创与项目主导** · [gfor14415](https://github.com/gfor14415) 负责策划、内容编排、教程、交互演示和剧情动画。
- **Allegiance 版开发与维护** · [davidOfficial2006](https://github.com/davidOfficial2006) 负责 [Markdown 同步、配方、战利品和 3D 车库](https://github.com/davidOfficial2006/Deceasedcraft_Atlas/commit/43edac498779574aeee5f5625bedb7749ccc10bc)、[中英文图鉴与网站语言联动](https://github.com/davidOfficial2006/Deceasedcraft_Atlas/commit/793bc88cc2fd6e77c617e38c0db56c1c471709f2)及[自动构建与发布](https://github.com/davidOfficial2006/Deceasedcraft_Atlas/commit/2da3cc72d9546aba0fce363c2bac3cd2824d1af5)。
- **原网页版维护** · [ffdkj](https://github.com/ffdkj) 提供并维护[原网页版](https://github.com/ffdkj/DeceasedCraftLllustratedGuide/tree/main/public/guide)，与 davidOfficial2006 共同参与部署、维护、资料收集与复核及界面适配。

这是玩家制作的非官方图鉴。游戏、模组、C70 等作者的建筑及其他素材归各自权利人。各栏「来源与署名」及基地「资料来源」列有具体出处。

[署名与许可说明 · Credits and licensing](LICENSE.md) · [Git 提交记录](https://github.com/davidOfficial2006/Deceasedcraft_Atlas/commits/main/)

- 配方旁的 🆕 表示整合包新增，✏️ 表示整合包修改。掉落概率表示开一次容器或击杀一次时，至少得到一件该物品的概率。
- 「小黑屋」也收录了资料缺失、尚未查到正常获取途径的物品。仅凭物品出现在这里，无法断定它只能靠作弊获得。
- 当前导出的中文物品提示缺失，部分世界生成记录读取失败。遇到说明空白或缺少自然生成来源时，请结合[数据核验记录](Markdown/数据源/获取核验.md)和游戏内实际情况判断。

## 维护图鉴

| 目录 | 内容 |
| --- | --- |
| [Markdown/](Markdown/) | 中英文手册、自动导出的数值表、人工文案和获取规则 |
| [Images/](Images/) | 物品图标、网页插图和预览图 |
| [Models/](Models/) | 载具、装备、生物模型及 Blender 工程 |
| [HTML/](HTML/) | 图鉴首页、独立交互页面和音视频 |
| [CSS/](CSS/) | 页面样式和字体 |
| [JS/](JS/) | 交互逻辑、网页数据和离线手册索引 |

## 修改 MD 后自动更新

在 Windows 上双击 [启动自动同步.cmd](启动自动同步.cmd)，保持窗口开启，再打开 [本地预览](http://127.0.0.1:18726/)。保存 Markdown 后，程序会重新生成数据、搜索索引和[未匹配清单](未匹配清单.md)。预览页会自动刷新，当前操作会中断。关闭窗口或按 Ctrl+C 停止。直接打开 HTML/index.html 可以离线浏览，打开的文件页需要手动刷新。

| 想改的内容 | 维护位置 |
| --- | --- |
| 生命、伤害、弹容、射速、护甲 | [怪物](Markdown/数据源/自动/怪物.md)、[枪械](Markdown/数据源/自动/枪械.md)、[装备](Markdown/数据源/自动/装备.md) |
| 物品名、说明、堆叠、耐久 | [物品](Markdown/数据源/自动/物品.md)。卡片专用说明以[网页文案](Markdown/数据源/人工/网页文案.md)为先 |
| 手册正文及目录 | [中文](Markdown/中文版/)和 [English](Markdown/English/) 各自维护，章节改动会同步到手册和搜索 |
| 合成、载具材料、建筑容器 | [中文物品章节](Markdown/中文版/物品/)和[地图与建筑](Markdown/中文版/02%20地图与建筑.md)。保留物品锚点、表头及配方格式 |
| 控制物品展示 | [获取规则](Markdown/数据源/人工/获取规则.md)。使用「移除」隐藏对应卡片，使用「保留」取消排除 |

交互页通过稳定 ID 关联数据。怪物和枪械的同一数值在多处被修改时，优先使用已修改的结构化数据表，其次是中文章节，再次是英文章节。手册原文不会被同步程序改写。新增物品可以进入名称索引，但需要相应的章节和资源才能展示完整内容。复杂配方、旧版模型、缺少唯一 ID 的记录会在清单里标出，保留可用的原网页数据。游戏重新导出会替换自动表，请先提交需要保留的修改。

**发布到网站**时双击 [生成网站上传包.cmd](生成网站上传包.cmd)。它会先同步，再生成一个通过容量和完整性校验的 ZIP，保存到仓库旁边。上传此文件到网站图鉴后台即可。直接压缩整个仓库会超过网站文件数量限制。预览和打包都不会向线上网站发送数据。

浏览无需 Python。同步和打包使用 Python 3.10 或更高版本，仅使用标准库。也可以在仓库根目录运行以下命令。

```sh
python -B JS/sync/sync.py --watch
python -B JS/sync/sync.py --check
python -B JS/sync/sync.py --zip ../Deceasedcraft_Atlas-web.zip
```

不带参数执行一次同步。`--check` 只核对是否需要更新。同步失败时先检查终端提示的行号，修正后保存。请保留 `JS/sync/original.zip`，它保存可回退的原版交互数据和图片映射，不用于上传。

同步还会读取 JS/sync/interactive.zip 中的 5.11.23 交互数据和 container-locations.json 中的掉落表坐标。调整建筑时请同步核对容器位置。网站包将小图标、声音与模型按需分组加载，发布前请运行上方打包命令检查数量和容量。

## 反馈勘误

请附上**整合包版本、图鉴章节、物品或实体 ID**，并说明游戏中的实际表现。如果发现「小黑屋」里的物品能在生存模式获得，请一并提供具体配方、掉落对象或生成地点，方便复核。
