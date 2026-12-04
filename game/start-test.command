#!/bin/zsh
cd -- "${0:A:h}"
python3 build.py || exit 1
catgamer_ip=$(/usr/sbin/ipconfig getifaddr en0 2>/dev/null)
if [[ -z "$catgamer_ip" ]]; then
  print 'Connect this computer to Wi-Fi, then reopen this file. / 请先让电脑连上 Wi-Fi，再重新打开这个文件。'
  read -k 1
  exit 1
fi
exec python3 serve.py --bind "$catgamer_ip" --port 8765
