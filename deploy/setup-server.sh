#!/bin/bash
# ============================================
# 虾聊/Dowenow 服务器部署脚本
# 在腾讯云 Ubuntu 22.04/24.04 服务器上执行
# ============================================

set -e

echo "=== 1. 更新系统 & 安装基础工具 ==="
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git build-essential

echo "=== 2. 安装 Node.js 20.x ==="
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v && npm -v

echo "=== 3. 安装 Nginx ==="
sudo apt install -y nginx
sudo systemctl enable nginx
sudo systemctl start nginx

echo "=== 4. 安装 Certbot (Let's Encrypt) ==="
sudo apt install -y certbot python3-certbot-nginx

echo "=== 5. 安装 PM2 (进程管理) ==="
sudo npm install -g pm2

echo "=== 6. 开放防火墙端口 ==="
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw --force enable

echo "=== 完成！==="
echo "接下来："
echo "  1. 上传代码到服务器"
echo "  2. 配置 Nginx (见 nginx.conf)"
echo "  3. 用 PM2 启动应用"
echo "  4. 用 Certbot 配置 HTTPS"
