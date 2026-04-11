#!/bin/bash
export PATH="/Users/younghwanlee/local/node/bin:$PATH"
cd "$(dirname "$0")"
echo "📦 빌드 중..."
npx vite build
echo "🚀 배포 중..."
vercel deploy --prod --scope mmp-mains-projects
echo "✅ 배포 완료!"
