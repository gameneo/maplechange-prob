// C15a·C15c 확률표 지문 공개 검증 — 게임 Prob/ProbLogic.Build()와 같은 정규 문자열을 CSV에서 다시 만들고 SHA-256을 낸다.
//   node probfp.cjs                 → 지문 + 줄 수 (게임 저장소 안에서는 RootDesk 표, 공개 저장소에서는 ./tables 표를 읽음)
//   node probfp.cjs --text          → 정규 문자열 전체(무엇이 해시되는지 그대로)
//   node probfp.cjs --scroll        → 주문서 지문 정규 문자열(게임 [확률 공시] 창 아래 두 줄 = scroll sha256)
//   node probfp.cjs --dir <폴더>     → 그 폴더의 ScrollTable.csv · PetScrollTable.csv · GameConfig.csv · GuildConfig.csv · DropTable.csv · BossTable.csv · BossDiffTable.csv · SlotStarTable.csv · MyHuntDropTable.csv · MobSpecTable.csv(나만의 사냥터 단계 몹 HP — hunt200 줄만) 로
//   node probfp.cjs --test          → 테스트 월드 보기(dev=1 보스도 넣음, test_* 시험 보스 빼고 — 테스트 월드 서버 [TAG:prob.fp] · 메이커 [TAG:prob.boss_h]와 같은 값)
// 지문 두 개: 전체(mc-prob-v4 — 주문서·드롭·보스·슬롯 강화·나만의 사냥터, 서버 로그 [TAG:prob.fp]) · 주문서(mc-prob-scroll-v3 — S 줄 + 슬롯 강화 T 줄 + 귀한 드롭 M|rare 줄, 게임 창에 보이는 값).
//   rp-slot-grow-prob(D188 · 오너 장부 2270 "당연히 슬롯강화는 확률검증할수있어야됨"): 새 줄 종류 T = 슬롯 강화 별마다(v2 → v3 · scroll v1 → v2)
//     T|<별 n>|<성공 기준 1~10000 중 이하>|<실패하면 별>|<n성 시도 비용>|<n성 돌려받기> — 비용 = 10만 × 2^(n-1) · 돌려받기 = n × 2ⁿ × 10만(SlotGrowLogic.CostOf·RefundOf 식)
//     · 별 수 = min(GameConfig slotMaxStar(없으면 20), SlotStarTable 줄 수) · 성공 기준 = min(GameConfig slotRateBp(없으면 5000), 5000)(SlotGrowLogic.MaxStar·RateBp와 같음)
//   rp-hr-myhunt-drop(highrate plan §4-8): 새 줄 종류 M = 나만의 사냥터 고를 수 있는 드롭 줄(v3 → v4 · 주문서 지문 그대로)
//     M|<kind>|<아이템 id>|<실효 ppm>|<고르는 개수> — MyHuntDropTable 줄마다 · 실효 = D 줄과 같은 식 · kind = eq(장비 3 고름) · sc10·sc60·sc100(성공률마다 1) · pot(공통 · 0 = 늘)
//   rp-bossreset-drop(D191 ⑤ · 장부 2385 · 승인 문구 wording ②-9): MyHuntDropTable kind rare = 보스 보상 초기화권(고르기 없이 모든 나만의 사냥터 · M|rare|…|0) —
//     게임 창 [주문서] 탭 끝 줄로 보이므로 주문서 지문에도 넣음(scroll v2 → v3 · 전체 v4 그대로 — 줄 모양 같음)
//   rp-prob-myhunt-tier-1025(장부 5950): 나만의 사냥터 1·2단계 = 모든 M 줄 확률 × 단계 배율(그 단계 몹 HP ÷ 3단계 몹 HP · MobSpecTable.csv hunt200·hunt200t1·hunt200t2 hp)
//     C|myhuntTierDrop<단계>|<배율 ×1000> (전체만) · M|rare_t<단계>|<아이템>|<ppm>|0 (전체 + 주문서 — 창 단계별 줄 · ppm = rate × 배율 ÷ 1000 × dropRate) · 줄 모양 같아 버전 그대로
//   rp-myhunt250-1112(장부 8474): 나만의 사냥터 4단계(레벨 250) = 단계 4 C·M|rare_t4 줄(배율 = hunt250 HP ÷ hunt200 HP · 1~1.5로 자름 · 1보다 큼) +
//     M|<kind>_t4|<아이템>|<ppm>|<고르는 개수> = MyHuntDropTable tier 칸 4 줄(4단계에만 고르는 120제 장비·펫 장비 주문서 · ppm = rate × dropRate — 4단계 배율은 C 줄) · 줄 모양 같아 버전 그대로
//   rp-myhunt5-prob(장부 9762·9764): 나만의 사냥터 5단계(레벨 270) = 단계 5 C·M|rare_t5 줄(배율 = hunt270 HP ÷ hunt200 HP · 1~T5_DROP_MAX로 자름) +
//     M|<kind>_t5|… = tier 칸 4 줄 그대로 한 번 더(5단계 드롭 고르기 = 4단계 묶음 · 5단계 배율은 C 줄) · hunt270 줄이 없으면 5단계 줄 0 · 줄 모양 같아 버전 그대로
//   rp-prob-nodrop(오너 2026-09-30): 게임 창 = 주문서·캐시 확률만, 몬스터·보스 드롭 확률은 길라잡이에 → 드롭 줄은 전체 지문(이 저장소)에만.
//   강화 기능 줄(아래 F·R·L·E·V·C 종류) = 그 기능이 열린 판에서만 게임이 붙임 — F·R·L·E 줄이 붙으면 판 이름 mc-prob-v5 · mc-prob-scroll-v4 ·
//     V 줄이 붙으면 mc-prob-v6 · mc-prob-scroll-v5(게임 ProbLogic.Version·ScrollVersion과 같음 · 새 줄은 전부 창 [주문서] 탭 끝 묶음이라 주문서 지문에도 들어감)
//   스타포스(rp-sfeq-prob-1017 · 표 = StarForceTable.csv · StarForceCapTable.csv):
//     F|<지금 별 n>|<성공 기준 1~10000 중 이하>|<파괴 구간 칸 수>|<keep|down>|<하락 바닥>|<비용 배수>  StarForceTable 0..끝(StarForceLogic.Row·Outcome)
//     R|<지금 별 n>|<0성 초기화 칸 수>|<1성 하락 칸 수>  F 줄마다(rp-starforce-rework-plan-1125 · 네 확률 — 성공 다음 파괴 칸 · 그다음 초기화 · 그다음 하락 · 나머지 유지)
//     L|<착용 레벨 하한>|<최대 별>  StarForceCapTable 띠마다(표 끝으로 자름) · C|starforceK|<K×1000> · C|starforceMinCost|<최소 비용>(StarForceLogic.K·MinCost)
//     · C|starforceLvRef|<기준 레벨>(StarForceLogic.LvRef > 0일 때만 — 레벨³ 곡선 · rp-meso-sink-plan-1024)
//   장비 슬롯 강화(표 = EquipSlotTable.csv — 공개 저장소 · 게임 저장소 안에서는 EquipSlotLogic 상수):
//     E|<별 n>|<성공 기준>|<실패하면 별>|<n성 시도 비용>|<n성 돌려받기>  n = 1~20 · 실패하면 별 = max(0, n − 2)(1성 하락) · 비용 = 1,000만 고정 · 돌려받기 = 0
//       (EquipSlotLogic.FailTo·CostOf(TryCost)·RefundOf·RateBpPublic·TopStar · rp-eqslot-fail-1star-1025)
//   장비 레벨업(rp-d211-timestone-prob · 표 = TimeLevelTable.csv): V|<부위>|<레벨>|<시간의 돌 개수>|<칸 a·s·h·d>|<하한>|<상한> + C|lvupMinTier · C|lvupMaxLv · C|lvupMeso|<부위>|<레벨>|<메소> · C|lvupMesoCurve
// 규칙 = Docs/research/prob/spec.md.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const VERSION_BASE = "mc-prob-v4";
const SCROLL_VERSION_BASE = "mc-prob-scroll-v3";
const VERSION_DEV = "mc-prob-v5";
const SCROLL_VERSION_DEV = "mc-prob-scroll-v4";
const VERSION_LV = "mc-prob-v6";
const SCROLL_VERSION_LV = "mc-prob-scroll-v5";
let VERSION = VERSION_BASE;
let SCROLL_VERSION = SCROLL_VERSION_BASE;
// 스타포스 비용 배수 K·최소 비용·레벨 곡선 기준(StarForceLogic.K·MinCost·LvRef) — 게임 저장소 안이면 그 .mlua 값과 맞대어 다르면 경고(공개 저장소엔 .mlua가 없어 이 값 그대로)
//   rp-meso-sink-plan-1024: K 4 → 12 + 레벨³ 기준 LvRef 120
const SF = { K: 12, MinCost: 1000, LvRef: 120 };
// 장비 레벨업 대상 최소 단계·끝 레벨·메소 곡선(TimeStoneLogic.MinTier·MaxLv·MesoCurve)
const LV = { MinTier: 120, MaxLv: 5, MesoCurve: 3 };
const argDir = process.argv.indexOf("--dir") >= 0 ? process.argv[process.argv.indexOf("--dir") + 1] : null;
const GAME = path.join(__dirname, "..", "..", "..");
const LOCAL = path.join(__dirname, "tables");
// 표 위치: --dir > 이 파일 옆 tables/(공개 저장소) > 게임 저장소
const SRC = {
  ScrollTable: "RootDesk/MyDesk/Enhance/ScrollTable.csv",
  GameConfig: "RootDesk/MyDesk/Data/GameConfig.csv",
  GuildConfig: "RootDesk/MyDesk/Guild/GuildConfig.csv",
  DropTable: "RootDesk/MyDesk/Data/DropTable.csv",
  BossTable: "RootDesk/MyDesk/Hunt/BossTable.csv",
  BossDiffTable: "RootDesk/MyDesk/Boss/BossDiffTable.csv",
  SlotStarTable: "RootDesk/MyDesk/Data/SlotStarTable.csv",
  MyHuntDropTable: "RootDesk/MyDesk/MyHunt/MyHuntDropTable.csv",
  PetScrollTable: "RootDesk/MyDesk/Pet/PetScrollTable.csv",
  MobSpecTable: "RootDesk/MyDesk/MobSpec/MobSpecTable.csv",
  StarForceTable: "RootDesk/MyDesk/StarForce/StarForceTable.csv",
  StarForceCapTable: "RootDesk/MyDesk/StarForce/StarForceCapTable.csv",
  TimeLevelTable: "RootDesk/MyDesk/TimeStone/TimeLevelTable.csv",
};
const testView = process.argv.includes("--test");
function tablePath(name) {
  if (argDir && fs.existsSync(path.join(argDir, name + ".csv"))) return path.join(argDir, name + ".csv");
  if (argDir) return path.join(argDir, name + ".csv");
  if (fs.existsSync(path.join(LOCAL, name + ".csv"))) return path.join(LOCAL, name + ".csv");
  return path.join(GAME, SRC[name]);
}

