#!/bin/zsh
cd -- "${0:A:h}"
catgamer_ip=''
for catgamer_iface in en0 en1; do
  catgamer_ip=$(/usr/sbin/ipconfig getifaddr "$catgamer_iface" 2>/dev/null)
  [[ -n "$catgamer_ip" ]] && break
done
if [[ -z "$catgamer_ip" ]]; then
  print 'Connect this computer to Wi-Fi, then reopen this file. / 请先让电脑连接 Wi-Fi，再重新打开这个文件。'
  read -k 1
  exit 1
fi
if [[ ! -f ../pwa-site/dist/index.html ]]; then
  print 'PWA files not found. Run python3 pwa/build.py from the project directory first. / 尚未找到 PWA 页面，请先在项目目录运行 python3 pwa/build.py。'
  read -k 1
  exit 1
fi
print 'Connect the iPad and computer to the same Wi-Fi, then open in Safari: / 让 iPad 和电脑连接同一个 Wi-Fi，然后用 Safari 打开：'
print "http://$catgamer_ip:8766/"
print 'Keep this window open and the computer awake. Press Control+C to stop. / 保持这个窗口打开，电脑不要休眠。按 Control+C 停止。'
print 'This is an online LAN preview. Full offline installation needs an HTTPS address. / 这是局域网联网测试；完整离线安装需要正式 HTTPS 地址。'
exec python3 serve.py --bind "$catgamer_ip" --port 8766
