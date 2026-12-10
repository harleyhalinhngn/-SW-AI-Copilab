# Copilab 🧪 — AI lab notebook with Coco

바이오 실험 수업 학생을 위한 디지털 실험 노트. AI 조수 **Coco**(Gemini)가 실험 파일을 읽고 답하며,
분석 code는 **학생이 Approve 해야만** 실행됩니다. (SW-AI 비즈니스 수업 기말 프로젝트)

**▶ 설치 없이 바로 보기: https://copilab-cocothehero.netlify.app/notebook.html**

![Notebook](docs/screenshots/notebook.jpg)

## 로컬 실행 (약 2분)

준비물: **Node.js 20+**, Git

```bash
git clone https://github.com/harleyhalinhngn/-SW-AI-Copilab.git copilab
cd copilab
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run dev               # = netlify dev
```

→ 브라우저에서 **http://localhost:8888/notebook.html** 을 엽니다.

- **API key 없이도 동작합니다.** 아래 데모 버튼 3개는 저장된 답(saved answer)으로 응답합니다.
- Live AI 답변을 보려면 `.env`의 `GEMINI_API_KEY=`에 Gemini key를 넣고 다시 실행하세요 (무료 발급: https://aistudio.google.com/apikey).
- Netlify 로그인은 필요 없습니다. 첫 실행은 Netlify CLI 준비로 1~2분 걸릴 수 있습니다.

## 테스트 방법 (오른쪽 Coco panel의 버튼 3개 + preview 1개)

1. **How do I decide if a sample is positive?** → CDC protocol 기준 설명 + 출처 chip
2. **Compare Ct values … Is the difference significant?** → code card → **Approve & run** → 브라우저에서 Python 실행, box plot + Mann-Whitney U test (scipy) p-value (처음엔 10~20초)
3. **Add a results summary to my notebook.** → 점선 제안 박스 → **Accept** → 노트에 "approved by" 라벨과 함께 추가
4. **🔒 Preview: Why did the Alpha variant spread faster?** → Protein Discovery (coming soon) 미리보기: 미리 써 둔 예시 (Gemini 호출 없음, 구조 예측 아님)

## 더 보기

구조(architecture), 폴더 구성, Google Sheets / Apps Script 설정, XyZ 가설 검정, 데이터 출처, 한계점은
**[docs/GUIDE.md](docs/GUIDE.md)** 에 정리되어 있습니다.

Data: CDC 2019-nCoV RT-PCR protocol (public domain) · Klapperich et al., Boston University, figshare 2022 (CC BY 4.0)