// CSV 한 줄 → 칸(큰따옴표 안의 쉼표·"" 처리)
function split(line) {
  const out = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}
function csv(name) {
  const p = tablePath(name);
  if (!fs.existsSync(p)) return [];
  const lines = fs.readFileSync(p, "utf8").replace(/^﻿/, "").split(/\r?\n/).filter((l) => l !== "");
  const head = split(lines[0]);
  return lines.slice(1).map((l) => {
    const c = split(l);
    const o = {};
    head.forEach((h, i) => (o[h] = c[i] === undefined ? "" : c[i]));
    return o;
  });
}
const num = (v) => {
  const n = Number(v);
  return v === "" || v === undefined || !Number.isFinite(n) ? 0 : n;
};
const ppm = (p) => Math.floor(Math.max(0, Math.min(1, p)) * 1000000 + 0.5);

function build() {
  const rows = [];
  const srows = [];
  // 주문서 — EnhanceLogic.Load: success/destroy = floor(number) · base가 다른 줄 id면 그 줄 값을 복사
  //   파괴율 뜻 = ScrollTable kind대로: dark(어둠) = 실패했을 때 nonce + "-d"로 한 번 더 굴려 roll ≤ 파괴율×100이면 파괴 ·
  //   white(백의) = 같은 굴림 한 번에서 성공(roll ≤ 성공률×100) 다음 구간 roll ≤ (성공률 + 파괴율)×100이면 파괴, 나머지 = 아무 일 없음
  // GameConfig(첫 칸 = 키, 둘째 칸 = 값) — 드롭 배율 + H4 나중 BM 카드 스위치(BmCardLogic · 기본 꺼짐 = 키가 없거나 0 = 표 값 그대로)
  const cfg = {};
  for (const r of csv("GameConfig")) {
    const k = Object.keys(r);
    cfg[r[k[0]]] = r[k[1]];
  }
  const cardOn = (key) => Math.floor(num(cfg[key])) === 1;
  const cfgStr = (key, def) => (cfg[key] === undefined || cfg[key] === "" ? def : cfg[key]);
  const sc = {};
  for (const r of csv("ScrollTable")) sc[r.id] = { success: Math.floor(num(r.success)), destroy: Math.floor(num(r.destroy)), base: r.base || "", kind: r.kind || "" };
  const eff = {};
  for (const [id, s] of Object.entries(sc)) {
    const v = (s.base !== "" && sc[s.base]) || s;
    let destroy = v.destroy;
    // 백의 파괴 확률 내리기(whiteDownOn) — EnhanceLogic.CardRows/BmCardLogic.WhiteDestroy: 백의 줄(캐시 복사 포함) 파괴율 = min(표 값, whiteDownPct)
    if (cardOn("whiteDownOn") && v.kind === "white" && destroy > 0) destroy = Math.min(destroy, Math.max(0, Math.floor(num(cfgStr("whiteDownPct", String(destroy))))));
    eff[id] = { success: v.success, destroy };
  }
  // 파괴 없는 백의(whiteSafeOn) — 표에 그 id 줄이 없으면 sc_white와 같은 성공률 · 파괴 0 줄을 더함
  const safeId = cfgStr("whiteSafeId", "cash_white_nobreak");
  if (cardOn("whiteSafeOn") && !eff[safeId] && sc.sc_white) eff[safeId] = { success: sc.sc_white.success, destroy: 0 };
  for (const [id, v] of Object.entries(eff)) {
    rows.push(`S|${id}|${v.success}|${v.destroy}`);
    srows.push(`S|${id}|${v.success}|${v.destroy}`);
  }
  // 펫 장비 주문서(PetScrollTable · 드롭 · rp-q429-prob-petscroll 오너 장부 3571) = 같은 S 줄 꼴 · 파괴 0(PetGearLogic.RunScroll — 실패 = 횟수만 줄어듦) · 줄 모양 같아 버전 그대로
  for (const r of csv("PetScrollTable")) {
    if (!r.id) continue;
    rows.push(`S|${r.id}|${Math.floor(num(r.success))}|0`);
    srows.push(`S|${r.id}|${Math.floor(num(r.success))}|0`);
  }
  // 드롭 — DropTable × dropRate
  const mul = cfg.dropRate === undefined ? 1 : num(cfg.dropRate);
  rows.push(`C|dropRate|${Math.floor(mul * 1000 + 0.5)}`);
  // 길드 축복 드롭 +x%(켠 사람만 — 표 값엔 안 곱하고 줄로만, ProbLogic과 같이) · GuildConfig blessing.drop, 없으면 5
  let gb = 5;
  for (const r of csv("GuildConfig")) if (r.key === "blessing.drop" && r.value !== "" && Number.isFinite(Number(r.value))) gb = Number(r.value);
  rows.push(`C|guildBlessDrop|${Math.floor(gb * 1000 + 0.5)}`);
  for (const r of csv("DropTable")) {
    if (!r.monster || !r.itemId) continue;
    rows.push(`D|${r.monster}|${r.itemId}|${ppm(num(r.rate) * mul)}`);
  }
  // 나만의 사냥터(v4) — MyHuntDropTable 줄마다 M|kind|아이템|ppm|고르는 개수(MyHuntDrop.Load와 같이: kind·아이템 빈 줄 · 같은 id 두 번째 줄 뺌 ·
  //   그 kind 첫 줄의 pick = 그 kind 개수) · 실효 = D 줄과 같은 식(× dropRate) · 규칙 밖 줄은 tools/dropgen/myhunt.cjs --check가 표에서 막음
  // 나만의 사냥터 1~3단계(rp-prob-myhunt-tier-1025) — 1·2단계 복제 = 모든 M 줄 확률 × 단계 배율(MyHuntLogic.DropMulOf = 그 단계 몹 HP ÷ 3단계 몹 HP ·
  //   MobSpecTable hunt200t1·hunt200t2 ÷ hunt200) → C|myhuntTierDrop<단계>|<배율 ×1000 반올림> · 단계 줄이 없거나 배율 1 이상 = 그 단계 줄 없음(게임도 곱하지 않음)
  const specHp = {};
  for (const r of csv("MobSpecTable")) if (r.id) specHp[r.id] = num(r.hp);
  // rp-myhunt250-1112: 4단계 = hunt250 줄 HP 비율(MyHuntLogic.DropMulOf 4 — 1~T4DropMax 1.5로 자름 · 1보다 큰 배율도 줄) · 배율 1000(= 3단계) = 줄 없음
  const T4_DROP_MAX = 1.5;
  // rp-myhunt5-prob(장부 9762·9764): 5단계 = hunt270 줄 HP 비율(MyHuntLogic.DropMulOf 5 — 1~T5DropMax로 자름) · 4단계 다음 차례
  //   rp-myhunt5-core(장부 9770 «가» — 체력 6배 · 한 마리 드롭·초기화권 4단계 대비 3배): 위 끝 4.5(= 4단계 1.5 × 3 · hunt270 HP 비율 9보다 작아 배율 = 4.5 = 공시 4500)
  const T5_DROP_MAX = 4.5;
  const UP = { 4: ["hunt250", T4_DROP_MAX], 5: ["hunt270", T5_DROP_MAX] };
  const tiers = [];
  for (const t of [1, 2, 4, 5]) {
    const base = specHp.hunt200;
    const hp = UP[t] ? specHp[UP[t][0]] : specHp["hunt200t" + t];
    if (!(base > 0) || hp === undefined) continue;
    const r = UP[t] ? Math.max(1, Math.min(UP[t][1], hp / base)) : Math.max(0, Math.min(1, hp / base));
    const m = Math.floor(r * 1000 + 0.5);
    if (m > 0 && m !== 1000) tiers.push({ t, m });
  }
  for (const tm of tiers) rows.push(`C|myhuntTierDrop${tm.t}|${tm.m}`);
  const mhPick = {};
  const mhSeen = new Set();
  for (const r of csv("MyHuntDropTable")) {
    if (!r.kind || !r.itemId || mhSeen.has(r.itemId)) continue;
    mhSeen.add(r.itemId);
    if (mhPick[r.kind] === undefined) mhPick[r.kind] = Math.floor(num(r.pick));
    // rp-myhunt250-1112: tier 칸 4 = 4단계에만 고르는 줄 → kind 이름 끝 "_t4"(MyHuntDrop.Only4 · ProbLogic과 같음)
    const kindName = (r.tier || "") === "4" ? `${r.kind}_t4` : r.kind;
    const line = `M|${kindName}|${r.itemId}|${ppm(num(r.rate) * mul)}|${mhPick[r.kind]}`;
    rows.push(line);
    // rp-myhunt5-prob: 5단계 드롭 고르기 = 4단계 묶음 그대로 → tier 칸 4 줄을 _t5로 한 번 더(5단계 줄이 있을 때만 · ProbLogic과 같음)
    if ((r.tier || "") === "4" && tiers.some((tm) => tm.t === 5)) rows.push(`M|${r.kind}_t5|${r.itemId}|${ppm(num(r.rate) * mul)}|${mhPick[r.kind]}`);
    if (r.kind === "rare") srows.push(line);
    // 귀한 드롭 단계 줄(아래 tiers) — 1·2단계 복제 = 확률 × 단계 배율 · 창 [주문서] 탭 끝 단계별 줄이라 주문서 지문에도
    if (r.kind === "rare") {
      for (const tm of tiers) {
        const tl = `M|rare_t${tm.t}|${r.itemId}|${ppm(num(r.rate) * tm.m / 1000 * mul)}|0`;
        rows.push(tl);
        srows.push(tl);
      }
    }
  }
  // 보스 보상(v2) — 보스 처치 굴림이 읽는 표(BossLogic.RowD) "아이템:수량:확률%"(확률 없으면 100) · 배율 없음
  //   NORMAL = B|<id>|… : BossDiffTable N 줄 rewards, 비면 BossTable rewards
  //   HARD   = B|<id>_h|… : BossDiffTable H 줄이 있는 보스만 — 그 줄 rewards, 비면 BossTable rewards (rp-prob-boss-hard · 줄 모양 그대로라 v2)
  //   dev=1(아직 안 연 보스) 제외 · --test = 테스트 월드 보기(dev=1도 넣음, test_* 빼고 — BossLogic.DevWhy "test")
  //   H4 120제 장갑·장신구 보스 드롭 상향(bossAccUpOn) — BmCardLogic.BossRate: bossAccUpIds 안의 id = min(100, 확률 × bossAccUpX(1 미만 = 1))
  const accIds = new Set(cfgStr("bossAccUpIds", "").split("|").filter(Boolean));
  const accX = Math.max(1, cfg.bossAccUpX === undefined || cfg.bossAccUpX === "" ? 1 : num(cfg.bossAccUpX));
  const diffs = {};
  for (const r of csv("BossDiffTable")) {
    const d = (r.diff || "").toUpperCase();
    if (r.boss && (d === "N" || d === "H")) (diffs[r.boss] = diffs[r.boss] || {})[d] = r;
  }
  const bossOpen = (r) => r.dev !== "1" || (testView && !r.id.startsWith("test_"));
  //   rp-bossswap-shut-1104(오너 장부 7721 Q892 «38»): 닫힌 칸(BossDiffTable shut 1 — 입장 안 됨 = 나오지 않는 보상) = 줄 없음(ProbLogic.Make · BossLogic.Shut과 같음 · 칸 없는 옛 표 = 다 열림)
  const shut = (d) => d !== undefined && d.shut === "1";
  for (const r of csv("BossTable")) {
    if (!r.id || !bossOpen(r)) continue;
    const per = diffs[r.id] || {};
    const sets = [];
    if (!shut(per.N)) sets.push([r.id, per.N && per.N.rewards ? per.N.rewards : r.rewards]);
    if (per.H && !shut(per.H)) sets.push([r.id + "_h", per.H.rewards ? per.H.rewards : r.rewards]);
    for (const [key, rewards] of sets) {
      for (const part of (rewards || "").split("|").filter(Boolean)) {
        const m = /^([^:]+):?(\d*):?([\d.]*)$/.exec(part);
        if (!m) continue;
        let rate = m[3] === "" ? 100 : num(m[3]);
        if (cardOn("bossAccUpOn") && accIds.has(m[1])) rate = Math.min(100, rate * accX);
        rows.push(`B|${key}|${m[1]}|${ppm(rate / 100)}`);
      }
    }
  }
  // 슬롯 강화(v3) — SlotGrowLogic: n성 시도 = roll ≤ 성공 기준이면 n성 · 아니면 0성 · 비용·돌려받기 = 식(표 값이 식과 다르면 게임은 식 값 + 오류 로그 → 여기도 식 값 + 경고)
  const slotRows = csv("SlotStarTable");
  let slotRead = 0;
  for (const r of slotRows) {
    if (Math.floor(num(r.star)) !== slotRead + 1) break;
    slotRead++;
  }
  const slotMax = Math.max(0, Math.min(Math.floor(num(cfgStr("slotMaxStar", "20"))), slotRead));
  const slotBp = Math.min(Math.floor(num(cfgStr("slotRateBp", "5000"))), 5000);
  for (let n = 1; n <= slotMax; n++) {
    const cost = 100000 * 2 ** (n - 1);
    const refund = n * 2 ** n * 100000;
    const r = slotRows[n - 1];
    if (Math.floor(num(r.cost)) !== cost || Math.floor(num(r.refund)) !== refund) console.error(`⚠ SlotStarTable ${n}성 cost=${r.cost} refund=${r.refund} ≠ 식 ${cost}·${refund} (게임 = 식 값)`);
    const line = `T|${n}|${slotBp}|0|${cost}|${refund}`;
    rows.push(line);
    srows.push(line);
  }
  // 강화 기능 줄(ProbLogic.SfLines·EqLines·LvLines) — 열린 기능만(openFeatures) · 닫힌 판엔 줄 0 · 판 이름도 그대로
  VERSION = VERSION_BASE;
  SCROLL_VERSION = SCROLL_VERSION_BASE;
  const open = openFeatures();
  const ext = [];
  let lvOn = false;
  if (open.sf) ext.push(...sfLines());
  if (open.eq) ext.push(...eqLines());
  if (open.lv) {
    const lv = lvLines();
    if (lv.length > 0) lvOn = true;
    ext.push(...lv);
  }
  for (const line of ext) {
    rows.push(line);
    srows.push(line);
  }
  if (lvOn) {
    VERSION = VERSION_LV;
    SCROLL_VERSION = SCROLL_VERSION_LV;
  } else if (ext.length > 0) {
    VERSION = VERSION_DEV;
    SCROLL_VERSION = SCROLL_VERSION_DEV;
  }
  // Lua table.sort(문자열) = 바이트 순
  const byte = (a, b) => Buffer.compare(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
  rows.sort(byte);
  srows.sort(byte);
  const text = VERSION + "\n" + rows.join("\n");
  const stext = SCROLL_VERSION + "\n" + srows.join("\n");
  const sha = (t) => crypto.createHash("sha256").update(t, "utf8").digest("hex");
  return { rows, text, sha: sha(text), scroll: { rows: srows, text: stext, sha: sha(stext) } };
}

// 강화 기능 열림 — 게임 저장소: --dev · --test(--closed·--live 없이) = 다 열림 · --live = 라이브 판에 그 기능 폴더가 남는지(liveOpen) · 그 밖(기본·--closed) = 다 닫힘
//   공개 저장소: 그 기능 표가 tables/(또는 --dir)에 있으면 열림 — 공개 폴더엔 라이브 판에서 열린 기능 표만 들어감(build_public)
function openFeatures() {
  const has = (name) => fs.existsSync(path.join(argDir || LOCAL, name + ".csv"));
  const open = { sf: false, eq: false, lv: false };
  open.sf = has("StarForceTable");
  open.eq = has("EquipSlotTable");
  open.lv = has("TimeLevelTable");
  return open;
}
// 스타포스 — StarForceLogic.Load: from 0부터 이어진 줄만(top) · 성공·파괴 ×100 반올림(Outcome 칸) · fail 없으면 keep · floor·costW = 내림
function sfLines() {
  const out = [];
  const rowsByFrom = {};
  for (const r of csv("StarForceTable")) {
    const from = r.from === "" ? -1 : Math.floor(num(r.from));
    if (from >= 0) rowsByFrom[from] = r;
  }
  let top = 0;
  while (rowsByFrom[top]) top++;
  if (top === 0) console.error("⚠ StarForceTable 없음 — 스타포스 줄 0");
  for (let f = 0; f < top; f++) {
    const r = rowsByFrom[f];
    const bp = Math.floor(num(r.success) * 100 + 0.5);
    const dbp = Math.floor(num(r.destroy) * 100 + 0.5);
    out.push(`F|${f}|${bp}|${dbp}|${r.fail || "keep"}|${Math.floor(num(r.floor))}|${Math.floor(num(r.costW))}`);
    // rp-starforce-rework-plan-1125: R|<별>|<0성 초기화 칸>|<1성 하락 칸>(StarForceLogic.Parse·DownAt — down 칸 없음 = fail down이면 성공·파괴·초기화 밖 전부 · floor 이하 별 = 0)
    const rbp = Math.floor(num(r.reset || "0") * 100 + 0.5);
    let dn = r.down === undefined || r.down === "" ? (r.fail === "down" ? Math.max(0, 100 - num(r.success) - num(r.destroy) - num(r.reset || "0")) : 0) : num(r.down);
    if (f <= Math.floor(num(r.floor))) dn = 0;
    out.push(`R|${f}|${rbp}|${Math.floor(dn * 100 + 0.5)}`);
  }
  if (top > 0) {
    const caps = csv("StarForceCapTable")
      .filter((r) => r.lvMin !== "" && Math.floor(num(r.lvMin)) >= 0)
      .map((r) => ({ lv: Math.floor(num(r.lvMin)), max: Math.floor(num(r.maxStar)) }))
      .sort((a, b) => a.lv - b.lv);
    for (const c of caps) out.push(`L|${c.lv}|${Math.min(c.max, top)}`);
    out.push(`C|starforceK|${Math.floor(SF.K * 1000 + 0.5)}`);
    out.push(`C|starforceMinCost|${SF.MinCost}`);
    if (SF.LvRef > 0) out.push(`C|starforceLvRef|${SF.LvRef}`);
  }
  return out;
}
// 장비 슬롯 강화 — n성 시도 = roll ≤ 성공 기준이면 n성 · 아니면 1성 하락(0성 아래 없음) · 비용 = 한 번 비용 · 돌려받기 = 0
function eqLines() {
  return csv("EquipSlotTable").filter((r) => r.star !== "").map((r) => `E|${Math.floor(num(r.star))}|${Math.floor(num(r.success))}|${Math.floor(num(r.failTo))}|${Math.floor(num(r.cost))}|${Math.floor(num(r.refund))}`);
}
// 장비 레벨업 — TimeStoneLogic.Load·Top: slot·lv(≥ 1) 줄 · 부위 끝 = min(MaxLv, 1부터 이어진 줄 수) · 칸 a = atk · s = main · h = hp · d = def(빈 칸 = 0 · 내림)
//   상한 0인 칸 = 굴리지 않아 줄 없음 · 줄이 하나라도 있으면 C|lvupMinTier · C|lvupMaxLv · C|lvupMeso… · C|lvupMesoCurve(ProbLogic.LvLines)
function lvLines() {
  const out = [];
  const rows = {};
  for (const r of csv("TimeLevelTable")) {
    const lv = Math.floor(num(r.lv));
    if (r.slot && lv >= 1) rows[r.slot + ":" + lv] = r;
  }
  const slots = [...new Set(Object.values(rows).map((r) => r.slot))].sort((a, b) => Buffer.compare(Buffer.from(a, "utf8"), Buffer.from(b, "utf8")));
  const COL = { a: "atk", s: "main", h: "hp", d: "def" };
  for (const slot of slots) {
    let n = 0;
    while (rows[slot + ":" + (n + 1)]) n++;
    const top = Math.min(LV.MaxLv, n);
    for (let lv = 1; lv <= top; lv++) {
      const r = rows[slot + ":" + lv];
      for (const k of ["a", "s", "h", "d"]) {
        const lo = Math.floor(num(r[COL[k] + "Lo"])), hi = Math.floor(num(r[COL[k] + "Hi"]));
        if (hi > 0) out.push(`V|${slot}|${lv}|${Math.floor(num(r.stones))}|${k}|${lo}|${hi}`);
      }
    }
  }
  if (out.length === 0) return out;
  out.push(`C|lvupMinTier|${LV.MinTier}`);
  out.push(`C|lvupMaxLv|${LV.MaxLv}`);
  // 메소 비용(rp-prob-timestone-meso-1028): 부위 이름 순 · 레벨마다 C|lvupMeso|부위|레벨|mesoCost(빈 칸 = 0 · 내림) + C|lvupMesoCurve
  for (const slot of slots) {
    let n = 0;
    while (rows[slot + ":" + (n + 1)]) n++;
    const top = Math.min(LV.MaxLv, n);
    for (let lv = 1; lv <= top; lv++) out.push(`C|lvupMeso|${slot}|${lv}|${Math.floor(num(rows[slot + ":" + lv].mesoCost))}`);
  }
  out.push(`C|lvupMesoCurve|${LV.MesoCurve}`);
  return out;
}

if (require.main === module) {
  const r = build();
  if (process.argv.includes("--text")) process.stdout.write(r.text + "\n");
  if (process.argv.includes("--scroll")) process.stdout.write(r.scroll.text + "\n");
  console.log(`${VERSION} lines=${r.rows.length} bytes=${Buffer.byteLength(r.text)} sha256=${r.sha}`);
  console.log(`${SCROLL_VERSION} lines=${r.scroll.rows.length} bytes=${Buffer.byteLength(r.scroll.text)} sha256=${r.scroll.sha}  ← 게임 [확률 공시] 창 아래 두 줄`);
}
module.exports = { build, VERSION: VERSION_BASE, SCROLL_VERSION: SCROLL_VERSION_BASE };
