#!/bin/zsh
cd "${0:A:h}" || exit 1
stopped=0
for pid in $(/usr/bin/pgrep -u "$UID" -f 'jiti scripts/kart-server/main\.ts( --lan)?$'); do
  args=$(/bin/ps -ww -p "$pid" -o command=)
  if [[ "${args% --lan}" == *" $PWD/node_modules/.bin/jiti scripts/kart-server/main.ts" ]]; then
    kill -TERM "$pid" && (( ++stopped ))
  fi
done
if (( stopped )); then
  echo "已通知本项目的 $stopped 个联机房间停止服务。"
else
  echo "当前没有运行中的卡丁车联机房间。"
fi
