# 백엔드(:8000)를 외부에서 접속 가능하게 여는 무료 터널 (Cloudflare, 가입 불필요).
# 사전 설치(1회):  winget install --id Cloudflare.cloudflared
#
# 실행하면 https://<랜덤>.trycloudflare.com 주소가 출력돼요.
# 그 주소를 앱의 "원하는 장면으로 배우기 → ⚙️ 분석 서버"에 넣으면 외부에서도 백엔드 사용 가능.
# (run.ps1로 백엔드를 먼저 실행한 상태여야 함. 주소는 실행할 때마다 바뀜.)

cloudflared tunnel --url http://localhost:8000
