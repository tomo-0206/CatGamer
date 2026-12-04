/* Both languages ship locally, including in offline and Android builds. */
(() => {
  'use strict';
  const messages = {
    '主人首页': 'Home',
    '设置': 'Settings',
    '猎场预览': 'Play preview',
    '小鼠场景预览': 'Mouse preview',
    '捉迷藏': 'Hide-and-seek',
    '选择猎物': 'Choose a toy',
    '小鼠': 'Mouse',
    '小鱼': 'Fish',
    '甲虫': 'Beetle',
    '开始玩': 'Let’s play',
    '关闭设置': 'Close settings',
    '设置分类': 'Settings tabs',
    '玩法': 'Play',
    '声音': 'Sound',
    '更多': 'More',
    '移动': 'Movement',
    '移动玩法': 'Movement style',
    '跑跑躲躲': 'Run & hide',
    '一直追': 'Keep chasing',
    '速度': 'Speed',
    '移动速度': 'Movement speed',
    '慢悠悠': 'Slow',
    '小飞奔': 'Quick',
    '大小': 'Size',
    '猎物大小': 'Toy size',
    '小': 'Small',
    '中': 'Medium',
    '大': 'Large',
    '数量': 'Count',
    '猎物数量': 'Number of toys',
    '玩多久': 'Playtime',
    '本次时长': 'Session length',
    '30 秒': '30 sec',
    '1 分钟': '1 min',
    '2 分钟': '2 min',
    '3 分钟': '3 min',
    '5 分钟 · 不建议连续': '5 min · take breaks',
    '10 分钟 · 不建议连续': '10 min · take breaks',
    '15 分钟 · 不建议连续': '15 min · take breaks',
    '20 分钟 · 不建议连续': '20 min · take breaks',
    '30 分钟 · 不建议连续': '30 min · take breaks',
    '建议每次 1–2 分钟。': 'Keep sessions short: 1–2 minutes.',
    '时间有些长，记得中途休息。建议每次 1–2 分钟。': 'That’s a long session. Take breaks; 1–2 minutes at a time is recommended.',
    '试听': 'Listen',
    '声音模式': 'Sound mode',
    '静音': 'Off',
    '猎物叫声': 'Prey',
    '叫声＋抓住': 'Prey + catch',
    '抓住的声音': 'Catch sound',
    '抓住声音': 'Catch sound',
    '羽毛沙沙': 'Feather',
    '小铃铛': 'Bell',
    '随机': 'Random',
    '抓住的震动': 'Catch vibration',
    '抓住震动': 'Catch vibration',
    '试一下': 'Try it',
    '关': 'Off',
    '轻轻的': 'Gentle',
    '明显些': 'Stronger',
    '先调低平板音量，再让猫咪试试。': 'Start with a low device volume.',
    '画面配色': 'Colors',
    '游戏配色': 'Play colors',
    '浅底蓝': 'Blue on light',
    '深底黄': 'Yellow on dark',
    '浅底灰': 'Gray on light',
    '使用提示': 'Before you play',
    '完成': 'Done',
    '猫咪互动画面': 'Cat play area',
    '长按一秒暂停': 'Hold for one second to pause',
    '长按暂停': 'Hold to pause',
    '猎物在洞口探头、移动、停顿和躲藏': 'Toys peek out, move, pause and hide',
    '触碰猎物 1': 'Catch toy 1',
    '触碰猎物 2': 'Catch toy 2',
    '触碰猎物 3': 'Catch toy 3',
    '触碰猎物 4': 'Catch toy 4',
    '触碰猎物 5': 'Catch toy 5',
    '已暂停': 'Paused',
    '继续': 'Resume',
    '结束': 'Finish',
    '开玩前，小小提醒': 'Before we play',
    '玩一会儿，歇一会儿': 'Play a little, rest a little',
    '建议每次 1–2 分钟，主人陪在旁边。': 'Try 1–2 minutes at a time, with you nearby.',
    '平放设备，保护屏幕': 'Lay it flat, protect the screen',
    '留意抓咬和发热，声音、震动先调轻。': 'Watch for claws, chewing and heat. Keep sound and vibration gentle.',
    '留意抓咬和发热，先开启系统防误触。': 'Watch for claws, chewing and heat. Set up system touch protection first.',
    '跟着猫咪的心情': 'Let your cat lead',
    '不想玩就停，结束后换个实体玩具。': 'Stop when they lose interest. Follow up with a real toy.',
    '详细说明与隐私': 'Details & privacy',
    '本测试版仅供研究、学习与体验测试，不用于诊断或治疗，也不保证训练或行为改善效果。': 'This test version is for research, learning and evaluation. It is not for diagnosis or treatment, and does not promise training or behavior improvements.',
    'CatGamer 提供猫咪屏幕互动，不用于诊断或治疗，也不保证训练或行为改善效果。': 'CatGamer offers screen play for cats. It is not for diagnosis or treatment, and does not promise training or behavior improvements.',
    '请在旁看护，不要强迫参与；猫咪躲避、紧张或烦躁时立即停止。设备请平放，做好防抓伤、防跌落保护，避免啃咬设备与线缆；屏幕破损或明显发热时停止使用。': 'Stay nearby and never force play. Stop if your cat hides, seems tense or becomes agitated. Lay the device flat, protect it from scratches and falls, and prevent chewing on the device or cables. Stop if the screen is damaged or the device becomes hot.',
    '较长时长不代表适合连续游玩。屏幕互动不能替代实体玩具、运动和日常陪伴。': 'Longer timer options are not a recommendation for continuous play. Screen play does not replace real toys, exercise or time together.',
    '声音和震动效果取决于设备，系统保留解除固定入口。': 'Sound and vibration depend on your device. The system retains its own way to unpin the app.',
    '声音和震动效果取决于设备。长按小锁只暂停画面；系统防误触需要主人单独开启，详见设置中的“添加到桌面与离线”。': 'Sound and vibration depend on your device. Holding the lock pauses the game; set up system touch protection separately. See “Install & offline” in Settings.',
    '本软件仅提供屏幕互动功能，猫咪看护、设备保护及游玩安排由使用者负责。因使用者未遵守提示或不当使用造成的损失，由其依法承担相应责任。': 'This software provides screen play only. The user is responsible for supervising their cat, protecting the device and arranging play. Responsibility for losses caused by disregarding these instructions or improper use is determined by applicable law.',
    '本测试版离线运行，设置只保存在本机；震动权限仅用于互动反馈。': 'This test version runs offline. Settings stay on this device; vibration permission is used only for play feedback.',
    '首次联网准备完成后可离线游玩，设置只保存在本机；不含广告，不收集或上传个人数据。清理网站数据后需要重新联网准备。': 'Once the first online setup is complete, you can play offline. Settings stay on this device. There are no ads, and the app does not collect or upload personal data. Clearing site data requires online setup again.',
    '下次不再提示': 'Don’t show again',
    '软件更新后会再次提示': 'Shown again after an update',
    '先不玩': 'Not now',
    '知道啦': 'Got it',
    '互动结束': 'Play ended',
    '歇一会儿吧': 'Time for a little rest',
    '换个实体玩具，陪它抓一抓。': 'Try a real toy together next.',
    '回到首页': 'Back home',
    '洞洞小鼠 · 捉迷藏': 'Mouse · Hide-and-seek',
    '池塘小鱼 · 游游停停': 'Fish · Glide & pause',
    '慢行甲虫 · 走走看看': 'Beetle · Roam & explore',
    '猎物拟音': 'Prey sounds',
    '拟音＋抓住': 'Prey + catch',
    '短跑躲藏': 'Run & hide',
    '持续移动': 'Keep moving',
    '浅底蓝色': 'Blue on light',
    '深底浅黄': 'Yellow on dark',
    '浅底深灰': 'Gray on light',
    '跑跑 · 躲躲': 'Run · Hide',
    '游游 · 追追': 'Move · Chase',
    '{count} 只{toy}场景预览': 'Preview: {toy} × {count}',
    '触碰{toy} {number}': 'Catch {toy} {number}',
    '这台设备不支持震动。': 'Vibration isn’t available on this device.',
    '当前预览无法播放声音': 'Sound isn’t available in this preview.',
    '声音未能开启，可以继续静音试玩': 'Sound couldn’t start. You can still play with sound off.',
    '互动已开始': 'Play started',
    '互动已暂停': 'Play paused',
    '本次互动结束': 'This session has ended',
    '返回设置': 'Back to settings',
    '当前设备未响应震动，仍有动画与声音反馈。': 'No vibration response. Visual and sound feedback are still available.',
    '试听前，请先调低设备音量': 'Lower the device volume before listening.',
    '长按一秒暂停并解锁操作': 'Hold for one second to pause and unlock controls',
    '添加到桌面与离线': 'Install & offline',
    '更新到新版本': 'Update available',
    '用 Safari 打开本页，点分享按钮。': 'Open this page in Safari and tap Share.',
    '选择“添加到主屏幕”；如有“作为网页 App 打开”，请开启。': 'Choose “Add to Home Screen”. Enable “Open as Web App” if shown.',
    '从桌面图标打开一次，等到显示“离线已就绪”。': 'Open the home screen icon once and wait for “Ready for offline play”.',
    '用系统浏览器或 Chrome 打开本页。': 'Open this page in your device browser or Chrome.',
    '在浏览器菜单中选择“安装应用”或“添加到主屏幕”。': 'Choose “Install app” or “Add to Home screen” from the browser menu.',
    '在系统“设置 → 辅助功能 → 引导式访问”中开启并设置密码。打开 CatGamer 后，连续按三次顶部按钮或主屏幕按钮，按系统提示开始；结束时再次连续按三次并完成系统验证。请在实际设备上确认生效，保留游戏区域的触摸。': 'Enable Guided Access in Settings → Accessibility and set a passcode. Open CatGamer, triple-click the top or Home button, then follow the system prompts to start. To exit, triple-click again and authenticate. Check it on your device, keeping touch enabled in the play area.',
    '在系统设置中搜索“固定应用”或“屏幕固定”，按设备提示开启并固定当前应用。不同品牌和浏览器支持不同，系统仍可能保留解除固定或返回桌面的手势。请先确认实际效果。': 'Search device Settings for “App pinning” or “Screen pinning” and follow the prompts to pin this app. Support varies by device and browser, and unpinning or Home gestures may remain available. Check the result before play.',
    '网页不能关闭系统的返回、切换应用或退出全屏手势。请由主人使用设备提供的引导式访问或应用固定功能，并先确认实际效果。': 'A web app cannot disable system Back, app switching or exit gestures. Use your device’s Guided Access or app pinning features and check them before play.',
    '放到桌面，随时玩': 'Play from your home screen',
    '首次需要联网。清理网站数据或系统回收缓存后，需要重新联网准备。': 'The first setup needs an internet connection. If site data is cleared or cached files are removed by the system, connect again to prepare offline play.',
    '先设置系统防误触': 'Set up system touch protection',
    '右上角小锁长按 1 秒，只暂停游戏并开放操作，不会解除系统引导式访问或屏幕固定。': 'Hold the lock at the top right for 1 second to pause and unlock controls. This does not turn off system Guided Access or screen pinning.',
    '返回': 'Back',
    '知道了': 'Got it',
    '安装到桌面': 'Install app',
    '离线已就绪 · 从桌面图标打开后可断网玩': 'Ready for offline play · Open from your home screen',
    '已有新版本，请在休息时更新': 'A new version is ready. Update during a break.',
    '离线内容尚未准备完整，请联网后重新打开': 'Offline files are incomplete. Connect to the internet and reopen.',
    '暂未确认离线就绪，请保持联网后再试': 'Offline readiness isn’t confirmed yet. Stay online and try again.',
    '离线准备未完成，请联网后重新打开': 'Offline setup didn’t finish. Connect and reopen.',
    '正在更新，设置会保留': 'Updating… Your settings will be kept.',
    '更新暂未完成，请稍后重试': 'The update hasn’t finished. Please try again.',
    '当前地址仅供联网试玩，离线安装需要 HTTPS 网址': 'Online preview only. Offline installation needs an HTTPS address.',
    '当前浏览器不支持离线安装，可联网试玩': 'This browser doesn’t support offline installation. You can play online.',
    '正在准备离线内容…': 'Preparing offline play…',
    '可减少通知栏、任务栏误触，但无法完全阻止通过系统手势返回桌面。': 'Reduces accidental access to system bars, but Home gestures may still exit the app.',
    '长按一秒解锁并暂停': 'Hold for one second to unlock and pause',
    '已暂停 · 长按右上角继续': 'Paused · Hold the top-right lock to continue',
    '系统固定应用': 'System app pinning',
    '临时固定屏幕': 'Pin the screen for play',
    '游戏时临时固定，长按小锁 1 秒后请求解除。': 'Pin the app during play. Hold the lock for 1 second to request unpinning.',
    '开启临时固定': 'Pin for play',
    '不固定，仅测试画面': 'Preview without pinning',
    '测试画面不限制系统返回桌面。': 'Preview mode allows system gestures to return Home.',
    '试玩 · 系统手势未锁': 'Preview · System gestures available',
    '固定应用': 'Pin app',
    '重试解除固定': 'Retry unpinning',
    '系统固定：待开启': 'Screen pinning: not enabled',
    '手势容易误触？试试按键导航': 'Accidental swipes? Try buttons',
    '在平板系统设置中搜索“系统导航”“导航方式”或“全屏手势”，如有“按键导航”或“三键导航”，可尝试切换后再开启临时固定。': 'Search device Settings for “System navigation”, “Navigation mode” or “Full-screen gestures”. If “Button navigation” or “3-button navigation” is available, try it together with screen pinning.',
    '不同品牌、型号和系统版本的入口不同，可能在“系统”“系统和更新”“桌面”或“辅助功能”等分类中；部分机型不支持切换。玩完后可自行改回手势导航。': 'The location varies by brand, model and system version. Look under System, System & updates, Home screen or Accessibility. Some devices do not offer this option. You can switch back after play.',
    '按键导航可减少边缘轻扫误触，但仍可能误按返回、主页等导航键，不能保证完全防退出。': 'Buttons may reduce accidental edge swipes, but Back and Home buttons can still be pressed. This does not guarantee the app will stay open.',
    '正在解除临时固定…': 'Unpinning…',
    '已暂停 · 长按右上角解锁': 'Paused · Hold the top-right lock to unlock',
    '系统固定已解除 · 长按右上角解锁': 'Unpinned · Hold the top-right lock to unlock controls',
    '专用锁定 · 取消': 'Dedicated lock · Turn off',
    '临时固定 · 取消': 'Screen pinned · Unpin',
    '专用锁定：已开启': 'Dedicated lock: enabled',
    '临时固定：已开启': 'Screen pinning: enabled',
    '未固定 · 可返回桌面、打开通知栏和任务栏': 'Unpinned · Home and system bars are available',
    '长按右上角锁图标 1 秒': 'Hold the top-right lock for 1 second',
    '系统固定尚未确认解除，请重试或使用系统解除固定方式。': 'Unpinning is not confirmed. Try again or use the system unpinning method.',
    '专用设备锁定已开启。': 'Dedicated device lock is enabled.',
    '临时固定已开启。长按小锁 1 秒后会请求解除；系统仍保留解除固定入口。': 'Screen pinning is on. Hold the lock for 1 second to request unpinning. The system retains its own unpinning method.',
    '开始游戏': 'Start playing',
    '系统尚未固定。请在系统设置中开启“固定应用”，返回后再试。': 'The app is not pinned. Enable “App pinning” in device Settings, then return and try again.',
    '系统固定未解除，请使用系统解除固定方式，或再试一次。': 'The app is still pinned. Use the system unpinning method or try again.',
    '未能开启固定，可在系统设置中查找“固定应用”，或选择试玩。': 'Pinning couldn’t start. Search device Settings for “App pinning”, or choose Preview.',
    '给猫咪的小玩具，可添加到桌面，离线追逐、抓住和捉迷藏。': 'A little toy for cats. Add it to your home screen for offline chasing, catching and hide-and-seek.'
  };

  let preferred = '';
  try { preferred = globalThis.CatGamerNative?.getLanguage?.() || ''; } catch (_) {}
  const browser = typeof navigator === 'undefined' ? {} : navigator;
  preferred = preferred || browser.language || browser.languages?.[0] || 'en';
  const chinese = /^zh(?:-|$)/i.test(String(preferred).trim().replace(/_/g, '-'));
  const language = chinese ? 'zh' : 'en';

  function t(message, values = {}) {
    const text = chinese ? message : messages[message] || message;
    return text.replace(/\{(\w+)\}/g, (token, key) => Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : token);
  }

  function apply(root) {
    if (chinese || !root || typeof document.createTreeWalker !== 'function') return;
    function translate(node) {
      if (node.nodeType === 3) {
        if (/^(SCRIPT|STYLE|NOSCRIPT)$/.test(node.parentElement?.tagName || '')) return;
        const message = node.data.trim();
        if (message && messages[message]) node.data = node.data.replace(message, () => t(message));
      } else if (node.nodeType === 1) {
        for (const name of ['aria-label', 'title', 'placeholder', 'alt']) {
          const value = node.getAttribute(name);
          if (value && messages[value]) node.setAttribute(name, t(value));
        }
      }
    }
    translate(root);
    const walker = document.createTreeWalker(root, 5); // Elements and text nodes.
    for (let node; (node = walker.nextNode());) translate(node);
  }

  globalThis.CatGamerI18n = Object.freeze({ language, t, apply });
  if (typeof document !== 'undefined') {
    document.documentElement.lang = chinese ? 'zh-CN' : 'en';
    document.documentElement.dir = 'ltr';
    const manifest = document.querySelector?.('link[rel="manifest"]');
    if (manifest) manifest.setAttribute('href', chinese ? './manifest.zh.webmanifest' : './manifest.webmanifest');
    const description = document.querySelector?.('meta[name="description"]');
    if (description) description.setAttribute('content', t(description.getAttribute('content')));
  }
})();
