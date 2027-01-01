# 셔벗 리치

가상 플레이어 셋과 두는 1인용 리치마작 게임입니다. 설치할 것 없이 `index.html`을 브라우저로 열면 됩니다. 그림과 소리는 모두 코드로 만듭니다.

- `js/engine.js` 규칙, 점수, 국 진행
- `js/ai.js` 가상 플레이어의 판단
- `js/sound.js` 패 부딪힘, 34종 고유음, 화료 효과음 합성
- `js/kits.js` 차분한 소리 네 벌. 게임은 나무결을 쓴다
- `js/faces.js` 리치 과일 색과 패 그림
- `js/stage.js` 1인칭 WebGL2 입체 화면(그림자, 반사, 카메라)
- `js/main.js` 화면, 연출, 조작
- `js/tutor.js` 마작 배우기(수업과 연습 두 판)
- `js/coach.js` 초보자 가이드(추천하는 수와 이유)
- `js/score.js` 오프라인 마작용 점수 계산기와 점수판
- `js/terms.js` 결과 창에 나오는 점수 단계와 역의 뜻

## 마작 사진 점수 계산 (`photo/`)

이긴 손패 사진에서 패를 읽어 점수를 알려 주는 별도 페이지입니다. 게임의 `js/engine.js`와 `js/faces.js`를 함께 씁니다. 사진은 claude.ai 아티팩트로 열었을 때 보는 사람의 Claude가 읽고, 그냥 파일로 열면 패를 직접 넣는 계산기로만 동작합니다.

- `photo/core.js` 점수 계산, 사진 읽기 지시문, 답 해석
- `photo/app.js` 화면과 조작

아티팩트로 올릴 때는 `index.html`의 `../js/`를 `js/`로 바꾸고 `sample` 권한에 `images: true`를 줍니다.

## 점검

```
npm test                 # 규칙 단위 검사, 자동 대국, 소리 검사
node tools/audio.js      # 44.1/48/96kHz 장치에서 소리가 나는지 (Playwright)
node tools/click.js      # 마우스와 터치로 손패를 버릴 수 있는지
node tools/tutor.js      # 튜토리얼을 처음부터 끝까지 눌러 보기
node tools/coach.js      # 가이드의 추천을 실제로 눌러 가며 두기
node tools/score.js      # 점수 계산기를 실제로 눌러 보기
node tools/photo.js        # 사진 점수 계산기를 실제로 눌러 보기 (Claude의 답은 흉내)
node tools/result.js     # 결과 창을 화면 크기별로 찍기
node tools/people.js <사진 폴더> <찍을 폴더>   # 가상 사용자 10명이 사진 점수 계산기를 써 보기
node tools/kits.js       # 소리 시안(sounds.html)을 모두 눌러 보고 크기를 비교
node tools/scene.js      # 후반 장면을 여러 화면 크기로 찍기
node tools/play.js d 1400 850 50   # 브라우저에서 자동으로 두며 화면 찍기 (Playwright)
```

화면의 글자를 바꾸면 `python3 tools/fonts.py`로 글꼴을 다시 만듭니다. 글꼴(Zen Maru Gothic, Jua, IBM Plex Sans KR)은 SIL Open Font License 1.1입니다.
