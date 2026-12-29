#!/bin/zsh
cd "${0:A:h}" || exit 1
exec ./启动卡丁车联机.command --lan
