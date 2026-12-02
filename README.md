# 八面体树木 Impostor 中文交互教程

原版：[Octahedral Tree Impostors](https://kvyverse.com/octahedral-tree-impostors)，作者 **kvy**。这是原教程的中文翻译和独立本地运行适配版，不是原作者的官方中文版。

## 本地运行

已提交打包后的 `app.js`，运行不需要 npm 安装、不需要构建、不需要连接 Kvyverse，也不请求网络字体、账号 API 或统计服务。

Windows 安装 Python 3 后，双击 `start.cmd`，浏览器访问 [本地网页](http://127.0.0.1:10003/)。也可以在本仓库根目录执行：

```sh
python -m http.server 10003 --bind 127.0.0.1
```

交互场景需要支持 WebGPU 的新版 Chrome / Edge 和可用 GPU。请通过 HTTP 打开，不要直接双击 HTML：模块与纹理请求需要 HTTP 来源。不支持 WebGPU 时可打开 [完整中文教程](http://127.0.0.1:10003/article.zh.html)。

## 交互

- 拖动旋转相机，滚轮缩放，空格暂停或恢复自动环绕。
- “图像替身 / 原始模型”切换原树模型和16三角形替身。
- “条带”比较8行裁剪与完整卡片，“混合”比较三帧加权与最近帧。
- “视差”切换原版深度校正着色器，“线框”显示条带三角形。
- 底部五个实时面板依次展示捕获半球、帧图集、深度偏移、帧重合度和最终条带结果。
- 右侧为完整中文教程，窄屏改为底部折叠阅读区；支持复制为 Markdown。

## 内容与源码

`original/` 完整保存2026-12-02下载的40项原公开资源，包括模型、图集、着色器、面板源码与英文教程。`SOURCE_MANIFEST.json` 记录原公开资源地址键、大小和 SHA-256，所有下载均已校验。

`src/modules.json` 是从原版脚本移除附加 TypeScript 源映射后的可执行版本，并包含中文教程。`src/app.js` 是最小兼容层：以本地 three.js、VanJS 代替 Kvyverse 的脚本加载、场景事件、uniform 与 HTML 挂载接口。条带、三帧混合、深度视差着色器及 CPU 镜像面板沿用原作者实现；网格按原教程的32顶点/16三角形布局构建。原地面 TSL、背景、雾与色调映射设置也从原场景恢复。中文正文覆盖原教程151段标题、正文、图注和表格说明；代码和原图中的英文标注保持原样。

若修改源码后需要重新打包：

```sh
npm ci
npm run build
```

依赖固定版本：three.js 0.186.0、vanjs-core 1.6.0、esbuild 0.25.12；锁定文件已提交。three.js 保持与原教程相同的 r186 系列。

## 验证

已通过本地浏览器检查：WebGPU 启动、树和线框实际渲染、原始模型切换、视差材质切换、条带与混合开关、五个实时面板、桌面与窄屏中文排版。独立文章页保留原教程所有代码块。具体记录见 `VALIDATION.md`。

这不是 UE 插件，也不代表 UE 烘焙链路或森林性能验收通过；原教程中的单树着色面积统计不等同于帧时间或真实森林性能。

## 许可与署名

- 原教程、脚本和演示资源：kvy，原页面声明 **CC BY 4.0**。本中文翻译与兼容层同样使用 CC BY 4.0，已明确标记为修改版。参见 `LICENSE.md`。
- 测试树 CommonTree_1：Quaternius，Stylized Nature MegaKit，**CC0**，原教程注明来源。
- three.js、VanJS、esbuild：**MIT**；打包文件保留依赖版权说明，详见 `THIRD_PARTY.md`。

## 参考

- [原作者演示与教程](https://kvyverse.com/octahedral-tree-impostors)
- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Quaternius Stylized Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit.html)
- [Three.js Shading Language](https://github.com/mrdoob/three.js/wiki/Three.js-Shading-Language)
