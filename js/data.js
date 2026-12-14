/* =========================================================================
 * 착귀갑사-연  js/data.js
 * 기초 데이터 (조선 10도·마을 이름·스킬 DB·퀘스트·도감 원본)
 *
 * 무빌드 클래식 스크립트 — import/export 금지. index.html 이 이 순서대로 불러오며
 * 모든 전역 변수·함수는 다른 js 파일과 그대로 공유된다. 자세한 규칙은 SPEC.md.
 * 원본 v63.4 단일 HTML을 기능 변경 없이 잘라 옮긴 파일이다.
 * ========================================================================= */

/* --- 이 파일이 선언하는 전역 (23개) ---
   pickRandom, JOSEON_DOS, TOWN_QUEST_GIVERS, TOWN_SMITH_NAMES, TOWN_MEDIC_NAMES, TOWN_MASTER_NAMES
   TOWN_JUMO_NAMES, TOWN_KID_NAMES, TOWN_GUARD_NAMES, townSlot, getTownNpcNames, currentTownIdx
   buildFirstTimeScenario, SEAL_PASSIVE_POOL, SKILL_DB, progress, getShadowQuestState, SHADOW_MISSIONS
   getShadowMissionSpec, questKey, getDoQuestState, questDefFor, getSkillLevel
   ------------------------------------ */
    function pickRandom(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }

    // =========================================================================
    // [조선 10도(道) + 각 도별 거점 마을 + 1~9 마을 + 10막 명산 대보스 & 퀘스트 서사]
    // =========================================================================
    const JOSEON_DOS = [
      {
        id: "jeolla", name: "전라도", mx: 0.28, my: 0.76,
        townName: "전주·남원 거점 주막마을",
        peakMountain: "지리산 (1,915m)", bossTitle: "타락한 지리산 산령·대창귀",
        questGiver: "이장 만석", questTitle: "지리산 들짐승 이상 소동",
        questDesc: "밤마다 산자락에서 사나운 짐승 울음이 들리고 가축과 사람이 자취를 감춘다오. 관아에서 내려오신 착호갑사 나리들이 원인을 잡아주시오!",
        proofItem: "관아 보급 호랑이 발톱",
        questGoal: 5,
        reward: { yeop: 120, jade: 2, silver: 0, gold: 0, label: "엽전 120 + 옥반지 2" },
        villages: ["고도리", "천담마을", "장재동", "무릉마을", "원구억마을", "승촌리", "압촌리", "복산리", "장구목", "지리산 뱀사골·중산리",
          "지리산 천왕봉"],
        villageNotes: [
          "들판 어귀의 첫 흉터", "물안개 낀 강변 소(沼)", "폐가가 늘어선 옛 부자 골목", "바위 협곡 사이의 산골", "원혼의 울음이 스민 산자락",
          "밀수패가 드나들던 강나루", "갯바람과 논밭이 맞닿은 변두리", "산등성이가 얽힌 요충지", "지리산으로 오르는 좁은 고갯길", "지리산 자락의 거대한 결계 중심",
          "구름 위 돌계단 마당, 정상 제단으로 오르는 마지막 산길"
        ]
      },
      {
        id: "gyeongsang", name: "경상도", mx: 0.68, my: 0.72,
        townName: "안동·경주 거점 저잣거리",
        peakMountain: "가야산·가지산", bossTitle: "가야산 흑법사·철갑 귀왕",
        questGiver: "서당 훈장 도암", questTitle: "가야산 식인 맹수 소동",
        questDesc: "요즘 장터 밖으로 나간 이들이 홀린 듯 실종되거나 미쳐 날뛰오. 틀림없이 산짐승 소행일 테니 착호갑사 나리들이 정리해 주시오!",
        proofItem: "관아 보급 맹수 송곳니",
        questGoal: 6,
        reward: { yeop: 160, jade: 2, silver: 1, gold: 0, label: "엽전 160 + 옥반지 2 + 은화 1" },
        villages: ["하회마을", "양동마을", "남사예담촌", "안계마을", "도산서원터", "가은골", "청암마을", "반구대골", "진주성밖", "가야산 해인골(치인리)"],
        villageNotes: [
          "강물이 휘감아 도는 탈춤 고을", "기와집 담장이 이어진 양반촌", "이끼 낀 돌담길 마을", "들판 한가운데의 역참", "먹향 대신 주술 연기가 번진 서원터",
          "깊은 산골 탄광 어귀", "푸른 바위 절벽 아래 마을", "고대 암각화가 새겨진 계곡", "성벽 바깥의 험준한 나루터", "가야산 깊은 골짜기의 본진"
        ]
      },
      {
        id: "chungcheong", name: "충청도", mx: 0.36, my: 0.56,
        townName: "공주·충주 거점 나루마을",
        peakMountain: "계룡산·속리산", bossTitle: "계룡산 주술교주·천왕 어둑시니",
        questGiver: "사공 덕배", questTitle: "계룡산 나루터 야수 출몰",
        questDesc: "안개 낀 나루터마다 정체 모를 짐승 그림자가 어른거려 뱃사람들이 두려워하오. 착호갑사 나리들께서 쫓아내 주시오!",
        proofItem: "관아 보급 검은 호피 조각",
        questGoal: 6,
        reward: { yeop: 200, jade: 3, silver: 1, gold: 0, label: "엽전 200 + 옥반지 3 + 은화 1" },
        villages: ["외암리", "솔뫼마을", "고씨동굴골", "덕산마을", "회인마을", "목계나루", "연기마을", "금산인삼골", "공주산성밑", "계룡산 갑사골(중장리)"],
        villageNotes: [
          "초가와 돌담이 얽힌 옛 마을", "소나무 숲이 우거진 언덕", "서늘한 석회 동굴 어귀", "온천 김이 피어오르는 골짜기", "산세에 둘러싸인 고요한 고을",
          "남한강 뱃사람들이 모이던 나루", "안개가 자욱한 강변 마을", "약초와 인삼 향이 배어 있던 산골", "옛 백제 산성 아래 길목", "계룡산 주술 교단의 제단"
        ]
      },
      {
        id: "gangwon", name: "강원도", mx: 0.66, my: 0.42,
        townName: "원주·강릉 거점 관동마을",
        peakMountain: "설악산·태백산", bossTitle: "태백산 천제단 주술왕·백호 악령",
        questGiver: "산지기 우직", questTitle: "태백산 산군 소동 조사",
        questDesc: "당골마을 어귀에서 한밤중에 짐승 떼 우는 소리가 끊이질 않소. 산지기 말로는 굶주린 호랑이 떼라던데, 한번 살펴봐 주시오!",
        proofItem: "관아 보급 백호 갈기 털",
        questGoal: 7,
        reward: { yeop: 250, jade: 3, silver: 2, gold: 0, label: "엽전 250 + 옥반지 3 + 은화 2" },
        villages: ["오죽헌마을", "강릉초당골", "평창봉평마을", "정선아우라지", "인제원대리", "고성거진포", "속초청호골", "영월청령포", "춘천소양강변", "태백산 당골마을"],
        villageNotes: [
          "검은 대나무 숲이 흔들리는 마을", "바닷바람과 솔향이 섞인 고을", "메밀밭 너머 산길이 이어진 곳", "두 물줄기가 합쳐지는 나루터", "자작나무 숲이 빽빽한 산중",
          "거친 동해 파도가 치는 포구", "갯마을 골목이 미로처럼 얽힌 곳", "강물에 고립된 외딴 섬 같은 땅", "호수 안개가 짙게 깔린 강변", "태백산 천제단 아래 성소"
        ]
      },
      {
        id: "gyeonggi", name: "경기도", mx: 0.42, my: 0.38,
        townName: "한양 남대문 밖 거점 저자",
        peakMountain: "북한산(삼각산 백운대)", bossTitle: "삼각산 궁중내통·흑의 대도사",
        questGiver: "포도청 별감 윤석", questTitle: "삼각산 일대 맹수 출몰",
        questDesc: "도성 바깥 길목에 사나운 들짐승이 숨어들어 행인들이 크게 다쳤소. 조정에서 착호갑사를 보냈으니 조용히 수습해 주시오!",
        proofItem: "관아 보급 붉은 호랑이 발톱",
        questGoal: 7,
        reward: { yeop: 300, jade: 4, silver: 2, gold: 1, label: "엽전 300 + 옥반지 4 + 은화 2 + 금화 1" },
        villages: ["화성행궁골", "남한산성마을", "파주헤이리골", "양평두물머리", "여주신륵사골", "이천도예마을", "가평자라골", "용인민속골", "안성맞춤골", "삼각산 북한동(백운대밑)"],
        villageNotes: [
          "거대한 성곽 아래 정조의 행궁터", "험준한 산성 성벽을 따라 이어진 길", "임진강 바람이 불어오는 북쪽 길목", "남한강과 북한강이 만나는 물길", "강변 사찰 아래 고요한 마을",
          "가마터 연기가 피어오르던 도자기 고을", "강물과 산자락이 맞닿은 휴양지", "초가와 기와가 뒤섞인 장터", "유기그릇 장인들이 모이던 역참", "한양을 내려다보는 삼각산 최고봉 아래"
        ]
      },
      {
        id: "hwanghae", name: "황해도", mx: 0.24, my: 0.36,
        townName: "해주·사리원 거점 서해마을",
        peakMountain: "구월산(사왕봉)", bossTitle: "구월산 사왕봉 원혼군주",
        questGiver: "해상 상단주 장복", questTitle: "구월산 상단 습격 짐승 퇴치",
        questDesc: "포구로 내려오는 짐수레마다 괴이한 짐승 발자국만 남고 짐이 사라지오. 착호갑사 나리들이 맹수를 잡아 주셔야 상단이 산다오!",
        proofItem: "관아 보급 야수 가죽",
        questGoal: 7,
        reward: { yeop: 340, jade: 4, silver: 2, gold: 1, label: "엽전 340 + 옥반지 4 + 은화 2 + 금화 1" },
        villages: ["해주부영골", "신천온천골", "재령평야마을", "옹진포구", "사리원나루", "장연바닷가", "은율마을", "봉산고개", "황주성터", "구월산 패엽사골"],
        villageNotes: [
          "서해 관아의 깃발이 펄럭이던 고을", "뜨거운 온천수가 솟던 골짜기", "끝없이 펼쳐진 황금빛 평야", "서해 갯벌과 맞닿은 포구", "물자가 모이던 큰 나루터",
          "바닷바람이 매서운 해안 마을", "구월산 자락으로 향하는 길목", "탈춤과 장터로 붐비던 고갯길", "오래된 읍성 성벽이 남은 터", "구월산 사왕봉 아래 깊은 산사터"
        ]
      },
      {
        id: "pyeongan_nam", name: "평안남도", mx: 0.25, my: 0.22,
        townName: "평양 대동문 밖 거점 장터",
        peakMountain: "묘향산(비로봉)", bossTitle: "묘향산 비로봉 요괴대제",
        questGiver: "노승 혜명", questTitle: "묘향산 산사 짐승 소동",
        questDesc: "절 아랫마을에 까닭 모를 흉흉한 소문이 돌고 짐승들이 날뛰어 승려들도 내려오질 못하오. 나리들께서 길목을 정리해 주시오.",
        proofItem: "관아 보급 큰 곰 발톱",
        questGoal: 8,
        reward: { yeop: 400, jade: 5, silver: 3, gold: 1, label: "엽전 400 + 옥반지 5 + 은화 3 + 금화 1" },
        villages: ["성천강변마을", "순천골", "덕천산골", "안주성밖", "용강포구", "강서고분골", "진남포나루", "대동강나루", "평양성남문밖", "묘향산 보현골(향산리)"],
        villageNotes: [
          "절경으로 이름 높던 강변 누각 아래", "북쪽으로 향하는 거친 산길", "깊은 협곡 사이 자리 잡은 산골", "청천강을 지키는 요새 성밖", "서해로 나가는 바닷길 어귀",
          "고구려 옛 무덤들이 잠든 언덕", "큰 배들이 정박하던 포구", "대동강 물결이 소용돌이치는 나루", "평양성 거대한 성문 바깥 저자", "묘향산 비로봉 아래 웅장한 골짜기"
        ]
      },
      {
        id: "pyeongan_buk", name: "평안북도", mx: 0.22, my: 0.10,
        townName: "의주·정주 거점 국경마을",
        peakMountain: "낭림산·서북령", bossTitle: "낭림산 국경주술사·흑룡 이무기",
        questGiver: "국경 수비장 강철", questTitle: "낭림산 국경 맹수 경계",
        questDesc: "국경 초소 주변에 흉폭한 들짐승 무리가 몰려들어 순찰병들이 잇달아 쓰러지오. 착호갑사가 나서 주시오!",
        proofItem: "관아 보급 설표 가죽",
        questGoal: 8,
        reward: { yeop: 450, jade: 5, silver: 3, gold: 2, label: "엽전 450 + 옥반지 5 + 은화 3 + 금화 2" },
        villages: ["의주관문마을", "선천골", "정주마을", "영변약산골", "구성성밖", "삭주국경골", "초산강변", "벽동고개", "운산골", "낭림산 전천골"],
        villageNotes: [
          "압록강 너머를 마주한 국경 관문", "북방 상인들이 오가던 길목", "거친 바람이 부는 관서 평야", "진달래 붉게 피던 약산 기슭", "북방 방어의 요충지 성벽 아래",
          "강 건너 적의 첩자들이 숨어든 골짜기", "압록강 상류의 거친 물길", "눈바람이 몰아치는 험한 고개", "금광과 산맥이 맞닿은 험지", "낭림산맥 깊은 곳의 주술 요새"
        ]
      },
      {
        id: "hamgyeong_nam", name: "함경남도", mx: 0.56, my: 0.22,
        townName: "함흥·북청 거점 동북마을",
        peakMountain: "관모봉·부전령", bossTitle: "부전령 설산악귀·빙결 주술장",
        questGiver: "고원 안내인 설화", questTitle: "부전령 설산 야수 토벌",
        questDesc: "눈보라가 칠 때마다 산 아래 마을 사람들이 헛것을 보며 쓰러지오. 추위 속 맹수 소행일 테니 어서 막아 주시오!",
        proofItem: "관아 보급 설호 발톱",
        questGoal: 8,
        reward: { yeop: 500, jade: 6, silver: 4, gold: 2, label: "엽전 500 + 옥반지 6 + 은화 4 + 금화 2" },
        villages: ["함흥본궁골", "북청사자골", "단천마을", "정평들판", "영흥만포구", "홍원바닷가", "신흥산골", "장진호골", "문천나루", "부전령 한대리"],
        villageNotes: [
          "왕실의 옛 터전이 남은 고을", "사자탈놀이가 전해지던 기개 높은 마을", "은과 광물이 나던 산골", "동해안으로 트인 넓은 들판", "잔잔한 만을 끼고 있는 포구",
          "차가운 동해 파도가 부서지는 해안", "개마고원으로 오르는 가파른 산골", "살을 에는 한기가 감도는 호숫가", "동북 관문의 나루터", "부전령 만년설 아래 얼어붙은 고원"
        ]
      },
      {
        id: "hamgyeong_buk", name: "함경북도", mx: 0.76, my: 0.12,
        townName: "회령·경흥 거점 변방마을",
        peakMountain: "백두산 (2,744m · 천지)", bossTitle: "백두산 천지 흑막수장·태고 산신악령",
        questGiver: "백두 수호노인 청산", questTitle: "백두산 자락 이상 현상 수습",
        questDesc: "천지 아래 고을에 온통 검은 안개가 끼고 짐승 울음소리가 하늘을 찌르오. 착호갑사 나리들이 마지막까지 지켜 주시오!",
        proofItem: "관아 보급 산군 발톱",
        questGoal: 9,
        reward: { yeop: 700, jade: 8, silver: 5, gold: 3, label: "엽전 700 + 옥반지 8 + 은화 5 + 금화 3" },
        villages: ["경흥두만골", "회령고을", "온성관문", "종성마을", "길주산골", "명천바닷가", "성진포구", "부령계곡", "무산고원", "백두산 천지밑·삼지연골"],
        villageNotes: [
          "두만강 끝자락의 최북단 관문", "국경 교역이 이루어지던 성곽 고을", "북방 오랑캐와 맞서던 최전선", "강바람이 매서운 변방 마을", "백두대간 북쪽 줄기가 뻗은 산골",
          "기암절벽이 바다와 맞닿은 해안", "동북 끝의 거친 포구", "깊은 원시림이 우거진 계곡", "광활한 고원 지대의 마지막 마을", "모든 원한과 삼국 주술의 근원지, 백두산 천지 아래"
        ]
      }
    ];

    // =========================================================================
    // [v23] 마을 30곳 고유 NPC 이름 — 도(道) 10 × 마을 3 = 30 슬롯에 겹치지 않게 배정
    // =========================================================================
    const TOWN_QUEST_GIVERS = [
      "이장 만석", "촌장 순길", "좌수 칠성",
      "서당 훈장 도암", "포수 삼식", "객주 태산",
      "사공 덕배", "약방 주인 만복", "향교 교수 정암",
      "산지기 우직", "산삼꾼 보천", "봉화군관 태식",
      "포도청 별감 윤석", "저잣거리 행수 광태", "공방 주인 연옥",
      "해상 상단주 장복", "염전 감독 필주", "옹기장 성보",
      "노승 혜명", "대동강 뱃사공 순돌", "평양 객주 응수",
      "국경 수비장 강철", "역참 찰방 명길", "국경 촌장 두만",
      "고원 안내인 설화", "북청 사자굿 마당쇠 무열", "단천 광산 감관 석현",
      "백두 수호노인 청산", "회령 관문장 태윤", "천지 아래 산지기 혜운"
    ];
    const TOWN_SMITH_NAMES = [
      "철산", "거칠", "우석", "돌쇠", "쇠복", "대포", "곤이", "마두", "탄이", "쇠돌",
      "화백", "두쇠", "못개", "불곰", "달수", "숫돌", "담철", "북쇠", "쇠랑", "검불",
      "흑두", "부리", "청동", "광쇠", "야철", "만철", "풀무", "노야", "뭉치", "쇠근"
    ];
    const TOWN_MEDIC_NAMES = [
      "소연", "연화", "소담", "청아", "해인", "단비", "옥련", "매향", "초롱", "아리",
      "설매", "난향", "보라", "은하", "자은", "명월", "채운", "홍련", "연실", "순임",
      "금옥", "약란", "행화", "비취", "초임", "도화", "사랑", "백합", "청솔", "향단"
    ];
    const TOWN_MASTER_NAMES = [
      "백운", "진산", "청풍", "무영", "태허", "설강", "흑운", "소하", "무진", "적송",
      "한백", "귀천", "낭월", "철웅", "봉학", "운학", "정허", "무겸", "창해", "산월",
      "혁산", "동리", "자하", "벽천", "고산", "연운", "무한", "선우", "태을", "청허"
    ];
    const TOWN_JUMO_NAMES = [
      "월향", "점순", "막덕", "곤지", "소춘", "애랑", "분이", "옥분", "난이", "순덕",
      "금순", "말순", "덕분", "월매", "연분", "백년", "삼월", "두레", "자분", "홍이",
      "명자", "복순", "칠분", "은분", "앵무", "소월", "옥단", "순매", "매월", "노을"
    ];
    const TOWN_KID_NAMES = [
      "돌개", "순이", "쇠똥", "옥이", "막내", "덕구", "복수", "갑이", "봉이", "삼순",
      "두리", "개암", "솔이", "물레", "조이", "참새", "방울", "까치", "단추", "재비",
      "콩이", "엽전", "자두", "호두", "밤이", "감이", "잣이", "꽃분", "똘똘이", "꼬마"
    ];
    const TOWN_GUARD_NAMES = [
      "말복", "억쇠", "봉수", "두칠", "삼봉", "막동", "석이", "병술", "창복", "덕산",
      "용이", "갑술", "천보", "팔복", "두식", "삼돌", "억만", "노들", "철갑", "오복",
      "정배", "수철", "만술", "돌이", "개똥", "중길", "상돌", "복동", "종칠", "홍술",
      "명돌", "학수", "봉출", "말술", "경복", "경술", "창술", "봉칠", "만돌", "억술",
      "노복", "상칠", "철술", "덕칠", "복술", "두봉", "삼술", "복칠", "순칠", "정술",
      "창돌", "학칠", "철봉", "돌복", "봉술", "만칠", "억돌", "경칠", "술이", "노술"
    ];
    function townSlot(doIdx, townIdx) {
      return (((doIdx % 10) * 3) + (townIdx % 3) + 30) % 30;
    }
    // 한 마을의 의뢰인·대장장이·의녀·사부·포졸·주모·아이 이름을 한 번에 돌려준다
    function getTownNpcNames(doIdx, townIdx) {
      const i = townSlot(doIdx, townIdx);
      return {
        slot: i,
        quest: TOWN_QUEST_GIVERS[i],
        smith: `대장장이 ${TOWN_SMITH_NAMES[i]}`,
        medic: `의녀 ${TOWN_MEDIC_NAMES[i]}`,
        master: `무공 사부 ${TOWN_MASTER_NAMES[i]}`,
        guard1: `포졸 ${TOWN_GUARD_NAMES[(i * 2) % 60]}`,
        guard2: `포졸 ${TOWN_GUARD_NAMES[(i * 2 + 1) % 60]}`,
        jumo: `주막 주모 ${TOWN_JUMO_NAMES[i]}`,
        kid: `마을 아이 ${TOWN_KID_NAMES[i]}`
      };
    }
    // 지금 서 있는 곳(마을/필드)에 해당하는 마을 슬롯
    function currentTownIdx() {
      return state.zoneType === "town" ? (state.stageIndex % 3) : getBelongingTownIdx(state.stageIndex);
    }

    // =========================================================================
    // [전체 서사 구상 — 최초 진입 1회 시나리오 & 직전 구역 회상 티키타카]
    // =========================================================================
    function buildFirstTimeScenario(doIdx, zoneType, stageIdx, prevPlace) {
      const d = JOSEON_DOS[doIdx];
      const vName = d.villages[stageIdx];
      const vNote = d.villageNotes[stageIdx];
      const isBoss = zoneType === "stage" && stageIdx === 9;

      // [v45] 구역을 만들 때 이미 세운 봉인석·구출 이벤트를 여기서 지우지 않는다
      //   (최초 진입 필드에서 구출 이벤트가 사라지던 버그)
      if (zoneType === "town") {
        const tNames = getTownNpcNames(doIdx, stageIdx % 3);
        if (doIdx === 0 && !prevPlace) {
          return [
            { speaker: "새령", cls: "saeryeong", text: "잠깐, 저 산신 호랑이가 아까부터 너만 보고 으르렁거리던데... 대체 너한테 뭐래? 무슨 큰일이라도 난 거야?" },
            { speaker: "강찬", cls: "", text: "결계가 무너졌다 하오. 조선 변두리에서 불길한 탁기가 번져 산 아래 고을마다 원혼이 들끓고 있다오..." },
            { speaker: "새령", cls: "saeryeong", text: "그게 정말이야? 좋아, 목표는 딱 정해졌네! 네 누명도 풀 겸 우선 전라도부터 싹 정리하고, 조선 10도 명산 결계까지 하나씩 되살려 보자고!" },
            { speaker: "강찬", cls: "", text: "조정에선 백성을 안심시키려 호랑이 소행이라 덮고 착호갑사를 보냈더군. 고을 백성들에겐 끝까지 짐승 소동인 양 해야겠지?" },
            { speaker: "새령", cls: "saeryeong", text: "당연하지, 쉿! 일단 이장 영감님 얘기부터 들어보고, 사냥터 길목에 숨어 있는 '그림자 전령'한테 진짜 밀명 챙기자!" },
            { speaker: tNames.quest, cls: "npc", text: "아이고, 관아에서 보내신 착호갑사 나리들이시오? 밤마다 사나운 짐승 울음이 끊이질 않아 마을이 뒤숭숭하오. 이 폐허가 된 마을도 이제 사람 살 곳이 못 되었구려..." }
          ];
        }
        if (doIdx === 2) {
          return [
            { speaker: "새령", cls: "saeryeong", text: `아까 [${prevPlace}]에서 주운 주술서 봤어? 이거 3국 술법이 이상하게 꼬여 있네... 누가 뒤에서 몰래 장난질 치는 냄새가 나는데?` },
            { speaker: "강찬", cls: "", text: `단순한 실험 사고가 아니라 더 어두운 손길이 뻗어 있다는 뜻이오? [${d.name} ${d.townName}]에서 단서를 더 캐보겠소.` }
          ];
        }
        if (doIdx === 4) {
          return [
            { speaker: "그림자 전령", cls: "npc", text: "[긴급 밀명] 단장님! 변두리에서 번진 탁기가 마침내 한양 코앞까지 닿아 궁이 위험하오! 허나 도성으로 가는 길목마다 놈들이 막아서고 있소!" },
            { speaker: "새령", cls: "saeryeong", text: "아무리 급해도 지방에서 한양까지 단숨에 날아갈 순 없잖아? 여기 남대문 밖 길목부터 싹 밀어버리고 숨도 안 돌리고 달려가자!" },
            { speaker: "강찬", cls: "", text: "한 시가 급하오! 삼각산과 궁으로 향하는 관문들을 모조리 뚫고 들어갑시다!" }
          ];
        }
        if (doIdx === 6) {
          return [
            { speaker: "새령", cls: "saeryeong", text: `어라, 삼국 비밀 집단 놈들 꼴 좀 봐. 지들이 벌인 탁기에 겁먹어서 벌벌 떨고 있잖아? 이거 진짜 뒤에 딴 놈이 있는 거 아냐?` },
            { speaker: "강찬", cls: "", text: `분명 그 판에 끌려온 주술사 중 누군가가 비급을 삼키고 판을 뒤집은 것이오. [${d.name} ${d.townName}]에서 그 정체를 쫓겠소.` }
          ];
        }
        if (doIdx >= 8) {
          return [
            { speaker: "새령", cls: "saeryeong", text: `결국 꼬리 밟혔네! 조선계 명나라 무당 '이한'—그 자가 옛 궁중 모함 한풀이한다고 삼국 비급을 통째로 삼키고 일부러 탁기를 터뜨린 거였어!` },
            { speaker: "강찬", cls: "", text: `나와 똑같은 궁중 모함의 상처를 품고도, 놈은 조선 붕괴와 비밀 집단 지배라는 괴물의 길을 택했구려. [${d.name} ${d.townName}]에서 정비하고 ${d.peakMountain}으로 끝을 보러 갑시다.` }
          ];
        }
        return [
          { speaker: "새령", cls: "saeryeong", text: `휴, [${prevPlace}] 지나서 드디어 [${d.name} ${d.townName}] 도착! 여기도 틀림없이 그 놈들 흔적이 남아 있을 거야. 잠깐 숨 돌리고 훑어보자.` },
          { speaker: "강찬", cls: "", text: `알겠소. 이 도의 ${d.peakMountain}까지 이어지는 길목의 정황을 살피고 숨을 고릅시다.` }
        ];
      }

      if (isBoss) {
        if (doIdx === 4) {
          return [
            { speaker: "새령", cls: "saeryeong", text: `숨도 안 쉬고 뛰어왔는데... 한 발 늦었네. [${vName}] 너머 궁궐이 이미 시커먼 탁기에 통째로 먹혀버렸어!` },
            { speaker: "이한", cls: "npc", text: "늦었구나, 그림자무사 단장과 반역자의 아들. 조선·왜·명나라 비밀 집단 놈들도 결국 내 발밑에 무릎 꿇었지. 궁중 모함으로 모든 걸 잃은 내 분노를 이 궁궐에 새겨주마!" },
            { speaker: "강찬", cls: "", text: "저 자가 삼국 세력을 밟고 올라선 무당 '이한'...! 나와 같은 궁중 모함의 상처를 품고도 궁을 탁기로 뒤덮다니!" },
            { speaker: "새령", cls: "saeryeong", text: "근데 기죽지 마! 실은 출발 전에 비밀서고에서 네 친척분이 숨겨둔 결백 증거, 내가 벌써 챙겨뒀거든? 저 놈부터 베고 이한 잡으러 가자!" }
          ];
        }
        if (doIdx === JOSEON_DOS.length - 1) {
          return [
            { speaker: "새령", cls: "saeryeong", text: `진짜 다 왔네, [${vName}]! 이한이 긁어모은 독한 탁기가 전부 ${d.peakMountain} 자락에 뭉쳐 있어. 오늘로 끝장내자고.` },
            { speaker: "강찬", cls: "", text: "같은 모함의 상처를 입었어도, 소생은 지킬 사람과 함께 걷는 길을 택했소. 이 대보스와 이한의 야욕을 끝내면 결계도 내 누명도 모두 제자리를 찾을 것이오." },
            { speaker: "새령", cls: "saeryeong", text: `에이, 그 지킬 사람에 나도 슬쩍 끼워주는 거지? 내가 [${d.bossTitle}] 등짝 찔러줄 테니까 정면은 네가 날려버려!` }
          ];
        }
        return [
          { speaker: "새령", cls: "saeryeong", text: `어쭈, [${prevPlace}] 지날 때부터 바람이 차갑다 했더니... 흩어졌던 탁기가 죄다 이 큰 산으로 빨려 들어오고 있네?` },
          { speaker: "강찬", cls: "", text: `[${prevPlace}]의 흉터는 그저 전조였군. 이곳 [${vName}]—${d.peakMountain} 자락에 [${d.bossTitle}]이 버티고 있다.` },
          { speaker: "새령", cls: "saeryeong", text: `내 쌍검이랑 비녀가 신나서 울어대는 거 들려? 내가 등 뒤 빈틈 싹 찢어놓을 테니 나리는 정면이나 시원하게 부숴버려!` }
        ];
      }

      const introLine = prevPlace
        ? `[${prevPlace}]을(를) 지나 [${vName}](${vNote})에 들어섰소. 이곳 역시 탁기의 그림자가 짙구려.`
        : `[${d.name} ${vName}](${vNote})에 발을 들였소. 산 아래 고을마다 기운이 심상치 않소.`;

      if (doIdx <= 2) {
        const banterEarly = [
          [
            { speaker: "강찬", cls: "", text: introLine },
            { speaker: "새령", cls: "saeryeong", text: `에이, 또 그렇게 인상 팍 쓰고 걷네? [${vName}] 요괴들 싹 정리하고 맛있는 거나 먹으러 가자고!` }
          ],
          [
            { speaker: "새령", cls: "saeryeong", text: `[${vName}] 공기 좀 봐, 완전 꿉꿉해. 나리, 검은 안 녹슬었지?` },
            { speaker: "강찬", cls: "", text: "그대의 비녀보다야 날이 서 있소. 잡담 말고 앞을 살피시오." }
          ]
        ];
        return banterEarly[(doIdx + stageIdx) % banterEarly.length];
      }
      if (doIdx <= 5) {
        const banterMid = [
          [
            { speaker: "강찬", cls: "", text: introLine },
            { speaker: "새령", cls: "saeryeong", text: `근데 강찬... 아까부터 계속 내 쪽으로 날아오는 공격 먼저 막아주더라? 설마 나 신경 쓰이는 거야?` },
            { speaker: "강찬", cls: "", text: "무, 무슨 망발을... 그저 전열이 무너지지 않게 한 것뿐이오!" }
          ],
          [
            { speaker: "새령", cls: "saeryeong", text: `[${vName}] 길목이 꽤 험하네. 나리, 손 시리면 잠깐 쉬었다 갈까?` },
            { speaker: "강찬", cls: "", text: "검을 쥔 손은 식지 않소. ...허나 그대가 춥다면 잠시 멈춰도 좋소." }
          ]
        ];
        return banterMid[(doIdx + stageIdx) % banterMid.length];
      }
      const banterLate = [
        [
          { speaker: "강찬", cls: "", text: `${introLine} 그대가 곁에 있으니 이 지독한 탁기도 두렵지 않구려.` },
          { speaker: "새령", cls: "saeryeong", text: "어머, 요즘 멘트 수위가 장난 아닌데? 나 심장 떨리면 책임질 거야, 나리?" }
        ],
        [
          { speaker: "새령", cls: "saeryeong", text: `[${vName}]까지 오느라 고생 많았어, 강찬. 다 끝나면... 우리 한양 가서 조용히 차 한잔 할래?` },
          { speaker: "강찬", cls: "", text: "차 한잔이 아니라 평생이라도 그대와 마주 앉겠소. 먼저 이 어둠을 베고 나서." }
        ]
      ];
      return banterLate[(doIdx + stageIdx) % banterLate.length];
    }

    // =========================================================================
    // [캐릭터별 공격 스킬 10종 + 패시브 스킬 10종 (각 5단계 레벨)]
    // =========================================================================
    // 봉인석 해체 시 하이랜더 빛기둥과 함께 각성하는 특수 확률 발동 패시브
    const SEAL_PASSIVE_POOL = [
      { id: "sp_sword_wave", name: "검기 발산", desc: "공격 적중 시 30% 확률로 전방 관통 검기 발사" },
      { id: "sp_thunder", name: "천둥 벼락", desc: "공격 적중 시 24% 확률로 적 머리 위 낙뢰 강타" },
      { id: "sp_hairpin", name: "금비녀 난무", desc: "공격 적중 시 26% 확률로 금비녀 투사체 추가 발사" },
      { id: "sp_flame", name: "화염 참격", desc: "공격 적중 시 25% 확률로 주위 화염 폭발 광역 피해" },
      { id: "sp_roar", name: "호랑이 포효", desc: "공격 적중 시 20% 확률로 충격파 넉백 및 기절" },
      { id: "sp_drain", name: "탁기 정화", desc: "공격 적중 시 22% 확률로 체력 +4 · 기력 +0.25칸 회복" }
    ];

    const SKILL_DB = {
      kangchan: {
        active: [
          { id: "kc_a1", name: "철두박치기 연격", cost: 1, baseDmg: 42, radius: 95, color: "#fb923c", desc: "이마로 강하게 들이받아 주변 적을 기절·경직시킴 (게이지 1칸)" },
          { id: "kc_a2", name: "하단 싹쓸이 다리걸기", cost: 1, baseDmg: 38, radius: 115, color: "#facc15", desc: "낮게 회전하며 다리를 걸어 범위 내 적을 모두 넘어뜨림 (게이지 1칸)" },
          { id: "kc_a3", name: "환도 발도 일섬", cost: 1, baseDmg: 48, radius: 135, color: "#f8fafc", desc: "전방으로 순식간에 돌진하며 선비검으로 베어 가름 (게이지 1칸)" },
          { id: "kc_a4", name: "선풍 회전참", cost: 1, baseDmg: 44, radius: 110, color: "#38bdf8", desc: "몸을 크게 돌려 회전 검격으로 주위 적을 몰아침 (게이지 1칸)" },
          { id: "kc_a5", name: "호랑이 포효파", cost: 2, baseDmg: 68, radius: 165, color: "#f59e0b", desc: "산신 호랑이의 기운을 실은 포효로 광범위 충격파 방출 (게이지 2칸)" },
          { id: "kc_a6", name: "병두 급소타·연환각", cost: 2, baseDmg: 74, radius: 120, color: "#ef4444", desc: "칼자루로 명치를 찍고 연달아 3연속 발차기로 날려버림 (게이지 2칸)" },
          { id: "kc_a7", name: "흑모 외투 강습찍기", cost: 2, baseDmg: 78, radius: 140, color: "#a855f7", desc: "도약 후 검은 털외투를 휘날리며 지면을 내리찍음 (게이지 2칸)" },
          { id: "kc_a8", name: "산군 맹호 돌진", cost: 2, baseDmg: 82, radius: 155, color: "#fbbf24", desc: "맹수처럼 낮게 엎드려 전방의 적들을 휩쓸고 지나감 (게이지 2칸)" },
          { id: "kc_a9", name: "착호갑사 십자 참격", cost: 3, baseDmg: 115, radius: 185, color: "#f43f5e", desc: "거대한 십자 검기를 날려 화면 전방 적을 초토화 (게이지 3칸)" },
          { id: "kc_a10", name: "오의·백호 산령강림", cost: 3, baseDmg: 145, radius: 230, color: "#fde047", desc: "산신 백호의 환영과 함께 내리꽂는 강찬의 궁극 오의 (게이지 3칸)" },
          { id: "kc_a11", name: "이기어검술", cost: 2, baseDmg: 13, radius: 130, color: "#7dd3fc", key: "R", cd: 10, duration: 7, special: "yigi",
            desc: "주문을 외워 등 뒤로 벽조목 검 6자루를 소환하고, 1초 뒤 주변 적을 스스로 찾아 날아가게 한다. 검은 7초 동안 살아 움직이며 적을 추적·관통해 다단히트하고, 적이 없으면 강찬 곁을 호위 선회한다. (기력 2칸 · 재사용 10초 · 전용 버튼/R)" }
        ],
        passive: [
          { id: "kc_p1", name: "강철 두개골", desc: "박치기 및 기본 타격 피해량 단계당 +8% 증가" },
          { id: "kc_p2", name: "착호갑사의 근골", desc: "최대 체력 단계당 +25 증가" },
          { id: "kc_p3", name: "산군의 직감", desc: "기력(게이지) 회복 속도 단계당 +12% 증가" },
          { id: "kc_p4", name: "실전 개싸움 숙련", desc: "넘어진 적에게 가하는 마무리 피해 단계당 +15%" },
          { id: "kc_p5", name: "흑모 호피 방어", desc: "받는 모든 피해 단계당 4% 감소" },
          { id: "kc_p6", name: "선비의 보법", desc: "이동 속도 단계당 +5% 증가" },
          { id: "kc_p7", name: "호랑이 기백", desc: "적 격파 시 체력 단계당 +3 회복" },
          { id: "kc_p8", name: "검격투 연환", desc: "기본 4타 콤보 치명타 확률 단계당 +7%" },
          { id: "kc_p9", name: "전리품 감식안", desc: "적 처치 시 엽전·재화 드랍량 단계당 +12%" },
          { id: "kc_p10", name: "산신령의 가호", desc: "태그 교체 난입 공격 위력 단계당 +18%" }
        ]
      },
      saeryeong: {
        active: [
          { id: "sr_a1", name: "쌍소검 교차 섬광", cost: 1, baseDmg: 40, radius: 105, color: "#22d3ee", desc: "50cm 쌍검으로 순식간에 X자 참격을 긋는 쾌속기 (게이지 1칸)" },
          { id: "sr_a2", name: "금비녀 부채꼴 난사", cost: 1, baseDmg: 36, radius: 150, color: "#f472b6", desc: "금비녀 5개를 전방 부채꼴로 날려 원거리 견제 (게이지 1칸)" },
          { id: "sr_a3", name: "그림자 배후 습격", cost: 1, baseDmg: 50, radius: 110, color: "#818cf8", desc: "가장 가까운 적의 등 뒤로 순간이동해 급소를 찌름 (게이지 1칸)" },
          { id: "sr_a4", name: "흑도포 선풍무", cost: 1, baseDmg: 44, radius: 120, color: "#fbbf24", desc: "금·붉은 자수 도포를 휘날리며 회전 쌍검 연타 (게이지 1칸)" },
          { id: "sr_a5", name: "잔상 분신 연무", cost: 2, baseDmg: 72, radius: 155, color: "#38bdf8", desc: "3개의 잔상을 남기며 범위 내 적들을 연속 난도질 (게이지 2칸)" },
          { id: "sr_a6", name: "비녀 봉인 결계진", cost: 2, baseDmg: 66, radius: 165, color: "#e879f9", desc: "바닥에 비녀를 꽂아 기운을 폭발시켜 적을 경직시킴 (게이지 2칸)" },
          { id: "sr_a7", name: "황실 암살 비연참", cost: 2, baseDmg: 78, radius: 140, color: "#f43f5e", desc: "공중으로 솟구쳤다가 대각선으로 급강하하며 꿰뚫음 (게이지 2칸)" },
          { id: "sr_a8", name: "월하 쌍검 난무", cost: 2, baseDmg: 84, radius: 150, color: "#67e8f9", desc: "달빛 궤적을 그리며 전방 적들에게 6연속 검격을 퍼부음 (게이지 2칸)" },
          { id: "sr_a9", name: "그림자 무사·만화경", cost: 3, baseDmg: 118, radius: 195, color: "#c084fc", desc: "사방에서 그림자 환영이 나타나 동시에 베어 가름 (게이지 3칸)" },
          { id: "sr_a10", name: "비오의·황실 흑영멸살", cost: 3, baseDmg: 148, radius: 235, color: "#f472b6", desc: "시간이 멈춘 듯한 쾌속 공간 참격을 터뜨리는 궁극기 (게이지 3칸)" }
        ],
        passive: [
          { id: "sr_p1", name: "쌍검 예리화", desc: "쌍소검 및 비녀 공격 피해량 단계당 +8% 증가" },
          { id: "sr_p2", name: "그림자 보법", desc: "이동 속도 단계당 +6% 증가" },
          { id: "sr_p3", name: "배후 암살 본능", desc: "반격 및 배후 역습 피해량 단계당 +16%" },
          { id: "sr_p4", name: "비녀 수련", desc: "비녀 투척 및 원거리 기술 위력 단계당 +12%" },
          { id: "sr_p5", name: "황실 비단 도포", desc: "회피 및 반격 자세 유지 시간 단계당 +15%" },
          { id: "sr_p6", name: "기민한 호흡", desc: "기력(게이지) 충전 속도 단계당 +14% 증가" },
          { id: "sr_p7", name: "도적단의 생존술", desc: "최대 체력 단계당 +20 증가" },
          { id: "sr_p8", name: "급소 포착", desc: "모든 공격 치명타 확률 단계당 +8%" },
          { id: "sr_p9", name: "뒷골목 눈썰미", desc: "옥반지·은화·금화 희귀 드랍 확률 단계당 +10%" },
          { id: "sr_p10", name: "그림자 연대", desc: "태그 교체 시 기력 소모량 단계당 2 감소" }
        ]
      }
    };

    const progress = {
      yeop: 150,
      jade: 3,
      silver: 1,
      gold: 0,
      weaponLv: 1,
      armorLv: 1,
      potions: 3,
      skillLevels: { kc_a1: 1, kc_a5: 1, sr_a1: 1, sr_a3: 1, kc_a11: 1 },
      equippedSkills: { kangchan: ["kc_a1", "kc_a5"], saeryeong: ["sr_a1", "sr_a3"] },
      // [v48] 우측 스킬 버튼 2칸 = 콤보 묶음 (칸당 최대 3개, 순서대로 순환)
      skillSlots: {
        kangchan: [["kc_a1", "kc_a5"], ["sp:headbutt", "sp:sweep"]],
        saeryeong: [["sr_a1", "sr_a3"], ["sp:sr", "sp:counter"]]
      },
      // 이미 시나리오 대화를 본 구역 키 기록 -> 재방문 시 대화 반복 안 함!
      visitedZones: {},
      sealedZones: {},
      // 도(道)별 퀘스트 진행 상태: { status: 'available'|'active'|'completed', kills: 0 }
      doQuests: {},
      shadowQuests: {},
      fallenSeen: {},
      clearedStages: {},
      sealPassives: [],
      // [v46] 필드 이벤트 3종 진행도 (도깨비 첫 조우 배너 포함)
      foxEggDone: false, foxEggCleared: false,
      gukbapEggDone: false, gukbapEggCleared: false,
      ssireumEggDone: false, ssireumEggCleared: false,
      dokkaebiSeen: false,
      // [v37] 장비 시스템 — 경험치(강화 재화) · 보유 장비 · 캐릭터별 3슬롯
      exp: 160,
      gearItems: [],
      gearEquip: {
        kangchan: { weapon: null, armor: null, acc: null },
        saeryeong: { weapon: null, armor: null, acc: null }
      }
    };

    function getShadowQuestState(key) {
      if (!progress.shadowQuests[key]) {
        progress.shadowQuests[key] = { status: "available" };
      }
      return progress.shadowQuests[key];
    }

    const SHADOW_MISSIONS = {
      "0_1": {
        title: "밀명 · 지리산 어귀의 탁기 창귀",
        desc: "단장님, 마을 이장은 호랑이 짓으로 알고 있으나 실은 불길한 탁기에 물든 [광란의 대창귀]가 가축과 행인을 끌고 가고 있사옵니다.",
        bossName: "탁기에 물든 광란의 대창귀",
        reward: { yeop: 160, jade: 2, silver: 1, label: "엽전 160 + 옥반지 2 + 은화 1" }
      },
      "1_1": {
        title: "밀명 · 2-2 실종과 미쳐가는 마을의 진상",
        desc: "단장님! 많은 백성이 실종되고 미쳐 나간다는 2-2 구역의 소문—실은 탁기에 물든 [어둑시니]가 홀려 일으킨 짓이옵니다. 비밀리에 토벌해 주시옵소서!",
        bossName: "탁기에 물든 어둑시니",
        reward: { yeop: 220, jade: 3, silver: 1, label: "엽전 220 + 옥반지 3 + 은화 1" }
      },
      "default_1": {
        title: "밀명 · 고을을 홀리는 탁귀 중간보스",
        desc: "단장님, 주민들은 들짐승 소행이라 믿고 있으나 실체는 탁기에 물든 [변이된 어둑시니]이옵니다. 비밀리에 베어 주시옵소서.",
        bossName: "탁기에 물든 어둑시니",
        reward: { yeop: 240, jade: 3, silver: 2, label: "엽전 240 + 옥반지 3 + 은화 2" }
      },
      "default_4": {
        title: "밀명 · 삼국 주술 실험 잔당 중간보스",
        desc: "단장님, 전하의 밀명이옵니다. 이 고개 너머에 기이한 술법으로 변이된 [폭주한 탁기 원혼장]이 도사리고 있사오니 비밀리에 처리해 주시옵소서.",
        bossName: "폭주한 탁기 원혼장",
        reward: { yeop: 300, jade: 4, silver: 2, label: "엽전 300 + 옥반지 4 + 은화 2" }
      },
      "default_7": {
        title: "밀명 · 대보스 결계 앞문 수호 탁귀",
        desc: "단장님, 명산 대보스로 가는 길을 막아선 [사술에 물든 철갑 탁귀]를 처치해 주시옵소서. 관아 기록은 호랑이 소행으로 덮어두겠사옵니다.",
        bossName: "사술에 물든 철갑 탁귀",
        reward: { yeop: 380, jade: 5, silver: 3, label: "엽전 380 + 옥반지 5 + 은화 3" }
      }
    };

    function getShadowMissionSpec(doIdx, stageIdx) {
      const exactKey = `${doIdx}_${stageIdx}`;
      if (SHADOW_MISSIONS[exactKey]) return SHADOW_MISSIONS[exactKey];
      return SHADOW_MISSIONS[`default_${stageIdx}`] || null;
    }

    // [v54] 의뢰는 '도'가 아니라 '마을(도+거점)' 단위로 관리한다.
    //   · 예전엔 progress.doQuests[도] 하나를 그 도의 세 마을 의뢰인이 함께 써서,
    //     1번 마을 이장 만석의 의뢰를 끝내면 2번 마을 촌장 순길의 의뢰까지 '의뢰 완료'로 떴다.
    //   · 이제 마을마다 따로 수락 → 진행 → 완료되고, 뒤 마을일수록 목표·사례가 조금씩 커진다.
    function questKey(doIdx, townIdx) {
      return `${doIdx | 0}_${townIdx | 0}`;
    }
    function getDoQuestState(doIdx, townIdx) {
      const t = (townIdx == null) ? currentTownIdx() : (townIdx | 0);
      const k = questKey(doIdx, t);
      if (!progress.doQuests[k]) progress.doQuests[k] = { status: "available", kills: 0 };
      return progress.doQuests[k];
    }
    // 그 마을 의뢰인이 내는 의뢰 내용 — 같은 도라도 2·3번 마을은 한 건씩 더, 사례도 조금 더
    function questDefFor(doIdx, townIdx) {
      const d = JOSEON_DOS[doIdx];
      const t = (townIdx == null) ? currentTownIdx() : (townIdx | 0);
      const yeop = d.reward.yeop + 60 * t;
      const jade = d.reward.jade + t;
      const silver = d.reward.silver + (t > 1 ? 1 : 0);
      const gold = d.reward.gold;
      let label = `엽전 ${yeop}`;
      if (jade) label += ` + 옥반지 ${jade}`;
      if (silver) label += ` + 은화 ${silver}`;
      if (gold) label += ` + 금괴 ${gold}`;
      return {
        townIdx: t,
        title: d.questTitle,
        desc: d.questDesc,
        proofItem: d.proofItem,
        goal: d.questGoal + t,
        reward: { yeop, jade, silver, gold, label }
      };
    }

    function getSkillLevel(id) {
      return progress.skillLevels[id] || 0;
    }

    // =========================================================================
    // [8배 광폭 월드 설정]
    // =========================================================================
