# Copilab 상세 가이드 (Detailed guide)

> 빠른 실행 방법은 [README](../README.md)를 보세요. 이 문서는 구조, 데이터, 분석 방법을 자세히 설명합니다.


> **Coco**와 함께 쓰는 디지털 실험 노트(digital lab notebook).
> 바이오 실험 수업을 듣는 학부생이 **protocol 이해 → 데이터 분석 → 기록**까지 혼자 할 수 있도록 돕습니다.
> SW-AI 비즈니스 수업(연세대) 기말 프로젝트입니다.

- **Live site**: https://copilab-cocothehero.netlify.app/
- **Notebook (데모 실험)**: https://copilab-cocothehero.netlify.app/notebook.html

| Landing page | Notebook + Coco |
|---|---|
| ![Landing page](screenshots/landing.jpg) | ![Notebook](screenshots/notebook.jpg) |

<sub>Notebook: 왼쪽부터 icon bar · 파일 sidebar · notebook entry (Notes / Linked files / Data / History) · Coco 채팅 panel.
디자인 mockup은 `notebook-mockup.png`.</sub>

---

## 목차
1. [Overview](#1-overview)
2. [Architecture](#2-architecture)
3. [Tech stack](#3-tech-stack)
4. [Folder structure](#4-folder-structure)
5. [Quick start (로컬 실행)](#5-quick-start-로컬-실행)
6. [How to use](#6-how-to-use)
7. [Environment variables](#7-environment-variables)
8. [Google Sheets / Apps Script setup](#8-google-sheets--apps-script-setup)
9. [XyZ hypothesis와 검정 재현 방법](#9-xyz-hypothesis와-검정-재현-방법)
10. [Data sources & credits](#10-data-sources--credits)
11. [Limitations](#11-limitations)

---

## 1. Overview

**문제**
- 실험 protocol은 step 단위 설명이 부족하고, TA는 도와줄 시간이 없습니다.
- 데이터 분석은 R / Python으로 해야 하지만, 많은 학생이 코딩에 자신이 없습니다.

**해결: Coco의 "propose → approve → run → record" loop**
1. **Propose**: 학생이 질문하면 Coco가 실험 파일(protocol, data)을 읽고 답합니다. 분석이 필요하면 Python code를 제안합니다.
2. **Approve**: code는 먼저 보여주기만 합니다. 학생이 **Approve & run**을 눌러야만 실행됩니다. ("Explain first"로 설명부터 들을 수도 있습니다.)
3. **Run**: 승인된 code가 브라우저 안에서(Pyodide) 실제 CSV 데이터로 실행되고, 결과와 plot이 나옵니다.
4. **Record**: 결과는 **Save to notebook**으로 노트에 저장됩니다. Coco가 노트를 고치려 할 때도 항상 **제안(Accept / Edit first / Reject)** 형태로만 보여 줍니다.

> 과학자는 black-box AI를 믿지 않습니다. 그래서 Copilab에서는 **사람이 항상 최종 결정**을 합니다.

**데모 실험: Exp 4 · SARS-CoV-2 RT-qPCR** (실제 공개 자료만 사용)
- CDC RT-PCR protocol (2020년 1월, public domain)
- Boston University의 실제 Ct 값 데이터 1,633건 (figshare, CC BY 4.0)

---

## 2. Architecture

```
 ┌──────────────────────── Browser ────────────────────────┐
 │ index.html (landing)          notebook.html (notebook)  │
 │   js/copilab.js                 js/notebook.js          │
 │   js/track.js ───────┐          js/track.js ──────┐     │
 │                      │          Pyodide (Python)  │     │
 │                      │          localStorage      │     │
 └──────────────────────┼───────────────┬────────────┼─────┘
        visits/signups  │      POST /api/coco        │ events (sendBeacon)
        (GET, JSONP)    │               │            │
                        ▼               ▼            ▼
 ┌─────────────────────────┐  ┌──────────────────────────────┐
 │ Google Apps Script      │  │ Netlify Function             │
 │  Code.gs (doGet)        │  │  netlify/functions/coco/     │
 │  events_doPost.gs       │  │  + system prompt             │
 │        │                │  │  + CDC protocol + CSV 요약   │
 │        ▼                │  │  + GEMINI_API_KEY (서버에만) │
 │ Google Sheet            │  └──────────────┬───────────────┘
 │  visitors · tab_final   │                 │ function calling
 │  events · xyz dashboards│                 ▼
 └─────────────────────────┘        Google Gemini API
                                    (gemini-3.5-flash-lite,
                                     backup gemini-3.8-flash)
```

**Coco 한 번의 대화 흐름**
```
학생 질문 ──▶ /api/coco ──▶ Gemini
                              │
     ┌────────────────────────┼──────────────────────────┐
     ▼                        ▼                          ▼
 text 답변 + 출처 chip   propose_code             suggest_notebook_edit
                        → code card              → 점선 lavender 제안 박스
                        → [Approve & run]        → [Accept / Edit / Reject]
                        → Pyodide 실행 → plot     → 노트에 반영 + "approved by" 라벨
                        → [Save to notebook]
```
- Gemini가 15초 안에 답하지 못하거나 API key가 없으면, 3개의 데모 질문은 **미리 저장된 답(saved answer)** 으로 대신 보여 줍니다. ("Coco is resting, showing a saved answer.")

---

## 3. Tech stack

| 영역 | 사용 기술 |
|---|---|
| Frontend | HTML, CSS, vanilla JavaScript (framework 없음), 랜딩은 TemplateMo *Celadon* template 기반 |
| Backend | **Netlify Functions** (Node.js, ESM `.mjs`), Netlify CLI (`netlify dev`) |
| LLM | **Google Gemini API** (free tier) – `gemini-3.5-flash-lite` 우선, `gemini-3.8-flash` 백업, function calling (`propose_code`, `suggest_notebook_edit`, `ask_user`) |
| Code 실행 | **Pyodide** v314.0.8 (브라우저 안의 Python 3.14, pandas, matplotlib, scipy) |
| 저장 | 브라우저 `localStorage` (노트, 히스토리, Coco 첫 인사 cache) |
| Analytics | **Google Apps Script** web app + **Google Sheets** (방문, 가입, 이벤트, XyZ dashboard) |
| Hosting | Netlify (GitHub 연동 자동 배포, `dev` branch = preview) |

---

## 4. Folder structure

```
.
├── index.html                 # landing page
├── notebook.html              # notebook + Coco panel (메인 기능)
├── _redirects                 # Netlify: 예전 /demo.html → /notebook.html (301)
├── netlify.toml               # Netlify 설정 (publish, functions, netlify dev)
├── package.json               # npm run dev = netlify dev
├── .env.example               # GEMINI_API_KEY 예시 (실제 키는 .env, git에 안 올라감)
├── css/
│   ├── copilab.css            # Copilab 색/폰트 + landing page
│   ├── notebook.css           # notebook layout
│   └── templatemo-633-celadon-style.css
├── js/
│   ├── copilab.js             # landing: 방문/가입을 Google Sheet에 기록
│   ├── notebook.js            # notebook: 파일 보기, 노트 편집, Coco 채팅, 카드, Pyodide
│   ├── protein-preview.js     # Protein Discovery preview (coming soon): 미리 써 둔 예시 + Notify me
│   ├── track.js               # 이벤트 로그 + A/B 그룹 (Google Sheet "events" 탭)
│   └── templatemo-633-celadon-script.js
├── img/                       # Coco 캐릭터 이미지, logo
├── data/
│   ├── cdc_84526_DS1.pdf      # CDC protocol 원본 PDF
│   ├── cdc_protocol.txt       # PDF에서 추출한 text (Coco가 읽음)
│   ├── bu_ct_values.csv       # BU Ct 데이터 (필요한 7개 column만)
│   └── sample-files.js        # (생성됨) 위 두 파일의 브라우저용 복사본
├── netlify/functions/coco/    # Netlify Function 1개 = /api/coco
│   ├── coco.mjs               # 진입점: Gemini 호출, tool → card 변환, 재시도
│   ├── coco-prompt.mjs        # Coco system prompt
│   └── coco-files.mjs         # (생성됨) protocol text + CSV 요약
├── tools/
│   └── make_sample_js.py      # data/ → sample-files.js, coco-files.mjs 생성
├── apps-script/               # Google Apps Script 코드 (Sheet에 붙여 넣는 용도)
│   ├── Code.gs                # doGet: visitors / tab_final 기록 (CRUD)
│   ├── events_doPost.gs       # doPost: events 탭 기록
│   ├── xyz_dashboard.gs       # 중간: 가입률 XyZ 검정 dashboard
│   └── xyz_notebook_dashboard.gs # 기말: notebook XyZ 검정 dashboard
└── docs/
    ├── screenshots/           # README용 화면 캡처
    └── notebook-mockup.png    # notebook 디자인 mockup
```

---

## 5. Quick start (로컬 실행)

### 준비물
- **Node.js 20 이상** (`node -v`로 확인) – https://nodejs.org
- **Git**
- (선택) **Gemini API key** – https://aistudio.google.com/apikey 에서 무료 발급.
  key가 없어도 사이트는 동작하며, 3개의 데모 질문은 saved answer로 답합니다.

### 단계
```bash
# 1. clone
git clone https://github.com/harleyhalinhngn/-SW-AI-Copilab.git copilab
cd copilab

# 2. 의존성 설치 (Netlify CLI가 프로젝트 안에 설치됩니다)
npm install

# 3. 환경 변수 파일 만들기
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
#    .env 파일을 열어 GEMINI_API_KEY=... 에 본인 key를 넣습니다 (없으면 그대로 둬도 됨)

# 4. 로컬 서버 실행 (static 파일 + /api/coco function)
npm run dev                   # = npx netlify dev
```

5. 브라우저에서 **http://localhost:8888** 을 엽니다.
   - Landing: http://localhost:8888/
   - Notebook: http://localhost:8888/notebook.html

> - Netlify 계정 로그인이나 `netlify link`는 **필요 없습니다**. `netlify dev`가 `.env`를 자동으로 읽습니다.
> - 처음 실행할 때 Netlify CLI가 "Edge Functions environment"(Deno)를 내려받느라 1~2분 걸릴 수 있습니다.
> - 로컬(localhost)에서는 Google Sheet로 방문/이벤트를 **보내지 않습니다** (실제 방문 데이터와 섞이지 않도록).
>   Sheet 연동까지 확인하려면 주소 뒤에 `?sheet` (방문·가입) 또는 `?tracktest` (이벤트)를 붙이세요.
> - (참고) `notebook.html`을 더블클릭해서 열어도 노트는 보이지만, 서버가 없으므로 Coco는 saved answer만 보여 줍니다.

### 잘 되는지 확인하기
- Notebook을 열면 Coco가 먼저 인사합니다 (key가 있으면 Gemini가 파일을 요약, 없으면 기본 인사).
- 오른쪽 아래 **3개의 데모 버튼**이 모두 답을 합니다.
- 두 번째 질문의 code card에서 **Approve & run** → 10~20초 후 box plot이 나옵니다 (처음엔 Pyodide 다운로드).

---

## 6. How to use

**데모 질문 3개** (Coco panel 아래 버튼, 또는 landing page의 미리보기 링크 `notebook.html?q=1|2|3`)

| # | 질문 | Coco가 하는 일 |
|---|---|---|
| 1 | *How do I decide if a sample is positive?* | CDC protocol의 판정 규칙을 출처와 함께 설명하고, **BU 규칙(N1 또는 N2 Ct < 40)과 CDC 규칙(모든 target 양성)의 차이**를 짚어 줍니다. |
| 2 | *Compare Ct values between symptomatic and asymptomatic people. Is the difference significant?* | box plot + **Mann-Whitney U test** (scipy) **code card**를 제안 → **Approve & run** → 브라우저에서 실제 CSV로 실행 → p-value를 쉬운 말로 설명. (결과: N1 중앙값 증상 있음 24.5 vs 없음 29.7, p = 8.0e-15; N2 24.4 vs 29.9, p = 5.7e-15) |
| 3 | *Add a results summary to my notebook.* | 실제 숫자로 쓴 요약을 **점선 lavender 제안 박스**로 보여 줌 → **Accept / Edit first / Reject**. Accept하면 "Added by Coco · approved by …" 라벨과 함께 노트에 들어갑니다. |

**후속 질문 예시**: *How well do N1 and N2 agree?* (scatter + Pearson/Spearman + linregress), *Does Ct differ by age group?* (age 그룹별 box plot + Kruskal-Wallis).

**Protein Discovery preview (coming soon)**: Coco panel의 4번째 버튼 🔒 또는 왼쪽 icon bar의 잠긴 아이콘. 미리 써 둔 예시입니다 (Gemini 호출 없음). Spike RBD **illustration**(예측 구조 아님) + N501Y 설명 + [RCSB 6M0J](https://www.rcsb.org/structure/6M0J) 링크 + "Notify me" (tab_final에 `request = protein`으로 저장).

**그 외 기능**
- 노트(Notes 탭)는 직접 자유롭게 편집할 수 있고 `localStorage`에 자동 저장됩니다.
- 본문 속 파일 chip(예: `protocol · step 7`)을 누르면 Data 탭에서 해당 부분을 엽니다.
- History 탭: 승인/저장/거절 기록.
- Coco panel 왼쪽 경계를 드래그하면 폭 조절, ⤢ 버튼으로 code/plot 크게 보기.

**`?presenter` (발표자 모드)**
- `notebook.html?presenter` 를 한 번 열면 그 브라우저는:
  - Coco 하루 10회 제한이 꺼지고,
  - 이벤트 로그를 보내지 않으며 (내 클릭이 통계에 섞이지 않음),
  - A/B 그룹과 상관없이 항상 Coco 인사를 봅니다.
- 끄려면 `?visitor` 를 붙여서 한 번 엽니다.

---

## 7. Environment variables

| 이름 | 필수 | 어디에 | 설명 |
|---|---|---|---|
| `GEMINI_API_KEY` | 선택 (없으면 saved answer만) | 로컬 `.env` / Netlify → Site configuration → Environment variables | Google AI Studio에서 발급한 Gemini API key. **서버(Netlify Function)에서만** 읽고, 브라우저 코드나 git에는 절대 넣지 않습니다. |

Model 이름은 `netlify/functions/coco/coco.mjs` 맨 위 `MODELS` 상수에서 바꿀 수 있습니다.

---

## 8. Google Sheets / Apps Script setup

> 사이트 실행에는 필요 없습니다. 방문·가입·이벤트 데이터를 **본인 Sheet**에 모으고 싶을 때만 하세요.

1. 새 Google Sheet를 만들고 탭 3개를 만듭니다. 1행은 header입니다.
   | 탭 이름 | 1행 header |
   |---|---|
   | `visitors` | `id` · `landingUrl` · `ip` · `referer` · `time_stamp` · `utm` · `device` |
   | `tab_final` | `id` · `email` · `advice` · `request` |
   | `events` | `setupEventsTab()`을 실행하면 자동 생성 |
2. Sheet 메뉴 **Extensions → Apps Script** 를 열고, `apps-script/` 폴더의 4개 파일을 같은 이름의 `.gs` 파일로 붙여 넣습니다.
3. `Code.gs`의 `SHEET_URL` 에 본인 Sheet 주소를 넣습니다.
4. 함수 목록에서 `setupEventsTab` 을 선택하고 **Run** (권한 허용).
5. **Deploy → New deployment → Web app**
   - Execute as: *Me*, Who has access: *Anyone* → Deploy → `/exec` URL 복사.
6. `/exec` URL을 두 곳에 붙여 넣습니다: `js/copilab.js`의 `ADDR_SCRIPT`, `js/track.js`의 `TRACK_URL`.
7. 이후 Apps Script 코드를 고치면 **Deploy → Manage deployments → ✏️ → New version** (URL이 바뀌지 않음).

**기록되는 데이터**
- `visitors`: 방문 1회 = 1행 (6글자 쿠키 ID, 기기, `?utm=` 채널)
- `tab_final`: early access 가입 (email, 의견)
- `events`: `landing_view`, `notebook_open`, `coco_chat`(데모 버튼 번호 또는 `typed`), `code_approved`, `notebook_accepted`, `file_open`, `tab_switch`, `time_on_page`, `cta_click`, `protein_preview`(`chip` / `sidebar`), `protein_notify` + A/B 그룹(`greet` / `quiet`)
- 사용자가 **입력한 질문 내용은 절대 기록하지 않습니다.**

---

## 9. XyZ hypothesis와 검정 재현 방법

XyZ 형식: **"At least X% of Y will Z."** 두 가설 모두 one-sample proportion의 **왼쪽 단측 검정**(H0: p = X, H1: p < X, α = 0.05)을 사용합니다.

| | 중간 (landing page) | 기말 (notebook) |
|---|---|---|
| 가설 | 방문자의 **10%** 이상이 early access에 가입한다 | notebook을 연 방문자의 **20%** 이상이 Coco가 제안한 code를 **승인하고 실행**한다 |
| n | 고유 방문자 수 (`visitors` + `tab_final`) | `notebook_open` 이벤트가 있는 고유 방문자 |
| x | 고유 가입자 수 (`tab_final`) | `code_approved` 이벤트가 있는 고유 방문자 |
| 파일 | `apps-script/xyz_dashboard.gs` → `xyz` 탭 | `apps-script/xyz_notebook_dashboard.gs` → `xyz_notebook` 탭 |

**검정 통계량**
- p̂ = x / n
- Z = (p̂ − X) / √( X(1−X) / n ),  p-value = Φ(Z)  (`NORM.S.DIST(Z, TRUE)`)
- 표본이 작으므로 **exact binomial p-value** `BINOM.DIST(x, n, X, TRUE)` 를 함께 계산하고, 기말 dashboard는 이것으로 판정합니다.
- p < 0.05 → H0 기각 → XyZ 가설 **기각** / p ≥ 0.05 → 기각 못함 → XyZ 가설 **지지**

**재현 방법**
1. 8번 setup을 마친 Sheet에 데이터가 쌓이게 합니다.
2. Apps Script 편집기에서 `buildDashboard` 를 한 번 **Run** → `exclude`, `xyz` 탭 생성.
   - `exclude` 탭 A열에 제외할 visitor ID(본인 테스트), B열에 본인 wifi IP를 적으면 자동으로 빠집니다.
3. `buildNotebookDashboard` 를 **Run** → `xyz_notebook` 탭 생성 (funnel, depth, 진입 버튼, 기기별 차트 포함).
4. 모든 값은 Sheet 수식이라 새 데이터가 들어오면 자동으로 갱신됩니다. X는 각 탭의 `B3` 셀에서 바꿀 수 있습니다.

**추가 실험: A/B test (Coco가 먼저 말하기)**
- `js/track.js`가 visitor ID로 방문자를 반반 나눕니다: `greet`(Coco가 먼저 인사) / `quiet`(인사 없음, 안내 문구만).
- `events` 탭의 `group` column으로 두 그룹의 `coco_chat` 비율을 비교할 수 있습니다.

---

## 10. Data sources & credits

- **Protocol**: U.S. CDC, *Real-Time RT-PCR Panel for Detection 2019-Novel Coronavirus: Instructions for Use* (Jan 2020), public domain.
  https://stacks.cdc.gov/view/cdc/84526 → `data/cdc_84526_DS1.pdf`, text는 `data/cdc_protocol.txt`
- **Data**: Klapperich et al., Boston University, *Data for Comparison of anterior nares CT values in asymptomatic and symptomatic individuals…*, figshare 2022, **CC BY 4.0**.
  https://figshare.com/articles/dataset/20134124 → `data/bu_ct_values.csv`
  (7개 column만 남김: `id, N1, N2, RP, symptoms, n_symptoms, age`. Ct 값은 수정하지 않았습니다. 양성 검사만 포함.)
- 관련 논문: PLOS ONE 2022 (PMC9278773)
- Landing page template: TemplateMo *Celadon* (https://templatemo.com/tm-633-celadon)
- Python in browser: Pyodide (https://pyodide.org)
- Coco 캐릭터 이미지: 팀 자체 제작

`data/`를 바꾼 경우 `python3 tools/make_sample_js.py` (또는 `npm run sample-data`)로 생성 파일을 다시 만듭니다.

---

## 11. Limitations

- **데모 실험 1개만** 동작합니다 (SARS-CoV-2 RT-qPCR). 파일 업로드는 아직 없습니다 ("coming soon").
- **R code는 실행되지 않습니다** (Python만 Pyodide로 실행). Protein Discovery(구조 예측)는 아직 없고, 미리 써 둔 preview만 있습니다.
- Gemini **free tier**라서 가끔 느리거나(10초 이상) quota가 찰 수 있습니다. 이때 데모 질문 3개는 saved answer로, 직접 입력한 질문은 "Coco is resting" 안내로 처리됩니다.
- 방문자당 **하루 10회**까지 live Coco를 사용할 수 있습니다 (`?presenter`로 해제).
- 사용자 계정이 없고 노트는 **각 브라우저의 localStorage**에만 저장됩니다 (다른 기기와 공유 안 됨).
- BU 데이터는 **양성 검사만** 있어서 control이나 plate run 단위 분석은 할 수 없습니다.
- LLM 답변은 틀릴 수 있습니다. 그래서 Coco는 출처를 표시하고, code와 노트 수정은 항상 사용자의 승인을 받습니다. 의료적 조언이 아닙니다.
- Analytics는 쿠키 ID 기반이라 같은 사람이 다른 기기/브라우저로 오면 다른 방문자로 셉니다.
