<div align="center">

<img src="docs/store/icon-128.png" width="100" alt="bDld">

# bDld - Bilibili 视频离线缓存工具

[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/cppeiboagphohchanmlfdhnnllfbjepj?label=Chrome%20Web%20Store)](https://chromewebstore.google.com/detail/cppeiboagphohchanmlfdhnnllfbjepj)
[![Release](https://img.shields.io/github/v/release/bryanT4N/bDld)](https://github.com/bryanT4N/bDld/releases)
[![License](https://img.shields.io/github/license/bryanT4N/bDld)](LICENSE)

Chrome / Edge 浏览器扩展程序，一键下载 Bilibili 当前页面中的视频，保存标准 MP4 文件。

<img src="docs/images/popup-downloading.png" width="340" alt="bDld 弹出窗口">

</div>

## 特性

- **与正常观看一致**：请求由浏览器发出，请求头与分段方式与网页播放器相同。
- **不收集任何数据**：没有服务器或数据统计，仅与 B 站及其 CDN 通信。

## 安装

请从 [Chrome 应用商店](https://chromewebstore.google.com/detail/cppeiboagphohchanmlfdhnnllfbjepj) 安装。Edge 打开该页面后，按提示开启「允许来自其他应用商店的扩展」即可安装。

**手动安装**：

1. 在 [Releases](https://github.com/bryanT4N/bDld/releases) 下载最新的 `bDld-<版本>.zip`，解压到一个固定目录。
2. 打开 `chrome://extensions`（Edge 为 `edge://extensions`），开启「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择解压后的目录。

需要 Chrome 或 Edge 116 及以上版本。

## 使用

打开任意 `bilibili.com/video/` 视频页，点击工具栏上的 bDld 图标，再点击「下载」。

默认将以用户当前观看视频的清晰度下载；由于下载发出的请求与正常观看一致，可选的清晰度等同当前登录的 Bilibili 账号可用的选项。

## 工作原理

1. 读取视频页已加载的播放数据；数据不属于当前视频时，以页面身份请求一次播放地址，与在播放器中切换清晰度相同。
2. 由浏览器按播放器的方式分段下载视频流与音频流。
3. 在本机流式合并为标准 MP4，内存占用与视频大小无关。
4. 交给浏览器保存，与普通下载相同。

请求方式与正常观看保持一致，能避免同类下载工具遇到的拦截问题，但不能保证 B 站今后不限制此类请求。详见 [设计说明](docs/DESIGN.md)。

## 隐私

所有请求都由使用者的浏览器在本机发出，只发往 B 站及其 CDN。bDld 不收集、不保存任何个人数据。权限用途见 [隐私政策](docs/PRIVACY.md)。

## 限制

- 不支持番剧、课程与直播。
- 音频只保存 AAC。
- 下载不支持断点续传；期间需要约两倍于视频大小的磁盘空间。

## 开发

```
npm ci
npm run build    # 构建到 dist
npm test         # 单元测试
npm run package  # 生成 release/bDld-<版本>.zip
```

检查脚本与开发约定见 [CONTRIBUTING.md](CONTRIBUTING.md)，版本记录见 [CHANGELOG.md](CHANGELOG.md)。

## 许可证

[MIT](LICENSE)

下载的内容仅供个人离线观看，请遵守著作权相关法律与《哔哩哔哩用户协议》。bDld 与哔哩哔哩无关联。
