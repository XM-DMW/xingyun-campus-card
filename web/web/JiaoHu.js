/* 星云校园卡 · 前端交互
 * 自定义变量、函数与状态统一使用中文拼音首字母大写；浏览器 API 与标准方法名保持原样。
 */
var ZongZhuangTai = {
  DangQianYongHu: null,
  DangQianYe: "ShouYe",
  GuanLiYe: "ZongLan",
  LiuShuiLieBiao: [],
  ZongLanShuJu: null,
  YongHuLieBiao: [],
  ZhangDanShaixuan: "QuanBu",
  YongHuJueSe: "QuanBu",
  YongHuGuanJianZi: "",
  YongHuYe: 1,
  LiuShuiGuanLiShaixuan: "QuanBu",
  LiuShuiGuanLiGuanJianZi: "",
  LiuShuiGuanLiYe: 1,
  YanShi: null
};
var LinShiZhuangTai = {
  ChongZhiFen: 10000,
  ZhiFuFangShi: "微信支付",
  ZhengZaiTiJiao: false
};
var SHANG_HU_XUAN_XIANG = [
  { ShangHu: "学苑食堂", FenLei: "餐饮" },
  { ShangHu: "云选超市", FenLei: "超市" },
  { ShangHu: "校园巴士", FenLei: "交通" },
  { ShangHu: "图书馆打印", FenLei: "图书文印" },
  { ShangHu: "宿舍水电", FenLei: "生活缴费" },
  { ShangHu: "云选咖啡", FenLei: "餐饮" }
];
var FEN_LEI_TU_BIAO = { "餐饮": "food", "超市": "store", "交通": "bus", "图书文印": "printer", "生活缴费": "bolt", "充值": "wallet", "其他": "card" };
var FEN_LEI_LEI = { "餐饮": "CanYin", "超市": "ChaoShi", "交通": "JiaoTong", "图书文印": "TuShu", "生活缴费": "ShengHuo", "充值": "ChongZhi", "其他": "QiTa" };
var TOU_XIANG_YAN_SE = ["linear-gradient(135deg,#7C6CF6,#5B5BF7)", "linear-gradient(135deg,#27C5B5,#129F9E)", "linear-gradient(135deg,#FF9E73,#F07557)", "linear-gradient(135deg,#4C9CF5,#3B75E8)", "linear-gradient(135deg,#E273C0,#B65BE0)", "linear-gradient(135deg,#F1B24A,#E28C2C)"];
var TU_BIAO_YAN_SE = ["#5B5BF7", "#23C6B3", "#FF9D5C", "#8B6CF6", "#3AA5FF", "#F06989", "#E8B34A"];
var GUAN_LI_YE_TI_MU = {
  ZongLan: ["运营数据中心", "实时掌握校园卡运行情况，让每一笔校园消费都有迹可循"],
  YongHu: ["用户与校园卡", "统一管理学生账户、开卡与挂失状态"],
  LiuShui: ["交易流水", "按时间追踪充值、消费与余额变化"],
  BangZhu: ["系统说明", "技术架构、命名规范与现场演示指引"]
};

/* -------------------- 基础工具 -------------------- */
function TuBiao(Ming) {
  return `<svg class="TuBiao" aria-hidden="true"><use href="#i-${Ming}"></use></svg>`;
}
function ZhuanYi(WenBen) {
  return String(WenBen === null || WenBen === undefined ? "" : WenBen)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function JinEWen(Fen) {
  const JueDui = Math.abs(Number(Fen) || 0);
  return `${Math.floor(JueDui / 100)}.${String(JueDui % 100).padStart(2, "0")}`;
}
function GeShiQianFenWen(WenBen) {
  const BuFen = String(WenBen).split(".");
  BuFen[0] = BuFen[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return BuFen.join(".");
}
function GeShiKaHao(KaHao) {
  const WenBen = String(KaHao || "");
  if (/^XY\d{8}$/.test(WenBen)) return `XY ${WenBen.slice(2, 6)} ${WenBen.slice(6)}`;
  return WenBen.replace(/(.{4})/g, "$1 ").trim();
}
function DangQianShiKe() {
  return new Date();
}
function BuLing(N) { return String(N).padStart(2, "0"); }
function RiQiWenBen(RiQi) {
  return `${RiQi.getFullYear()}-${BuLing(RiQi.getMonth() + 1)}-${BuLing(RiQi.getDate())}`;
}
function ShiKeZiFuChuan(ShiKe) {
  return new Date(ShiKe.getTime() - ShiKe.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function XinDeRiQi(PianYiTian) {
  const RiQi = DangQianShiKe();
  RiQi.setHours(0, 0, 0, 0);
  RiQi.setDate(RiQi.getDate() + (PianYiTian || 0));
  return RiQi;
}
function JieXiRiQiWenBen(WenBen) {
  const Bu = String(WenBen).slice(0, 10).split("-").map(Number);
  return new Date(Bu[0], Bu[1] - 1, Bu[2]);
}
function DangRiQianZhui(PianYiTian) {
  return RiQiWenBen(XinDeRiQi(PianYiTian));
}
function RiQiBiaoQian(RiQiWenBenCanShu) {
  const RiQi = JieXiRiQiWenBen(RiQiWenBenCanShu);
  const JinTian = XinDeRiQi(0);
  const ZuoRi = XinDeRiQi(-1);
  if (RiQi.getTime() === JinTian.getTime()) return "今天";
  if (RiQi.getTime() === ZuoRi.getTime()) return "昨天";
  const XingQi = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"][RiQi.getDay()];
  return `${RiQi.getMonth() + 1}月${RiQi.getDate()}日 ${XingQi}`;
}
function ShiJianJianDuan(ShiJian) {
  const Bu = String(ShiJian || "").split(" ");
  const RiQi = Bu[0];
  const ShiFen = Bu[1] || "";
  if (RiQi === DangRiQianZhui(0)) return `今天 ${ShiFen}`;
  if (RiQi === DangRiQianZhui(-1)) return `昨天 ${ShiFen}`;
  return `${String(RiQi).slice(5)} ${ShiFen}`;
}
function DangJianWenHou() {
  const XiaoShi = DangQianShiKe().getHours();
  if (XiaoShi < 6) return "夜深了";
  if (XiaoShi < 12) return "上午好";
  if (XiaoShi < 18) return "下午好";
  return "晚上好";
}
function JinRiRiQiWenBen() {
  const RiQi = DangQianShiKe();
  const XingQi = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"][RiQi.getDay()];
  return `${RiQi.getFullYear()}年${RiQi.getMonth() + 1}月${RiQi.getDate()}日 · ${XingQi}`;
}
function TouXiangYanSe(XingMing) {
  let Zong = 0;
  for (const Zi of String(XingMing || "星")) Zong += Zi.codePointAt(0);
  return TOU_XIANG_YAN_SE[Zong % TOU_XIANG_YAN_SE.length];
}
function XiaoTouXiangHTML(XingMing) {
  return `<span class="XiaoTouXiang" style="background:${TouXiangYanSe(XingMing)}">${ZhuanYi(String(XingMing || "星").slice(0, 1))}</span>`;
}

/* -------------------- 接口请求与提示 -------------------- */
async function QingQiu(DiZhi, FangShi = "GET", ShuJu = null) {
  const XuanXiang = { method: FangShi, headers: {}, credentials: "same-origin" };
  if (ShuJu !== null) {
    XuanXiang.headers["Content-Type"] = "application/json";
    XuanXiang.body = JSON.stringify(ShuJu);
  }
  let XiangYing;
  try {
    XiangYing = await fetch(DiZhi, XuanXiang);
  } catch (CuoWu) {
    throw new Error("无法连接本地服务，请确认 FuWuQi.py 正在运行。");
  }
  let Bao = null;
  try { Bao = await XiangYing.json(); } catch (CuoWu) { Bao = null; }
  if (!XiangYing.ok || !Bao || Bao.ChengGong === false) {
    if (XiangYing.status === 401 && DiZhi !== "/api/DengLu") {
      ZongZhuangTai.DangQianYongHu = null;
      XianShiDengLu();
    }
    throw new Error((Bao && Bao.XiaoXi) || `请求失败（${XiangYing.status}）`);
  }
  return Bao.ShuJu;
}
function TiShi(XiaoXi, Lei = "ChengGong") {
  const RongQi = document.getElementById("TingShiCeng");
  const JieDian = document.createElement("div");
  JieDian.className = `TingShi ${Lei}`;
  JieDian.innerHTML = `${TuBiao(Lei === "CuoWu" ? "x" : "check")}<span>${ZhuanYi(XiaoXi)}</span>`;
  RongQi.appendChild(JieDian);
  setTimeout(() => { if (JieDian.parentNode) JieDian.parentNode.removeChild(JieDian); }, 2800);
}
function KaiTanChuang(NeiRong, Lei = "") {
  document.getElementById("TanChuangCeng").innerHTML =
    `<div class="TanChuangZhao" onclick="ZheZhaoGuanBi(event)"><div class="TanChuangKa ${Lei}" onclick="ShiJianTingZhi(event)">${NeiRong}</div></div>`;
  document.body.classList.add("TanChuangKaiQi");
}
function ShiJianTingZhi(ShiJian) {
  ShiJian.stopPropagation();
}
function ZheZhaoGuanBi(ShiJian) {
  if (ShiJian.target.classList.contains("TanChuangZhao")) GuanBiTanChuang();
}
function GuanBiTanChuang() {
  document.getElementById("TanChuangCeng").innerHTML = "";
  document.body.classList.remove("TanChuangKaiQi");
}
document.addEventListener("keydown", function (ShiJian) {
  if (ShiJian.key === "Escape") GuanBiTanChuang();
});

/* -------------------- 登录页 -------------------- */
function XianShiDengLu() {
  document.getElementById("DengLuYe").hidden = false;
  document.getElementById("XueShengKe").hidden = true;
  document.getElementById("GuanLiKe").hidden = true;
  GuanBiTanChuang();
  document.getElementById("DengLuYe").innerHTML = `
  <div class="DengLuBeiJing">
    <div class="LiuGuang LiuGuangYi"></div>
    <div class="LiuGuang LiuGuangEr"></div>
    <div class="DengLuZuo">
      <div class="PinPaiBiao">
        <span class="PinPaiTuBiao">${TuBiao("logo")}</span>
        <div><b>星云校园卡</b><small>XINGYUN CAMPUS CARD</small></div>
      </div>
      <div>
        <div class="ZhuangShiXiao">${TuBiao("sparkle")} 智慧校园 · 一卡通行</div>
        <h1>一卡在手，<br><span>校园畅行。</span></h1>
        <p class="ZhuTiMiaoShu">把食堂、图书馆、超市与校园巴士装进一张轻盈的卡里，让每一次校园生活都更简单、更从容。</p>
        <div class="DengLuKaZhanShi">
          <div class="ZhanShiKa ZhanShiKaYi"></div>
          <div class="ZhanShiKa ZhanShiKaEr"></div>
          <div class="ZhanShiKa ZhanShiZhuKa">
            <div class="ZhanShiKaDing"><span>${TuBiao("logo")} 星云校园卡</span><em>STUDENT</em></div>
            <div class="ZhanShiKaYuE"><small>校园账户余额</small><strong>¥ 386<small>.50</small></strong></div>
            <div class="ZhanShiKaDi"><span>XY 2026 0101</span><span>林小满</span></div>
            <div class="ZhanShiKaHuan"></div>
          </div>
          <div class="ZhanShiFuPiao FuPiaoYi">
            <span class="FuPiaoTu">${TuBiao("check")}</span>
            <div><b>支付成功</b><small>学苑食堂 · ¥15.00</small></div>
          </div>
          <div class="ZhanShiFuPiao FuPiaoEr">
            <span class="FuPiaoTu Qing">${TuBiao("wallet")}</span>
            <div><b>充值到账</b><small>+ ¥200.00</small></div>
          </div>
        </div>
        <div class="MaiDianLieBiao">
          <span>${TuBiao("check")} 全场景消费</span>
          <span>${TuBiao("check")} 秒级充值与账单</span>
          <span>${TuBiao("check")} 挂失解挂一键完成</span>
        </div>
      </div>
      <div class="DengLuJiaoZhu">演示系统 · 数据保存在本地 data.dat · 支持离线运行</div>
    </div>
    <div class="DengLuYou">
      <form class="DengLuKa" onsubmit="ChuLiDengLu(event)">
        <div class="DengLuBiaoQian">欢迎回来</div>
        <h2>登录星云校园卡</h2>
        <p class="DengLuMiaoShu">输入账号，或选择下方演示身份一键进入</p>
        <label class="BiaoQian" for="DengLuZhangHao">账号</label>
        <div class="ShuRuKuang">${TuBiao("user")}<input id="DengLuZhangHao" autocomplete="username" placeholder="请输入账号" required></div>
        <label class="BiaoQian" for="DengLuMiMa">密码</label>
        <div class="ShuRuKuang">${TuBiao("lock")}<input id="DengLuMiMa" type="password" autocomplete="current-password" placeholder="请输入密码" required></div>
        <div id="DengLuCuoWu" class="CuoWuTiShi"></div>
        <button class="DengLuAnNiu" type="submit">登录系统 ${TuBiao("arrow")}</button>
        <div class="FenGeXian"><span>演示账号 · 一键体验</span></div>
        <div class="YiJianDengLuLie">
          <button type="button" class="YiJianAnNiu" onclick="YiJianDengLu('20260101')">
            <span class="YiJianTu XueSheng">${TuBiao("user")}</span><b>学生端</b><small>林小满</small>
          </button>
          <button type="button" class="YiJianAnNiu" onclick="YiJianDengLu('yewu01')">
            <span class="YiJianTu YeWu">${TuBiao("shield")}</span><b>业务员</b><small>yewu01</small>
          </button>
          <button type="button" class="YiJianAnNiu" onclick="YiJianDengLu('admin')">
            <span class="YiJianTu GuanLi">${TuBiao("chart")}</span><b>管理员</b><small>admin</small>
          </button>
        </div>
        <div class="DengLuJiao">演示账号密码均为 <b>123456</b> · 学生 20260101 / 业务员 yewu01 / 管理员 admin</div>
      </form>
    </div>
  </div>`;
}
function YiJianDengLu(ZhangHao) {
  document.getElementById("DengLuZhangHao").value = ZhangHao;
  document.getElementById("DengLuMiMa").value = "123456";
  ChuLiDengLuShuJu(ZhangHao, "123456");
}
async function ChuLiDengLu(ShiJian) {
  ShiJian.preventDefault();
  const ZhangHao = document.getElementById("DengLuZhangHao").value.trim();
  const MiMa = document.getElementById("DengLuMiMa").value;
  await ChuLiDengLuShuJu(ZhangHao, MiMa);
}
async function ChuLiDengLuShuJu(ZhangHao, MiMa) {
  const CuoWuJieDian = document.getElementById("DengLuCuoWu");
  if (CuoWuJieDian) CuoWuJieDian.textContent = "";
  try {
    const YongHu = await QingQiu("/api/DengLu", "POST", { ZhangHao: ZhangHao, MiMa: MiMa });
    ZongZhuangTai.DangQianYongHu = YongHu;
    await JinRuXiTong(YongHu, null);
  } catch (CuoWu) {
    if (CuoWuJieDian) CuoWuJieDian.textContent = CuoWu.message;
  }
}
async function DengChu() {
  try { await QingQiu("/api/DengChu", "POST", {}); } catch (CuoWu) { /* 忽略退出时的网络错误 */ }
  ZongZhuangTai.DangQianYongHu = null;
  window.location.href = "/";
}

/* -------------------- 进入系统与自动演示 -------------------- */
async function JinRuXiTong(YongHu, YanShi) {
  if (YongHu.JueSe === 3) {
    await XianShiXueShengKe(YanShi);
  } else {
    await XianShiGuanLiKe(YanShi);
  }
}
async function KaiShi() {
  const CanShu = new URLSearchParams(window.location.search);
  const YanShi = CanShu.get("YanShi");
  ZongZhuangTai.YanShi = YanShi;
  if (YanShi) {
    let ZhangHao = null;
    if (YanShi.indexOf("XueSheng") === 0) ZhangHao = "20260101";
    else if (YanShi.indexOf("YeWu") === 0) ZhangHao = "yewu01";
    else if (YanShi.indexOf("GuanLi") === 0) ZhangHao = "admin";
    if (ZhangHao) {
      try {
        const YongHu = await QingQiu("/api/DengLu", "POST", { ZhangHao: ZhangHao, MiMa: "123456" });
        ZongZhuangTai.DangQianYongHu = YongHu;
        await JinRuXiTong(YongHu, YanShi);
        return;
      } catch (CuoWu) {
        ZongZhuangTai.YanShi = null;
      }
    }
  }
  try {
    const YongHu = await QingQiu("/api/DangQian");
    ZongZhuangTai.DangQianYongHu = YongHu;
    await JinRuXiTong(YongHu, null);
  } catch (CuoWu) {
    XianShiDengLu();
  }
}

/* -------------------- 学生端 -------------------- */
async function XianShiXueShengKe(YanShi) {
  const YongHu = ZongZhuangTai.DangQianYongHu;
  if (!YongHu) { XianShiDengLu(); return; }
  document.getElementById("DengLuYe").hidden = true;
  document.getElementById("GuanLiKe").hidden = true;
  document.getElementById("XueShengKe").hidden = false;
  try {
    const LiuShuiJieGuo = await QingQiu("/api/LiuShui");
    ZongZhuangTai.LiuShuiLieBiao = LiuShuiJieGuo.LiuShuiLieBiao || [];
  } catch (CuoWu) {
    ZongZhuangTai.LiuShuiLieBiao = [];
  }
  ZongZhuangTai.DangQianYe = YanShi === "XueShengZhangDan" ? "ZhangDan" : (YanShi === "XueShengWoDe" ? "WoDe" : "ShouYe");
  document.getElementById("XueShengKe").innerHTML = `
  <div class="WuTaiGuang WuTaiGuangYi"></div>
  <div class="WuTaiGuang WuTaiGuangEr"></div>
  <div class="XueShengWuTai">
    <section class="WuTaiZuo">
      <div class="PinPaiBiao PinPaiBai">
        <span class="PinPaiTuBiao">${TuBiao("logo")}</span>
        <div><b>星云校园卡</b><small>XINGYUN CAMPUS CARD</small></div>
      </div>
      <div class="WuTaiZhuTi">
        <div class="WuTaiXiaoPian">CAMPUS LIFE · 手机里的校园生活</div>
        <h2>一张卡，<br>连接你的<span>整个校园</span>。</h2>
        <p>把用卡场景装进手机：食堂扫码、图书馆门禁、校园巴士、超市购物，一处余额，处处通行。</p>
        <div class="WuTaiGongNeng">
          <div class="WuTaiGongNengKa">${TuBiao("scan")}<b>扫码即付</b><small>食堂 / 超市 / 校车</small></div>
          <div class="WuTaiGongNengKa">${TuBiao("wallet")}<b>随手充值</b><small>余额与账单实时同步</small></div>
          <div class="WuTaiGongNengKa">${TuBiao("shield")}<b>安心挂失</b><small>一键停用，随时恢复</small></div>
        </div>
      </div>
      <div class="WuTaiJiaoZhu"><span class="LvDian"></span> 已连接本地服务 · 演示账号：${ZhuanYi(YongHu.XingMing)}（${ZhuanYi(YongHu.ZhangHao)}）</div>
    </section>
    <section class="ShouJiQu">
      <div class="ShouJiKuang">
        <div class="ShouJiPing">
          <div class="ShouJiZhuangTaiLan">
            <span id="ZhuangTaiShiJian">${BuLing(DangQianShiKe().getHours())}:${BuLing(DangQianShiKe().getMinutes())}</span>
            <span class="ZhuangTaiTu">${TuBiao("signal")}${TuBiao("wifi")}${TuBiao("battery")}</span>
          </div>
          <div id="ShouJiNeiRong" class="ShouJiNeiRong"></div>
          <nav id="DiBuDaoHang" class="DiBuDaoHang"></nav>
        </div>
      </div>
    </section>
  </div>`;
  XuanRanXueShengYe();
  if (YanShi === "XueShengChongZhi") setTimeout(KaiChongZhiTanChuang, 220);
  if (YanShi === "XueShengSaoMa") setTimeout(KaiSaoMaTanChuang, 220);
}
function SuanYueDuHuiZong(LiuShui) {
  const Yue = DangQianShiKe().getFullYear() + "-" + BuLing(DangQianShiKe().getMonth() + 1);
  const HuiZong = { XiaoFeiFen: 0, ChongZhiFen: 0, XiaoFeiBiShu: 0, ChongZhiBiShu: 0, BiShu: 0 };
  for (const Xiang of (LiuShui || [])) {
    if (!String(Xiang.ShiJian).startsWith(Yue)) continue;
    if (Xiang.LeiXing === "XiaoFei") { HuiZong.XiaoFeiFen += Xiang.JinEFen; HuiZong.XiaoFeiBiShu++; }
    else { HuiZong.ChongZhiFen += Xiang.JinEFen; HuiZong.ChongZhiBiShu++; }
    HuiZong.BiShu++;
  }
  return HuiZong;
}
function XuanRanXueShengYe() {
  const RongQi = document.getElementById("ShouJiNeiRong");
  if (!RongQi) return;
  const Ye = ZongZhuangTai.DangQianYe;
  if (Ye === "ZhangDan") RongQi.innerHTML = XueShengZhangDanHTML();
  else if (Ye === "WoDe") RongQi.innerHTML = XueShengWoDeHTML();
  else RongQi.innerHTML = XueShengShouYeHTML();
  document.getElementById("DiBuDaoHang").innerHTML = `
    <button class="DaoHangXiang ${Ye === "ShouYe" ? "HuoDong" : ""}" onclick="QieHuanYe('ShouYe')">${TuBiao("home")}<span>首页</span></button>
    <button class="DaoHangXiang ${Ye === "ZhangDan" ? "HuoDong" : ""}" onclick="QieHuanYe('ZhangDan')">${TuBiao("list")}<span>账单</span></button>
    <button class="DaoHangXiang ${Ye === "WoDe" ? "HuoDong" : ""}" onclick="QieHuanYe('WoDe')">${TuBiao("user")}<span>我的</span></button>`;
  RongQi.scrollTop = 0;
}
function QieHuanYe(Ye) {
  ZongZhuangTai.DangQianYe = Ye;
  XuanRanXueShengYe();
}
function ZhangDanHangHTML(Xiang, MoShi) {
  const Lei = FEN_LEI_LEI[Xiang.FenLei] || "QiTa";
  const TuMing = FEN_LEI_TU_BIAO[Xiang.FenLei] || "card";
  const FuBiaoTi = MoShi === "ZhangDan"
    ? `${ZhuanYi(Xiang.FenLei)} · 余额 ¥${GeShiQianFenWen(Xiang.YuE)}`
    : `${ZhuanYi(Xiang.FenLei)} · ${ShiJianJianDuan(Xiang.ShiJian)}`;
  const FuHao = Xiang.LeiXing === "ChongZhi" ? "+" : "-";
  return `<div class="ZhangDanHang">
    <div class="ZhangDanTu ${Lei}">${TuBiao(TuMing)}</div>
    <div class="ZhangDanZhong"><b>${ZhuanYi(Xiang.ShangHu)}</b><small>${FuBiaoTi}</small></div>
    <div class="ZhangDanJinE ${Xiang.LeiXing === "ChongZhi" ? "Jia" : "Jian"}">${FuHao}¥${Xiang.JinE}</div>
  </div>`;
}
function XueShengShouYeHTML() {
  const YongHu = ZongZhuangTai.DangQianYongHu;
  const LiuShui = ZongZhuangTai.LiuShuiLieBiao || [];
  const HuiZong = SuanYueDuHuiZong(LiuShui);
  const YiGuaShi = YongHu.YouKa && YongHu.ZhuangTai === 2;
  if (!YongHu.YouKa) {
    return `<div class="YeTou"><div><div class="HuiYing">${DangJianWenHou()}，${ZhuanYi(YongHu.XingMing)}</div><div class="YeTouFu">欢迎回到星云校园卡</div></div><span class="TouBuYuanAn">${TuBiao("bell")}</span></div>
    <section class="WeiKaiKaKa">${TuBiao("card")}<h3>尚未开通校园卡</h3><p>请前往校园卡服务中心，由业务员为你的账号开通校园卡后再使用充值、消费等功能。</p><span>你的账号：${ZhuanYi(YongHu.ZhangHao)}</span></section>
    <section class="YueDuKa"><div class="YueDuTou"><h3>本月用卡概览</h3><small>0 笔交易</small></div><div class="YueDuShuJu"><div class="YueDuXiang"><span>本月消费</span><b>¥0.00</b></div><div class="YueDuXiang"><span>本月充值</span><b class="LvWen">¥0.00</b></div><div class="YueDuXiang"><span>当前余额</span><b>—</b></div></div></section>`;
  }
  const YuEBuFen = String(YongHu.YuE).split(".");
  const ZuiJin = LiuShui.slice(0, 4);
  return `<div class="YeTou">
      <div><div class="HuiYing">${DangJianWenHou()}，${ZhuanYi(YongHu.XingMing)}</div><div class="YeTouFu">欢迎回到星云校园卡</div></div>
      <button class="TongZhiAnNiu" onclick="TiShi('暂无新的消息提醒')">${TuBiao("bell")}<i class="HongDian"></i></button>
    </div>
    <section class="XiaoYuanKaKa ${YiGuaShi ? "KaYiGuaShi" : ""}">
      <div class="KaHuan"></div><div class="KaHuan KaHuanEr"></div><div class="KaGuangBan"></div>
      <div class="KaDingBu"><div class="KaPinPai">${TuBiao("logo")} 星云校园卡</div><div class="KaFenLei">CAMPUS CARD</div></div>
      <div class="KaZhongBu">
        <div class="KaYuEBiaoQian">校园账户余额（元）</div>
        <div class="KaYuE">¥ <span class="KaZhengShu">${GeShiQianFenWen(YuEBuFen[0])}</span><small>.${YuEBuFen[1] || "00"}</small></div>
      </div>
      <div class="KaDiBu">
        <div class="KaXinXi"><small>卡号</small><b>${GeShiKaHao(YongHu.KaHao)}</b></div>
        <div class="KaXinXi"><small>持卡人</small><b>${ZhuanYi(YongHu.XingMing)}</b></div>
        <div class="KaZhuangTai ${YiGuaShi ? "GuaShi" : ""}"><i></i>${YiGuaShi ? "已挂失" : "正常使用"}</div>
      </div>
    </section>
    <section class="KuaiJieCaoZuo">
      <button class="KuaiJieXiang" onclick="KaiChongZhiTanChuang()"><span class="KuaiJieTu KuaiJieZi">${TuBiao("plus")}</span><span>充值</span></button>
      <button class="KuaiJieXiang" onclick="KaiSaoMaTanChuang()"><span class="KuaiJieTu KuaiJieQing">${TuBiao("qr")}</span><span>付款码</span></button>
      <button class="KuaiJieXiang" onclick="QieHuanYe('ZhangDan')"><span class="KuaiJieTu KuaiJieLan">${TuBiao("receipt")}</span><span>账单</span></button>
      <button class="KuaiJieXiang" onclick="${YiGuaShi ? "JieGuaKaZhiXing()" : "KaiGuaShiTanChuang()"}"><span class="KuaiJieTu KuaiJieHong">${TuBiao("shield")}</span><span>${YiGuaShi ? "解挂" : "挂失"}</span></button>
    </section>
    <section class="YueDuKa">
      <div class="YueDuTou"><h3>本月用卡概览</h3><small>${HuiZong.BiShu} 笔交易</small></div>
      <div class="YueDuShuJu">
        <div class="YueDuXiang"><span>本月消费</span><b>¥${JinEWen(HuiZong.XiaoFeiFen)}</b></div>
        <div class="YueDuXiang"><span>本月充值</span><b class="LvWen">¥${JinEWen(HuiZong.ChongZhiFen)}</b></div>
        <div class="YueDuXiang"><span>消费次数</span><b>${HuiZong.XiaoFeiBiShu}<small> 次</small></b></div>
      </div>
    </section>
    <section class="ZhangDanQu">
      <div class="QuTou"><h3>最近账单</h3><button class="WenZiAnNiu" onclick="QieHuanYe('ZhangDan')">查看全部 ${TuBiao("arrow")}</button></div>
      <div class="ZhangDanKa">${ZuiJin.length ? ZuiJin.map((Xiang) => ZhangDanHangHTML(Xiang, "ShouYe")).join("") : `<div class="KongZhuangTai">${TuBiao("receipt")}还没有交易记录</div>`}</div>
    </section>`;
}
function XueShengZhangDanHTML() {
  const LiuShui = ZongZhuangTai.LiuShuiLieBiao || [];
  const HuiZong = SuanYueDuHuiZong(LiuShui);
  const GuoLv = LiuShui.filter((Xiang) => ZongZhuangTai.ZhangDanShaixuan === "QuanBu" || Xiang.LeiXing === ZongZhuangTai.ZhangDanShaixuan);
  const FenZuLieBiao = [];
  for (const Xiang of GuoLv) {
    const RiQi = String(Xiang.ShiJian).slice(0, 10);
    let Zu = FenZuLieBiao.find((DuiXiang) => DuiXiang.RiQi === RiQi);
    if (!Zu) { Zu = { RiQi: RiQi, LieBiao: [], XiaoFeiFen: 0, ChongZhiFen: 0 }; FenZuLieBiao.push(Zu); }
    Zu.LieBiao.push(Xiang);
    if (Xiang.LeiXing === "XiaoFei") Zu.XiaoFeiFen += Xiang.JinEFen; else Zu.ChongZhiFen += Xiang.JinEFen;
  }
  FenZuLieBiao.sort((A, B) => B.RiQi.localeCompare(A.RiQi));
  const ShaiXuanXiang = [["QuanBu", "全部"], ["XiaoFei", "消费"], ["ChongZhi", "充值"]];
  return `<div class="YeTou">
      <div><div class="YeBiaoTi">账单明细</div><div class="YeTouFu">每一笔校园消费，都清清楚楚</div></div>
      <button class="TouBuYuanAn" onclick="QieHuanYe('ShouYe')" aria-label="返回首页">${TuBiao("home")}</button>
    </div>
    <section class="ZhangDanZongLan">
      <div class="ZongLanXiang"><small>本月支出</small><b>¥${JinEWen(HuiZong.XiaoFeiFen)}</b><span>${HuiZong.XiaoFeiBiShu} 笔消费</span></div>
      <div class="ZongLanXiang"><small>本月充值</small><b>+¥${JinEWen(HuiZong.ChongZhiFen)}</b><span>${HuiZong.ChongZhiBiShu} 笔充值</span></div>
      <div class="ZongLanZhuangShi">${TuBiao("sparkle")}</div>
    </section>
    <div class="ShaiXuanTiao">
      ${ShaiXuanXiang.map(([Jian, Ming]) => `<button class="ShaiXuanAn ${ZongZhuangTai.ZhangDanShaixuan === Jian ? "HuoDong" : ""}" onclick="QieHuanZhangDanShaixuan('${Jian}')">${Ming}</button>`).join("")}
    </div>
    <div class="FenZuLieBiao">
      ${FenZuLieBiao.length ? FenZuLieBiao.map((Zu) => `
        <div class="FenZu">
          <div class="FenZuBiaoTou"><b>${RiQiBiaoQian(Zu.RiQi)}</b><span class="FenZuZhi">${Zu.XiaoFeiFen ? `消费 ¥${JinEWen(Zu.XiaoFeiFen)}` : ""}${Zu.XiaoFeiFen && Zu.ChongZhiFen ? " · " : ""}${Zu.ChongZhiFen ? `充值 +¥${JinEWen(Zu.ChongZhiFen)}` : ""}</span></div>
          <div class="ZhangDanKa">${Zu.LieBiao.map((Xiang) => ZhangDanHangHTML(Xiang, "ZhangDan")).join("")}</div>
        </div>`).join("") : `<div class="KongZhuangTai">${TuBiao("receipt")}还没有符合条件的账单</div>`}
    </div>`;
}
function QieHuanZhangDanShaixuan(Jian) {
  ZongZhuangTai.ZhangDanShaixuan = Jian;
  XuanRanXueShengYe();
}
function XueShengWoDeHTML() {
  const YongHu = ZongZhuangTai.DangQianYongHu;
  return `<div class="YeTou"><div><div class="YeBiaoTi">我的</div><div class="YeTouFu">账户与校园卡信息</div></div></div>
    <section class="GeRenKa">
      <div class="DaTouXiang" style="background:${TouXiangYanSe(YongHu.XingMing)}">${ZhuanYi(YongHu.XingMing.slice(0, 1))}</div>
      <div class="GeRenWenZi"><h3>${ZhuanYi(YongHu.XingMing)}</h3><p>账号 ${ZhuanYi(YongHu.ZhangHao)} · 用户编号 ${YongHu.BianHao}</p></div>
      <span class="JueSePian XueSheng">${ZhuanYi(YongHu.JueSeMing)}</span>
    </section>
    <div class="XinXiKa">
      <div class="XinXiHang"><span>${TuBiao("card")} 校园卡号</span><b>${YongHu.YouKa ? GeShiKaHao(YongHu.KaHao) : "未开卡"}</b></div>
      <div class="XinXiHang"><span>${TuBiao("shield")} 卡片状态</span><b>${YongHu.YouKa ? ZhuanYi(YongHu.ZhuangTaiMing) : "未开卡"}</b></div>
      <div class="XinXiHang"><span>${TuBiao("wallet")} 账户余额</span><b>${YongHu.YouKa ? "¥" + YongHu.YuE : "—"}</b></div>
    </div>
    <div class="CaoZuoLieBiao">
      <button class="CaoZuoHang" onclick="KaiXiuGaiMiMaTanChuang()"><span>${TuBiao("lock")} 修改登录密码</span>${TuBiao("arrow")}</button>
      <button class="CaoZuoHang" onclick="QieHuanYe('ShouYe')"><span>${TuBiao("home")} 返回首页</span>${TuBiao("arrow")}</button>
      <button class="CaoZuoHang HongWen" onclick="DengChu()"><span>${TuBiao("logout")} 退出登录</span>${TuBiao("arrow")}</button>
    </div>`;
}

/* -------------------- 学生端弹窗与操作 -------------------- */
function KaiChongZhiTanChuang() {
  const YongHu = ZongZhuangTai.DangQianYongHu;
  if (!YongHu.YouKa) { TiShi("请先开通校园卡后再充值。", "CuoWu"); return; }
  if (YongHu.ZhuangTai === 2) { TiShi("校园卡已挂失，请先解挂。", "CuoWu"); return; }
  LinShiZhuangTai.ChongZhiFen = 10000;
  LinShiZhuangTai.ZhiFuFangShi = "微信支付";
  LinShiZhuangTai.ZhengZaiTiJiao = false;
  KaiTanChuang(`
    <div class="TanChuangTou"><div><div class="TanChuangBiao">校园卡充值</div><div class="TanChuangFu">为 ${ZhuanYi(YongHu.XingMing)} 的校园卡充值</div></div><button class="GuanBiAnNiu" onclick="GuanBiTanChuang()">${TuBiao("x")}</button></div>
    <div class="ChongZhiYuE"><span>当前余额</span><b>¥${YongHu.YuE}</b></div>
    <label class="BiaoQian">选择充值金额</label>
    <div class="JinEXuanZe">
      ${[50, 100, 200, 500].map((Yuan) => `<button type="button" class="JinEChip ${Yuan === 100 ? "XuanZhong" : ""}" data-fen="${Yuan * 100}" onclick="XuanZeJinE(${Yuan * 100})">¥${Yuan}</button>`).join("")}
    </div>
    <div class="ZiDingYiJinE"><span>¥</span><input id="ChongZhiJinE" inputmode="decimal" value="100.00" oninput="ChongZhiShuRu(event)" aria-label="自定义充值金额"></div>
    <label class="BiaoQian">支付方式</label>
    <div class="ZhiFuFangShiLie">
      ${["微信支付", "支付宝", "银行卡"].map((FangShi) => `<button type="button" class="ZhiFuFangAn ${FangShi === "微信支付" ? "XuanZhong" : ""}" data-fangshi="${FangShi}" onclick="XuanZeZhiFuFangShi('${FangShi}')">${FangShi}</button>`).join("")}
    </div>
    <div class="DingDanHang"><span>到账金额 <em>实时到账</em></span><b id="ChongZhiDaoZhang">¥100.00</b></div>
    <button class="ZhuYaoAnNiu" id="ChongZhiTiJiao" onclick="QueRenChongZhi()">确认充值 ¥100.00</button>`);
}
function XuanZeJinE(Fen) {
  LinShiZhuangTai.ChongZhiFen = Fen;
  const ShuRu = document.getElementById("ChongZhiJinE");
  if (ShuRu) ShuRu.value = (Fen / 100).toFixed(2);
  document.querySelectorAll(".JinEChip").forEach((AnNiu) => AnNiu.classList.toggle("XuanZhong", Number(AnNiu.dataset.fen) === Fen));
  GengXinChongZhiHuiZong();
}
function ChongZhiShuRu(ShiJian) {
  const WenBen = ShiJian.target.value.trim();
  const Fen = Math.round(Number(WenBen) * 100);
  LinShiZhuangTai.ChongZhiFen = Number.isFinite(Fen) && Fen > 0 ? Fen : 0;
  document.querySelectorAll(".JinEChip").forEach((AnNiu) => AnNiu.classList.toggle("XuanZhong", Number(AnNiu.dataset.fen) === LinShiZhuangTai.ChongZhiFen));
  GengXinChongZhiHuiZong();
}
function GengXinChongZhiHuiZong() {
  const Fen = LinShiZhuangTai.ChongZhiFen;
  const DaoZhang = document.getElementById("ChongZhiDaoZhang");
  const AnNiu = document.getElementById("ChongZhiTiJiao");
  if (DaoZhang) DaoZhang.textContent = Fen > 0 ? `¥${(Fen / 100).toFixed(2)}` : "¥ --";
  if (AnNiu) { AnNiu.textContent = Fen > 0 ? `确认充值 ¥${(Fen / 100).toFixed(2)}` : "请输入充值金额"; AnNiu.disabled = Fen <= 0 || LinShiZhuangTai.ZhengZaiTiJiao; }
}
function XuanZeZhiFuFangShi(FangShi) {
  LinShiZhuangTai.ZhiFuFangShi = FangShi;
  document.querySelectorAll(".ZhiFuFangAn").forEach((AnNiu) => AnNiu.classList.toggle("XuanZhong", AnNiu.dataset.fangshi === FangShi));
}
async function QueRenChongZhi() {
  if (LinShiZhuangTai.ZhengZaiTiJiao) return;
  const ShuRu = document.getElementById("ChongZhiJinE");
  const JinE = ShuRu ? ShuRu.value.trim() : "";
  if (!JinE) { TiShi("请输入充值金额。", "CuoWu"); return; }
  LinShiZhuangTai.ZhengZaiTiJiao = true;
  const AnNiu = document.getElementById("ChongZhiTiJiao");
  if (AnNiu) { AnNiu.disabled = true; AnNiu.textContent = "正在充值……"; }
  try {
    const JieGuo = await QingQiu("/api/ChongZhi", "POST", { JinE: JinE, FangShi: LinShiZhuangTai.ZhiFuFangShi });
    ZongZhuangTai.DangQianYongHu = JieGuo;
    await ShuaxinXueShengLiuShui();
    GuanBiTanChuang();
    XuanRanXueShengYe();
    TiShi(`充值成功，当前余额 ¥${JieGuo.YuE}`, "ChengGong");
  } catch (CuoWu) {
    TiShi(CuoWu.message, "CuoWu");
    LinShiZhuangTai.ZhengZaiTiJiao = false;
    if (AnNiu) { AnNiu.disabled = false; GengXinChongZhiHuiZong(); }
  }
}
async function ShuaxinXueShengLiuShui() {
  try {
    const LiuShuiJieGuo = await QingQiu("/api/LiuShui");
    ZongZhuangTai.LiuShuiLieBiao = LiuShuiJieGuo.LiuShuiLieBiao || [];
  } catch (CuoWu) { /* 保留旧数据 */ }
}
function ShengChengErWeiMa(WenBen) {
  const ChiCun = 25, JinZhi = 6, BianJu = 12, Zong = ChiCun * JinZhi + BianJu * 2;
  const Ju = Array.from({ length: ChiCun }, () => Array(ChiCun).fill(0));
  const BaoLiu = Array.from({ length: ChiCun }, () => Array(ChiCun).fill(false));
  const WenBenZhuanHuan = String(WenBen || "XINGYUN");
  let ZhongZi = 2166136261;
  for (const Zi of WenBenZhuanHuan) ZhongZi = Math.imul(ZhongZi ^ Zi.charCodeAt(0), 16777619) >>> 0;
  function XiaYiSuiJi() { ZhongZi = (Math.imul(ZhongZi, 1664525) + 1013904223) >>> 0; return ZhongZi / 4294967296; }
  function HuaKaoDian(X, Y) {
    for (let YY = 0; YY < 7; YY++) for (let XX = 0; XX < 7; XX++) {
      const Wai = XX === 0 || XX === 6 || YY === 0 || YY === 6;
      const Zhong = XX >= 2 && XX <= 4 && YY >= 2 && YY <= 4;
      Ju[Y + YY][X + XX] = (Wai || Zhong) ? 1 : 0;
      BaoLiu[Y + YY][X + XX] = true;
    }
  }
  HuaKaoDian(0, 0); HuaKaoDian(18, 0); HuaKaoDian(0, 18);
  for (let I = 8; I < 17; I++) { Ju[6][I] = I % 2 === 0 ? 1 : 0; BaoLiu[6][I] = true; Ju[I][6] = I % 2 === 0 ? 1 : 0; BaoLiu[I][6] = true; }
  for (let Hang = 0; Hang < ChiCun; Hang++) for (let Lie = 0; Lie < ChiCun; Lie++) {
    if (!BaoLiu[Hang][Lie] && XiaYiSuiJi() < 0.46) Ju[Hang][Lie] = 1;
  }
  let FangKuai = "";
  for (let Hang = 0; Hang < ChiCun; Hang++) for (let Lie = 0; Lie < ChiCun; Lie++) {
    if (Ju[Hang][Lie]) FangKuai += `<rect x="${BianJu + Lie * JinZhi}" y="${BianJu + Hang * JinZhi}" width="${JinZhi}" height="${JinZhi}" rx="1.2"/>`;
  }
  return `<svg viewBox="0 0 ${Zong} ${Zong}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="演示付款码"><rect width="${Zong}" height="${Zong}" fill="#fff"/><g fill="#151A3D">${FangKuai}</g><rect x="${Zong / 2 - 19}" y="${Zong / 2 - 19}" width="38" height="38" rx="10" fill="#fff"/><rect x="${Zong / 2 - 15}" y="${Zong / 2 - 15}" width="30" height="30" rx="8" fill="#5654F4"/><text x="${Zong / 2}" y="${Zong / 2 + 7}" text-anchor="middle" font-size="19" font-weight="700" fill="#fff" font-family="Microsoft YaHei">星</text></svg>`;
}
function KaiSaoMaTanChuang() {
  const YongHu = ZongZhuangTai.DangQianYongHu;
  if (!YongHu.YouKa) { TiShi("请先开通校园卡后再使用付款码。", "CuoWu"); return; }
  if (YongHu.ZhuangTai === 2) { TiShi("校园卡已挂失，请先解挂。", "CuoWu"); return; }
  KaiTanChuang(`
    <div class="TanChuangTou"><div><div class="TanChuangBiao">校园卡付款码</div><div class="TanChuangFu">向校园商户出示，或体验模拟商户扣款</div></div><button class="GuanBiAnNiu" onclick="GuanBiTanChuang()">${TuBiao("x")}</button></div>
    <div class="FuKuanKa">
      <div class="FuKuanKaTou"><span>${TuBiao("logo")} 星云校园卡 · 付款码</span><small>DEMO PAY</small></div>
      <div class="ErWeiMaHe">${ShengChengErWeiMa(YongHu.KaHao)}</div>
      <div class="FuKuanKaDi"><b>${ZhuanYi(YongHu.XingMing)}</b><span>${GeShiKaHao(YongHu.KaHao)}</span></div>
      <div class="FuKuanTiShi">${TuBiao("shield")} 校园账户余额 ¥${YongHu.YuE} · 已开启账户保护</div>
    </div>
    <div class="MoNiKuang">
      <div class="MoNiBiao">${TuBiao("sparkle")} 演示：模拟商户扫码扣款</div>
      <div class="MoNiHang">
        <select id="SaoMaShangHu" onchange="GengXinSaoMaShangHu(event)" aria-label="选择商户">
          ${SHANG_HU_XUAN_XIANG.map((XuanXiang, XuHao) => `<option value="${XuHao}">${XuanXiang.ShangHu} · ${XuanXiang.FenLei}</option>`).join("")}
        </select>
        <input id="SaoMaJinE" value="15.00" inputmode="decimal" oninput="GengXinSaoMaJinE(event)" aria-label="消费金额">
      </div>
      <button class="ZhuYaoAnNiu" id="SaoMaTiJiao" onclick="QueRenSaoMaKouKuan()">模拟扣款 ¥15.00</button>
    </div>`);
}
function GengXinSaoMaShangHu() {
  const XuanZe = document.getElementById("SaoMaShangHu");
  const XuHao = Number(XuanZe.value) || 0;
  const XuanXiang = SHANG_HU_XUAN_XIANG[XuHao] || SHANG_HU_XUAN_XIANG[0];
  const AnNiu = document.getElementById("SaoMaTiJiao");
  const JinE = (document.getElementById("SaoMaJinE") || {}).value || "";
  if (AnNiu) AnNiu.textContent = `模拟扣款 ¥${JinE} · ${XuanXiang.ShangHu}`;
}
function GengXinSaoMaJinE() {
  const JinE = (document.getElementById("SaoMaJinE") || {}).value || "";
  const AnNiu = document.getElementById("SaoMaTiJiao");
  const XuanZe = document.getElementById("SaoMaShangHu");
  if (AnNiu) AnNiu.textContent = `模拟扣款 ¥${JinE} · ${XuanZe ? SHANG_HU_XUAN_XIANG[Number(XuanZe.value) || 0].ShangHu : "校园商户"}`;
}
async function QueRenSaoMaKouKuan() {
  const XuanZe = document.getElementById("SaoMaShangHu");
  const ShuRu = document.getElementById("SaoMaJinE");
  const AnNiu = document.getElementById("SaoMaTiJiao");
  const XuanXiang = SHANG_HU_XUAN_XIANG[Number(XuanZe.value) || 0] || SHANG_HU_XUAN_XIANG[0];
  const JinE = ShuRu.value.trim();
  if (!JinE) { TiShi("请输入消费金额。", "CuoWu"); return; }
  if (AnNiu) { AnNiu.disabled = true; AnNiu.textContent = "正在支付……"; }
  try {
    const JieGuo = await QingQiu("/api/XiaoFei", "POST", { JinE: JinE, ShangHu: XuanXiang.ShangHu, FenLei: XuanXiang.FenLei });
    ZongZhuangTai.DangQianYongHu = JieGuo;
    await ShuaxinXueShengLiuShui();
    GuanBiTanChuang();
    XuanRanXueShengYe();
    TiShi(`支付成功 · ${XuanXiang.ShangHu} ¥${JinE}`, "ChengGong");
  } catch (CuoWu) {
    TiShi(CuoWu.message, "CuoWu");
    if (AnNiu) { AnNiu.disabled = false; GengXinSaoMaJinE(); }
  }
}
function KaiGuaShiTanChuang() {
  const YongHu = ZongZhuangTai.DangQianYongHu;
  if (!YongHu.YouKa) { TiShi("请先开通校园卡。", "CuoWu"); return; }
  KaiTanChuang(`
    <div class="TanChuangTou"><div><div class="TanChuangBiao">挂失校园卡</div><div class="TanChuangFu">挂失后立即暂停用卡功能</div></div><button class="GuanBiAnNiu" onclick="GuanBiTanChuang()">${TuBiao("x")}</button></div>
    <div class="GuaShiKaPian">
      <div class="GuaShiTu">${TuBiao("shield")}</div>
      <h3>确认挂失这张校园卡？</h3>
      <p>挂失后将暂停充值、消费等用卡功能；找到卡片后可在首页一键解挂。</p>
      <div class="KaHaoXianShi">${GeShiKaHao(YongHu.KaHao)}</div>
    </div>
    <div class="TanChuangAnNiuLie"><button class="CiYaoAnNiu" onclick="GuanBiTanChuang()">暂不挂失</button><button class="ZhuYaoAnNiu WeiHong" onclick="QueRenGuaShi()">确认挂失</button></div>`);
}
async function QueRenGuaShi() {
  try {
    const JieGuo = await QingQiu("/api/GuaShi", "POST", {});
    ZongZhuangTai.DangQianYongHu = JieGuo;
    GuanBiTanChuang();
    XuanRanXueShengYe();
    TiShi("校园卡已挂失，用卡功能已暂停。", "ChengGong");
  } catch (CuoWu) { TiShi(CuoWu.message, "CuoWu"); }
}
async function JieGuaKaZhiXing() {
  try {
    const JieGuo = await QingQiu("/api/JieGua", "POST", {});
    ZongZhuangTai.DangQianYongHu = JieGuo;
    XuanRanXueShengYe();
    TiShi("校园卡已恢复正常使用。", "ChengGong");
  } catch (CuoWu) { TiShi(CuoWu.message, "CuoWu"); }
}
function KaiXiuGaiMiMaTanChuang() {
  KaiTanChuang(`
    <div class="TanChuangTou"><div><div class="TanChuangBiao">修改登录密码</div><div class="TanChuangFu">密码长度为 1—20 位，不含空白字符</div></div><button class="GuanBiAnNiu" onclick="GuanBiTanChuang()">${TuBiao("x")}</button></div>
    <label class="BiaoQian" for="JiuMiMa">原密码</label>
    <div class="ShuRuKuang">${TuBiao("lock")}<input id="JiuMiMa" type="password" placeholder="请输入原密码"></div>
    <label class="BiaoQian" for="XinMiMa">新密码</label>
    <div class="ShuRuKuang">${TuBiao("lock")}<input id="XinMiMa" type="password" placeholder="请输入新密码"></div>
    <label class="BiaoQian" for="QueRenXinMiMa">确认新密码</label>
    <div class="ShuRuKuang">${TuBiao("lock")}<input id="QueRenXinMiMa" type="password" placeholder="请再次输入新密码"></div>
    <button class="ZhuYaoAnNiu" style="margin-top:18px" onclick="QueRenXiuGaiMiMa()">保存新密码</button>`);
}
async function QueRenXiuGaiMiMa() {
  const JiuMiMa = document.getElementById("JiuMiMa").value;
  const XinMiMa = document.getElementById("XinMiMa").value;
  const QueRenXinMiMa = document.getElementById("QueRenXinMiMa").value;
  if (XinMiMa !== QueRenXinMiMa) { TiShi("两次输入的新密码不一致。", "CuoWu"); return; }
  try {
    await QingQiu("/api/XiuGaiMiMa", "POST", { JiuMiMa: JiuMiMa, XinMiMa: XinMiMa });
    GuanBiTanChuang();
    TiShi("密码修改成功。", "ChengGong");
  } catch (CuoWu) { TiShi(CuoWu.message, "CuoWu"); }
}

/* -------------------- 管理端 -------------------- */
async function JiaZaiGuanLiShuJu() {
  const [ZongLanJieGuo, YongHuJieGuo, LiuShuiJieGuo] = await Promise.all([
    QingQiu("/api/ZongLan"), QingQiu("/api/YongHuLieBiao"), QingQiu("/api/LiuShui")
  ]);
  ZongZhuangTai.ZongLanShuJu = ZongLanJieGuo;
  ZongZhuangTai.YongHuLieBiao = YongHuJieGuo.YongHuLieBiao || [];
  ZongZhuangTai.LiuShuiLieBiao = LiuShuiJieGuo.LiuShuiLieBiao || [];
}
async function ShuaxinGuanLiShuJu() {
  await JiaZaiGuanLiShuJu();
  XuanRanGuanLiNeiRong();
}
async function XianShiGuanLiKe(YanShi) {
  const YongHu = ZongZhuangTai.DangQianYongHu;
  if (!YongHu) { XianShiDengLu(); return; }
  document.getElementById("DengLuYe").hidden = true;
  document.getElementById("XueShengKe").hidden = true;
  document.getElementById("GuanLiKe").hidden = false;
  ZongZhuangTai.GuanLiYe = YanShi === "GuanLiYongHu" || YanShi === "YeWuYongHu" ? "YongHu"
    : YanShi === "GuanLiLiuShui" || YanShi === "YeWuLiuShui" ? "LiuShui"
      : YanShi === "GuanLiBangZhu" ? "BangZhu" : "ZongLan";
  ZongZhuangTai.YongHuYe = 1;
  ZongZhuangTai.LiuShuiGuanLiYe = 1;
  ZongZhuangTai.LiuShuiGuanLiShaixuan = "QuanBu";
  ZongZhuangTai.LiuShuiGuanLiGuanJianZi = "";
  ZongZhuangTai.YongHuJueSe = "QuanBu";
  ZongZhuangTai.YongHuGuanJianZi = "";
  await JiaZaiGuanLiShuJu();
  document.getElementById("GuanLiKe").innerHTML = `
  <aside class="CeBianLan">
    <div class="CeBianPinPai"><span class="CeBianLogo">${TuBiao("logo")}</span><div><b>星云校园卡</b><small>运营管理后台</small></div></div>
    <div class="CeBianFenZu">工作台</div>
    <button class="DaoHangAnNiu" data-ye="ZongLan" onclick="QieHuanGuanLiYe('ZongLan')">${TuBiao("chart")}<span>数据总览</span></button>
    <div class="CeBianFenZu">运营管理</div>
    <button class="DaoHangAnNiu" data-ye="YongHu" onclick="QieHuanGuanLiYe('YongHu')">${TuBiao("users")}<span>用户与校园卡</span></button>
    <button class="DaoHangAnNiu" data-ye="LiuShui" onclick="QieHuanGuanLiYe('LiuShui')">${TuBiao("list")}<span>交易流水</span></button>
    <div class="CeBianFenZu">帮助</div>
    <button class="DaoHangAnNiu" data-ye="BangZhu" onclick="QieHuanGuanLiYe('BangZhu')">${TuBiao("help")}<span>系统说明</span></button>
    <div class="CeBianDiBu"><b>本地演示环境</b>与 C 语言核心版共享 <code>data.dat</code><br>自定义标识符统一采用拼音首字母大写。</div>
  </aside>
  <div class="GuanLiZhu">
    <header class="DingBuLan">
      <div class="DingBuZuo"><h1 id="GuanLiBiaoTi"></h1><p id="GuanLiFuTi"></p></div>
      <div class="DingBuYou">
        <span class="RiQiPian">${TuBiao("clock")} ${JinRiRiQiWenBen()}</span>
        <span class="DingBuTongZhi" onclick="TiShi('今日系统运行正常')" title="系统通知">${TuBiao("bell")}</span>
        <div class="DingBuYongHu">${XiaoTouXiangHTML(YongHu.XingMing)}<div><b>${ZhuanYi(YongHu.XingMing)}</b><small>${ZhuanYi(YongHu.JueSeMing)} · ${ZhuanYi(YongHu.ZhangHao)}</small></div></div>
        <button class="TuiChuAnNiu" onclick="DengChu()" title="退出登录">${TuBiao("logout")}</button>
      </div>
    </header>
    <main class="GuanLiNeiRong" id="GuanLiNeiRong"></main>
  </div>`;
  GengXinGuanLiDaoHang();
  GengXinGuanLiBiaoTi();
  XuanRanGuanLiNeiRong();
}
function GengXinGuanLiDaoHang() {
  document.querySelectorAll(".DaoHangAnNiu").forEach((AnNiu) => AnNiu.classList.toggle("HuoDong", AnNiu.dataset.ye === ZongZhuangTai.GuanLiYe));
  GengXinGuanLiBiaoTi();
}
function GengXinGuanLiBiaoTi() {
  const [BiaoTi, FuTi] = GUAN_LI_YE_TI_MU[ZongZhuangTai.GuanLiYe] || GUAN_LI_YE_TI_MU.ZongLan;
  const BiaoTiJieDian = document.getElementById("GuanLiBiaoTi");
  const FuTiJieDian = document.getElementById("GuanLiFuTi");
  if (BiaoTiJieDian) BiaoTiJieDian.textContent = BiaoTi;
  if (FuTiJieDian) FuTiJieDian.textContent = FuTi;
}
function QieHuanGuanLiYe(Ye) {
  ZongZhuangTai.GuanLiYe = Ye;
  GengXinGuanLiDaoHang();
  XuanRanGuanLiNeiRong();
  window.scrollTo(0, 0);
}
function XuanRanGuanLiNeiRong() {
  const RongQi = document.getElementById("GuanLiNeiRong");
  if (!RongQi) return;
  const Ye = ZongZhuangTai.GuanLiYe;
  if (Ye === "ZongLan") { RongQi.innerHTML = GuanLiZongLanHTML(); BaiTuBiao(); }
  else if (Ye === "YongHu") { RongQi.innerHTML = GuanLiYongHuHTML(); XuanRanYongHuBiao(); }
  else if (Ye === "LiuShui") { RongQi.innerHTML = GuanLiLiuShuiHTML(); XuanRanLiuShuiBiao(); }
  else RongQi.innerHTML = GuanLiBangZhuHTML();
}
function GuanLiZongLanHTML() {
  const ShuJu = ZongZhuangTai.ZongLanShuJu;
  if (!ShuJu) return `<div class="KongZhuangTai">暂无运营数据</div>`;
  const Zeng = ShuJu.JinRiZengZhang;
  const ZengWenBen = Zeng === null || Zeng === undefined
    ? "昨日暂无消费数据"
    : `较昨日 <span class="${Zeng >= 0 ? "Sheng" : "Jiang"}">${Zeng >= 0 ? "+" : ""}${Zeng}%</span>`;
  const ZuiJin = ShuJu.ZuiJinLiuShui || [];
  const GuaShi = ShuJu.GuaShiTiXing || [];
  return `<div class="ZongLanTou">
      <div><h2>${DangJianWenHou()}，${ZhuanYi(ZongZhuangTai.DangQianYongHu.XingMing)}</h2><p>这是今天的校园卡运营快照，数据更新至 ${BuLing(DangQianShiKe().getHours())}:${BuLing(DangQianShiKe().getMinutes())}</p></div>
      <span class="ZongLanShiJian">数据周期 · 近 7 天</span>
    </div>
    <div class="KpiWangGe">
      <div class="KpiKa">
        <div class="KpiDing"><span class="KpiTuBiao KpiZi">${TuBiao("card")}</span><span class="KpiBiaoQian">校园卡总数</span></div>
        <div class="KpiZhi">${ShuJu.XiaoYuanKaZongShu}<small>张</small></div>
        <div class="KpiFu"><span>正常 ${ShuJu.ZhengChangKaShu} 张</span><span>·</span><span>挂失 ${ShuJu.GuaShiKaShu} 张</span></div>
      </div>
      <div class="KpiKa">
        <div class="KpiDing"><span class="KpiTuBiao KpiQing">${TuBiao("trend")}</span><span class="KpiBiaoQian">今日消费额</span></div>
        <div class="KpiZhi">¥${GeShiQianFenWen(ShuJu.JinRiXiaoFei)}</div>
        <div class="KpiFu">${ZengWenBen}</div>
      </div>
      <div class="KpiKa">
        <div class="KpiDing"><span class="KpiTuBiao KpiLan">${TuBiao("list")}</span><span class="KpiBiaoQian">今日交易笔数</span></div>
        <div class="KpiZhi">${ShuJu.JinRiBiShu}<small>笔</small></div>
        <div class="KpiFu"><span>消费 ${ShuJu.JinRiXiaoFeiBiShu} 笔</span><span>·</span><span>充值 ${ShuJu.JinRiChongZhiBiShu} 笔</span></div>
      </div>
      <div class="KpiKa">
        <div class="KpiDing"><span class="KpiTuBiao KpiCheng">${TuBiao("wallet")}</span><span class="KpiBiaoQian">卡内资金总额</span></div>
        <div class="KpiZhi">¥${GeShiQianFenWen(ShuJu.KaNeiZiJin)}</div>
        <div class="KpiFu"><span>覆盖 ${ShuJu.XiaoYuanKaZongShu} 名持卡学生</span></div>
      </div>
    </div>
    <div class="TuBiaoWangGe">
      <section class="TuBiaoKa">
        <div class="TuBiaoKaTou"><div><h3>近 7 日消费趋势</h3><p>每日校园卡消费总额（元）</p></div><span class="TuBiaoTouXinXi">${TuBiao("trend")} 按日汇总</span></div>
        <div id="QuShiTu" class="QuShiTu"></div>
      </section>
      <section class="TuBiaoKa">
        <div class="TuBiaoKaTou"><div><h3>消费分类占比</h3><p>近 7 日消费结构</p></div></div>
        <div id="HuanXingQu"></div>
      </section>
    </div>
    <div class="BottomWangGe">
      <section class="ZuiJinKa">
        <div class="TuBiaoKaTou"><div><h3>最近交易</h3><p>最新发生的充值与消费记录</p></div><button class="WenZiAnNiu" onclick="QieHuanGuanLiYe('LiuShui')">查看全部 ${TuBiao("arrow")}</button></div>
        <div class="ZuiJinBiao">
          <div class="BiaoTou"><span>用户</span><span>商户 / 类型</span><span>时间</span><span style="text-align:right">金额</span></div>
          ${ZuiJin.length ? ZuiJin.slice(0, 6).map((Xiang) => `
            <div class="BiaoHang">
              <div class="TdYongHu">${XiaoTouXiangHTML(Xiang.XingMing)}<div><b>${ZhuanYi(Xiang.XingMing)}</b><small>${GeShiKaHao(Xiang.KaHao)}</small></div></div>
              <div class="ShangHuLie"><b>${ZhuanYi(Xiang.ShangHu)}</b><small>${Xiang.LeiXing === "ChongZhi" ? "充值" : "消费"} · ${ZhuanYi(Xiang.FenLei)}</small></div>
              <div class="HuiSeWenZi">${ShiJianJianDuan(Xiang.ShiJian)}</div>
              <div class="JinEZouShi ${Xiang.LeiXing === "ChongZhi" ? "Jia" : "Jian"}">${Xiang.LeiXing === "ChongZhi" ? "+" : "-"}¥${Xiang.JinE}</div>
            </div>`).join("") : `<div class="KongZhuangTai">暂无交易记录</div>`}
        </div>
      </section>
      <aside class="GuaShiTiShiKa">
        <div class="TiShiKaTou"><h3>挂失提醒</h3><span class="ShuLiangPian">${GuaShi.length} 张待处理</span></div>
        ${GuaShi.length ? GuaShi.slice(0, 3).map((Xiang) => `
          <div class="GuaShiHang">${XiaoTouXiangHTML(Xiang.XingMing)}<div><b>${ZhuanYi(Xiang.XingMing)}</b><small>${GeShiKaHao(Xiang.KaHao)} · 余额 ¥${GeShiQianFenWen(Xiang.YuE)}</small></div><button class="XiangQingAnNiu" onclick="QieHuanGuanLiYe('YongHu')">去处理</button></div>`).join("") : `<div class="KongZhuangTai">${TuBiao("shield")}目前没有待处理的挂失</div>`}
        <div class="JianKangTiShi">${TuBiao("shield")} 学生挂失后暂停充值、消费；业务员核实后可解挂恢复。</div>
      </aside>
    </div>`;
}
function PingHuaQuXian(DianWei) {
  if (!DianWei.length) return "";
  let Lu = `M ${DianWei[0].X.toFixed(1)} ${DianWei[0].Y.toFixed(1)}`;
  for (let XuHao = 1; XuHao < DianWei.length; XuHao++) {
    const Qian = DianWei[XuHao - 1], Hou = DianWei[XuHao];
    const ChaKuan = (Hou.X - Qian.X) / 2;
    Lu += ` C ${(Qian.X + ChaKuan).toFixed(1)} ${Qian.Y.toFixed(1)}, ${(Hou.X - ChaKuan).toFixed(1)} ${Hou.Y.toFixed(1)}, ${Hou.X.toFixed(1)} ${Hou.Y.toFixed(1)}`;
  }
  return Lu;
}
function ZhiZuoQuShiTu(ShuJu) {
  const LieBiao = ShuJu.QuShiLieBiao || [];
  if (!LieBiao.length) return `<div class="KongZhuangTai">暂无趋势数据</div>`;
  const Kuan = 760, Gao = 250, Zuo = 52, You = 18, Shang = 24, Xia = 30;
  const TuKuan = Kuan - Zuo - You, TuGao = Gao - Shang - Xia;
  const YuanShangXian = Math.max(...LieBiao.map((Xiang) => Xiang.XiaoFeiFen)) / 100 * 1.12;
  const BuChangLieBiao = [50, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1500, 2000, 2500, 3000, 4000, 5000];
  const BuChang = BuChangLieBiao.find((Zhi) => Zhi * 4 >= YuanShangXian) || Math.ceil(YuanShangXian / 4 / 1000) * 1000;
  const ZuiDaYuan = BuChang * 4;
  const DianWei = LieBiao.map((Xiang, XuHao) => {
    const X = Zuo + (LieBiao.length <= 1 ? TuKuan / 2 : XuHao * TuKuan / (LieBiao.length - 1));
    const Y = Shang + TuGao - (Xiang.XiaoFeiFen / 100 / ZuiDaYuan) * TuGao;
    return { ...Xiang, X: X, Y: Y };
  });
  let WangGe = "";
  for (let Ji = 0; Ji <= 4; Ji++) {
    const Y = Shang + TuGao * Ji / 4;
    const Zhi = (4 - Ji) * BuChang;
    WangGe += `<line x1="${Zuo}" y1="${Y}" x2="${Kuan - You}" y2="${Y}" stroke="#EDF1FA" stroke-width="1"/>`;
    WangGe += `<text x="${Zuo - 10}" y="${Y + 4}" text-anchor="end" class="TuBiaoZuoBiao">¥${Zhi.toLocaleString("zh-CN")}</text>`;
  }
  const Lu = PingHuaQuXian(DianWei);
  const MianJi = `${Lu} L ${DianWei[DianWei.length - 1].X.toFixed(1)} ${Shang + TuGao} L ${DianWei[0].X.toFixed(1)} ${Shang + TuGao} Z`;
  const DianBiaoJi = DianWei.map((Dian, XuHao) => {
    const MoDian = XuHao === DianWei.length - 1;
    return `<circle cx="${Dian.X.toFixed(1)}" cy="${Dian.Y.toFixed(1)}" r="${MoDian ? 5 : 3.8}" fill="#fff" stroke="#5B5BF7" stroke-width="${MoDian ? 3 : 2}"/><text x="${Dian.X}" y="${Gao - 8}" text-anchor="middle" class="TuBiaoZuoBiao">${Dian.BiaoQian}</text>`;
  }).join("");
  const MoDian = DianWei[DianWei.length - 1];
  const QiPaoY = MoDian.Y - 36 < 6 ? MoDian.Y + 16 : MoDian.Y - 36;
  const QiPaoX = Math.min(Math.max(MoDian.X - 48, Zuo + 4), Kuan - You - 96);
  return `<svg viewBox="0 0 ${Kuan} ${Gao}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="近7日消费趋势图">
    <defs><linearGradient id="QuShiTianChong" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5B5BF7" stop-opacity=".26"/><stop offset="1" stop-color="#5B5BF7" stop-opacity=".01"/></linearGradient></defs>
    ${WangGe}
    <path d="${MianJi}" fill="url(#QuShiTianChong)"/>
    <path d="${Lu}" fill="none" stroke="#5B5BF7" stroke-width="3.2" stroke-linecap="round"/>
    ${DianBiaoJi}
    <rect x="${QiPaoX.toFixed(1)}" y="${QiPaoY.toFixed(1)}" width="96" height="27" rx="9" fill="#1B2150"/>
    <text x="${(QiPaoX + 48).toFixed(1)}" y="${(QiPaoY + 18).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" font-family="Bahnschrift,Segoe UI, sans-serif">¥${MoDian.XiaoFei}</text>
  </svg>`;
}
function ZhiZuoFenLeiQu(ShuJu) {
  const LieBiao = ShuJu.FenLeiLieBiao || [];
  const ZongFen = LieBiao.reduce((ZongJi, Xiang) => ZongJi + Xiang.JinEFen, 0);
  if (!LieBiao.length || ZongFen <= 0) {
    return `<div class="HuanXingNeiRong"><div class="HuanXingQu"><svg viewBox="0 0 180 180" class="HuanXingTu"><circle cx="90" cy="90" r="62" fill="none" stroke="#F0F3FA" stroke-width="20"/></svg><div class="HuanXingZhongXin"><span>近7日消费</span><b>¥0.00</b></div></div><div class="HuanXingTuShuo"><div class="HuiSeWenZi">暂无分类消费</div></div></div>`;
  }
  const ZhouChang = 2 * Math.PI * 62;
  let LeiJi = 0;
  let HuanDuan = "";
  const TuShuo = [];
  LieBiao.forEach((Xiang, XuHao) => {
    const BiLi = Xiang.JinEFen / ZongFen;
    const Chang = BiLi * ZhouChang;
    const KongXi = Math.min(2.5, Math.max(Chang * 0.12, 0.5));
    const Se = TU_BIAO_YAN_SE[XuHao % TU_BIAO_YAN_SE.length];
    HuanDuan += `<circle cx="90" cy="90" r="62" fill="none" stroke="${Se}" stroke-width="20" stroke-dasharray="${Math.max(Chang - KongXi, 0.6).toFixed(2)} ${(ZhouChang - Math.max(Chang - KongXi, 0.6)).toFixed(2)}" stroke-dashoffset="${(-LeiJi).toFixed(2)}" transform="rotate(-90 90 90)"/>`;
    LeiJi += Chang;
    TuShuo.push(`<div class="TuShuoHang"><span class="TuShuoDian" style="background:${Se}"></span><span class="TuShuoMing">${ZhuanYi(Xiang.FenLei)}</span><span class="TuShuoZhi">¥${GeShiQianFenWen(Xiang.JinE)}</span><span class="TuShuoZhanBi">${(BiLi * 100).toFixed(0)}%</span></div>`);
  });
  return `<div class="HuanXingNeiRong">
    <div class="HuanXingQu">
      <svg viewBox="0 0 180 180" class="HuanXingTu" role="img" aria-label="消费分类占比图"><circle cx="90" cy="90" r="62" fill="none" stroke="#F0F3FA" stroke-width="20"/>${HuanDuan}</svg>
      <div class="HuanXingZhongXin"><span>近7日消费</span><b>¥${GeShiQianFenWen(JinEWen(ZongFen))}</b></div>
    </div>
    <div class="HuanXingTuShuo">${TuShuo.join("")}</div>
  </div>`;
}
function BaiTuBiao() {
  const ShuJu = ZongZhuangTai.ZongLanShuJu;
  if (!ShuJu) return;
  const QuShiRongQi = document.getElementById("QuShiTu");
  const HuanXingRongQi = document.getElementById("HuanXingQu");
  if (QuShiRongQi) QuShiRongQi.innerHTML = ZhiZuoQuShiTu(ShuJu);
  if (HuanXingRongQi) HuanXingRongQi.innerHTML = ZhiZuoFenLeiQu(ShuJu);
}

/* -------------------- 管理端：用户与校园卡 -------------------- */
function YongHuGuoLvLieBiao() {
  const GuanJianZi = String(ZongZhuangTai.YongHuGuanJianZi || "").trim().toLowerCase();
  return ZongZhuangTai.YongHuLieBiao.filter((YongHu) => {
    const JueSePiPei = ZongZhuangTai.YongHuJueSe === "QuanBu" || String(YongHu.JueSe) === ZongZhuangTai.YongHuJueSe;
    if (!JueSePiPei) return false;
    if (!GuanJianZi) return true;
    return [YongHu.XingMing, YongHu.ZhangHao, YongHu.KaHao].some((Zhi) => String(Zhi).toLowerCase().includes(GuanJianZi));
  });
}
function ZhiZuoFenYeAnNiu(ZongShu, DangYe, MeiYe, HanShuMing) {
  const ZongYe = Math.max(1, Math.ceil(ZongShu / MeiYe));
  let YeLie = [];
  if (ZongYe <= 7) YeLie = Array.from({ length: ZongYe }, (_, XuHao) => XuHao + 1);
  else {
    const QiShi = Math.max(2, Math.min(DangYe - 1, ZongYe - 4));
    const JieShu = Math.min(ZongYe - 1, Math.max(DangYe + 1, 6));
    YeLie.push(1);
    if (QiShi > 2) YeLie.push("…");
    for (let Ye = QiShi; Ye <= JieShu; Ye++) YeLie.push(Ye);
    if (JieShu < ZongYe - 1) YeLie.push("…");
    YeLie.push(ZongYe);
  }
  let AnNiu = `<button class="FenYeAnNiu" ${DangYe <= 1 ? "disabled" : ""} onclick="${HanShuMing}(${DangYe - 1})">上一页</button>`;
  for (const Ye of YeLie) {
    if (Ye === "…") { AnNiu += `<span class="FenYeShengLue">…</span>`; continue; }
    AnNiu += `<button class="FenYeAnNiu ${Ye === DangYe ? "HuoDong" : ""}" onclick="${HanShuMing}(${Ye})">${Ye}</button>`;
  }
  AnNiu += `<button class="FenYeAnNiu" ${DangYe >= ZongYe ? "disabled" : ""} onclick="${HanShuMing}(${DangYe + 1})">下一页</button>`;
  return { HTML: AnNiu, ZongYe: ZongYe };
}
function YongHuHangHTML(YongHu) {
  const YeWuAnNiu = YongHu.YouKa
    ? (YongHu.ZhuangTai === 2
      ? `<button class="HangAnNiu Lv" onclick="JieGuaKa('${YongHu.KaHao}')">解挂</button>`
      : `<button class="HangAnNiu" onclick="GuaShiKa('${YongHu.KaHao}')">挂失</button>`)
    : (YongHu.JueSe === 3 ? `<button class="HangAnNiu Zhu" onclick="KaiKa(${YongHu.BianHao})">开卡</button>` : `<span class="HangAnNiu" style="opacity:.4;cursor:default">开卡</span>`);
  const ShanChuAnNiu = ZongZhuangTai.DangQianYongHu.JueSe === 1 && YongHu.BianHao !== 1
    ? `<button class="HangAnNiu Hong" onclick="KaiShanChuTanChuang(${YongHu.BianHao})">删除</button>` : "";
  const JueSeLei = YongHu.JueSe === 3 ? "XueSheng" : (YongHu.JueSe === 2 ? "YeWu" : "GuanLi");
  const ZhuangTaiLei = !YongHu.YouKa ? "WeiKaiKa" : (YongHu.ZhuangTai === 2 ? "GuaShi" : "");
  return `<div class="BiaoHang">
    <div class="TdYongHu">${XiaoTouXiangHTML(YongHu.XingMing)}<div><b>${ZhuanYi(YongHu.XingMing)}</b><small>用户编号 #${YongHu.BianHao}</small></div></div>
    <span class="ZhangHaoWenBen">${ZhuanYi(YongHu.ZhangHao)}</span>
    <span><em class="JueSePian ${JueSeLei}">${ZhuanYi(YongHu.JueSeMing)}</em></span>
    <span class="KaHaoWenBen">${YongHu.YouKa ? GeShiKaHao(YongHu.KaHao) : "—"}</span>
    <span class="ZhuangTaiPian ${ZhuangTaiLei}">${YongHu.YouKa ? ZhuanYi(YongHu.ZhuangTaiMing) : "未开卡"}</span>
    <span class="YuEWenBen">${YongHu.YouKa ? "¥" + GeShiQianFenWen(YongHu.YuE) : "—"}</span>
    <div class="HangDongZuo">${YeWuAnNiu}${ShanChuAnNiu}</div>
  </div>`;
}
function XuanRanYongHuBiao() {
  const GuoLv = YongHuGuoLvLieBiao();
  const MeiYe = 10;
  const ZongShu = GuoLv.length;
  const ZongYe = Math.max(1, Math.ceil(ZongShu / MeiYe));
  if (ZongZhuangTai.YongHuYe > ZongYe) ZongZhuangTai.YongHuYe = ZongYe;
  if (ZongZhuangTai.YongHuYe < 1) ZongZhuangTai.YongHuYe = 1;
  const QiShi = (ZongZhuangTai.YongHuYe - 1) * MeiYe;
  const DangQianLieBiao = GuoLv.slice(QiShi, QiShi + MeiYe);
  const BiaoTi = document.getElementById("YongHuBiaoTi");
  if (BiaoTi) BiaoTi.innerHTML = DangQianLieBiao.length ? DangQianLieBiao.map(YongHuHangHTML).join("") : `<div class="KongZhuangTai">${TuBiao("search")}没有找到符合条件的用户</div>`;
  const FenYe = ZhiZuoFenYeAnNiu(ZongShu, ZongZhuangTai.YongHuYe, MeiYe, "QieHuanYongHuYe");
  const TongJi = document.getElementById("YongHuTongJi");
  if (TongJi) TongJi.textContent = `共 ${ZongShu} 名用户 · 第 ${ZongZhuangTai.YongHuYe} / ${FenYe.ZongYe} 页`;
  const FenYeCeng = document.getElementById("YongHuFenYeCeng");
  if (FenYeCeng) FenYeCeng.innerHTML = FenYe.HTML;
}
function GuanLiYongHuHTML() {
  const ShiGuanLiYuan = ZongZhuangTai.DangQianYongHu.JueSe === 1;
  const QuanBuShu = ZongZhuangTai.YongHuLieBiao.length;
  const JiSuan = (JueSe) => ZongZhuangTai.YongHuLieBiao.filter((YongHu) => String(YongHu.JueSe) === JueSe).length;
  const ShaiXuanXiang = [["QuanBu", "全部", QuanBuShu], ["3", "学生", JiSuan("3")], ["2", "业务员", JiSuan("2")], ["1", "管理员", JiSuan("1")]];
  return `<div class="YeGongJuTiao">
      <div class="SouSuoKuang">${TuBiao("search")}<input id="YongHuSouSuo" value="${ZhuanYi(ZongZhuangTai.YongHuGuanJianZi)}" placeholder="搜索姓名 / 账号 / 卡号" oninput="ShaiXuanYongHu()"></div>
      <div class="JueSeShaiXuan">
        ${ShaiXuanXiang.map(([Jian, Ming, ShuLiang]) => `<button class="JueSeAn ${ZongZhuangTai.YongHuJueSe === Jian ? "HuoDong" : ""}" onclick="SheZhiYongHuJueSe('${Jian}')">${Ming} ${ShuLiang}</button>`).join("")}
      </div>
      <div class="GongJuYouKong"></div>
      ${ShiGuanLiYuan ? `<button class="JiaYongHuAnNiu" onclick="KaiXinJianYongHuTanChuang()">${TuBiao("plus")} 新建用户</button>` : ""}
    </div>
    <div class="BiaoGeKa">
      <div class="YongHuBiao">
        <div class="BiaoTou"><span>用户</span><span>账号</span><span>角色</span><span>校园卡号</span><span>状态</span><span>余额</span><span style="text-align:right">操作</span></div>
        <div id="YongHuBiaoTi"></div>
      </div>
      <div class="FenYeTiao"><span id="YongHuTongJi"></span><div class="FenYeAn" id="YongHuFenYeCeng"></div></div>
    </div>`;
}
function ShaiXuanYongHu() {
  const ShuRu = document.getElementById("YongHuSouSuo");
  ZongZhuangTai.YongHuGuanJianZi = ShuRu ? ShuRu.value : "";
  ZongZhuangTai.YongHuYe = 1;
  XuanRanYongHuBiao();
}
function SheZhiYongHuJueSe(JueSe) {
  ZongZhuangTai.YongHuJueSe = JueSe;
  ZongZhuangTai.YongHuYe = 1;
  XuanRanGuanLiNeiRong();
}
function QieHuanYongHuYe(Ye) {
  ZongZhuangTai.YongHuYe = Ye;
  XuanRanYongHuBiao();
}
async function KaiKa(YongHuBianHao) {
  try {
    const JieGuo = await QingQiu("/api/KaiKa", "POST", { YongHuBianHao: YongHuBianHao });
    TiShi(`开卡成功：${JieGuo.KaHao}`, "ChengGong");
    await ShuaxinGuanLiShuJu();
  } catch (CuoWu) { TiShi(CuoWu.message, "CuoWu"); }
}
async function GuaShiKa(KaHao) {
  try {
    await QingQiu("/api/GuaShi", "POST", { KaHao: KaHao });
    TiShi("挂失成功，该卡已暂停使用。", "ChengGong");
    await ShuaxinGuanLiShuJu();
  } catch (CuoWu) { TiShi(CuoWu.message, "CuoWu"); }
}
async function JieGuaKa(KaHao) {
  try {
    await QingQiu("/api/JieGua", "POST", { KaHao: KaHao });
    TiShi("解挂成功，该卡已恢复正常。", "ChengGong");
    await ShuaxinGuanLiShuJu();
  } catch (CuoWu) { TiShi(CuoWu.message, "CuoWu"); }
}
function KaiXinJianYongHuTanChuang() {
  KaiTanChuang(`
    <div class="TanChuangTou"><div><div class="TanChuangBiao">新建用户</div><div class="TanChuangFu">创建后由业务员为学生开通校园卡</div></div><button class="GuanBiAnNiu" onclick="GuanBiTanChuang()">${TuBiao("x")}</button></div>
    <label class="BiaoQian" for="XinXingMing">姓名</label>
    <div class="ShuRuKuang">${TuBiao("user")}<input id="XinXingMing" placeholder="例如：王小明"></div>
    <label class="BiaoQian" for="XinZhangHao">账号</label>
    <div class="ShuRuKuang">${TuBiao("card")}<input id="XinZhangHao" placeholder="1—20 位，不含空白"></div>
    <label class="BiaoQian" for="XinYongHuMiMa">初始密码</label>
    <div class="ShuRuKuang">${TuBiao("lock")}<input id="XinYongHuMiMa" value="123456" placeholder="1—20 位，不含空白"></div>
    <label class="BiaoQian" for="XinYongHuJueSe">角色</label>
    <select id="XinYongHuJueSe" class="XuanZeKuang"><option value="3">学生（卡用户）</option><option value="2">业务员</option><option value="1">管理员</option></select>
    <button class="ZhuYaoAnNiu" style="margin-top:18px" onclick="QueRenXinJianYongHu()">创建用户</button>`);
}
async function QueRenXinJianYongHu() {
  const XingMing = (document.getElementById("XinXingMing") || {}).value || "";
  const ZhangHao = (document.getElementById("XinZhangHao") || {}).value || "";
  const MiMa = (document.getElementById("XinYongHuMiMa") || {}).value || "";
  const JueSe = Number((document.getElementById("XinYongHuJueSe") || {}).value || 3);
  try {
    const JieGuo = await QingQiu("/api/ChuangJianYongHu", "POST", { XingMing: XingMing.trim(), ZhangHao: ZhangHao.trim(), MiMa: MiMa, JueSe: JueSe });
    GuanBiTanChuang();
    TiShi(`已创建用户 ${JieGuo.XingMing}（${JieGuo.ZhangHao}）`, "ChengGong");
    await ShuaxinGuanLiShuJu();
  } catch (CuoWu) { TiShi(CuoWu.message, "CuoWu"); }
}
function KaiShanChuTanChuang(BianHao) {
  const YongHu = ZongZhuangTai.YongHuLieBiao.find((Xiang) => Xiang.BianHao === BianHao);
  if (!YongHu) return;
  KaiTanChuang(`
    <div class="TanChuangTou"><div><div class="TanChuangBiao">删除用户</div><div class="TanChuangFu">此操作会同步移除零余额校园卡</div></div><button class="GuanBiAnNiu" onclick="GuanBiTanChuang()">${TuBiao("x")}</button></div>
    <div class="GuaShiKaPian">
      <div class="GuaShiTu">${TuBiao("shield")}</div>
      <h3>确认删除 ${ZhuanYi(YongHu.XingMing)}？</h3>
      <p>账号 ${ZhuanYi(YongHu.ZhangHao)}。<br>卡内仍有余额或属于初始管理员时，系统会自动拦截。</p>
      <div class="KaHaoXianShi">用户编号 #${YongHu.BianHao}</div>
    </div>
    <div class="TanChuangAnNiuLie"><button class="CiYaoAnNiu" onclick="GuanBiTanChuang()">取消</button><button class="ZhuYaoAnNiu WeiHong" onclick="QueRenShanChuYongHu(${YongHu.BianHao})">确认删除</button></div>`);
}
async function QueRenShanChuYongHu(BianHao) {
  try {
    await QingQiu("/api/ShanChuYongHu", "POST", { BianHao: BianHao });
    GuanBiTanChuang();
    TiShi("用户已删除。", "ChengGong");
    await ShuaxinGuanLiShuJu();
  } catch (CuoWu) { TiShi(CuoWu.message, "CuoWu"); }
}

/* -------------------- 管理端：交易流水 -------------------- */
function LiuShuiGuoLvLieBiao() {
  const GuanJianZi = String(ZongZhuangTai.LiuShuiGuanLiGuanJianZi || "").trim().toLowerCase();
  return ZongZhuangTai.LiuShuiLieBiao.filter((Xiang) => {
    const LeiXingPiPei = ZongZhuangTai.LiuShuiGuanLiShaixuan === "QuanBu" || Xiang.LeiXing === ZongZhuangTai.LiuShuiGuanLiShaixuan;
    if (!LeiXingPiPei) return false;
    if (!GuanJianZi) return true;
    return [Xiang.XingMing, Xiang.ZhangHao, Xiang.KaHao, Xiang.ShangHu, Xiang.FenLei].some((Zhi) => String(Zhi).toLowerCase().includes(GuanJianZi));
  });
}
function LiuShuiHangHTML(Xiang) {
  return `<div class="BiaoHang">
    <span class="ZhangHaoWenBen">#${String(Xiang.LiuShuiHao).padStart(4, "0")}</span>
    <span class="HuiSeWenZi LiuShuiShiJian">${ShiJianJianDuan(Xiang.ShiJian)}</span>
    <div class="TdYongHu">${XiaoTouXiangHTML(Xiang.XingMing)}<div><b>${ZhuanYi(Xiang.XingMing)}</b><small>${ZhuanYi(Xiang.ZhangHao)}</small></div></div>
    <span class="KaHaoWenBen">${GeShiKaHao(Xiang.KaHao)}</span>
    <span><em class="LeiXingPian ${Xiang.LeiXing === "ChongZhi" ? "ChongZhi" : "XiaoFei"}">${Xiang.LeiXing === "ChongZhi" ? "充值" : "消费"}</em></span>
    <span class="ShangHuWenBen">${ZhuanYi(Xiang.ShangHu)}</span>
    <span class="JinE YouDuiQi ${Xiang.LeiXing === "ChongZhi" ? "Jia" : "Jian"}">${Xiang.LeiXing === "ChongZhi" ? "+" : "-"}¥${Xiang.JinE}</span>
    <span class="YuEWenBen YouDuiQi">¥${GeShiQianFenWen(Xiang.YuE)}</span>
  </div>`;
}
function XuanRanLiuShuiBiao() {
  const GuoLv = LiuShuiGuoLvLieBiao();
  const MeiYe = 9;
  const ZongShu = GuoLv.length;
  const ZongYe = Math.max(1, Math.ceil(ZongShu / MeiYe));
  if (ZongZhuangTai.LiuShuiGuanLiYe > ZongYe) ZongZhuangTai.LiuShuiGuanLiYe = ZongYe;
  if (ZongZhuangTai.LiuShuiGuanLiYe < 1) ZongZhuangTai.LiuShuiGuanLiYe = 1;
  const QiShi = (ZongZhuangTai.LiuShuiGuanLiYe - 1) * MeiYe;
  const DangQianLieBiao = GuoLv.slice(QiShi, QiShi + MeiYe);
  const BiaoTi = document.getElementById("LiuShuiBiaoTi");
  if (BiaoTi) BiaoTi.innerHTML = DangQianLieBiao.length ? DangQianLieBiao.map(LiuShuiHangHTML).join("") : `<div class="KongZhuangTai">${TuBiao("search")}没有找到符合条件的流水</div>`;
  const FenYe = ZhiZuoFenYeAnNiu(ZongShu, ZongZhuangTai.LiuShuiGuanLiYe, MeiYe, "QieHuanLiuShuiYe");
  const TongJi = document.getElementById("LiuShuiTongJi");
  if (TongJi) TongJi.textContent = `共 ${ZongShu} 笔流水 · 第 ${ZongZhuangTai.LiuShuiGuanLiYe} / ${FenYe.ZongYe} 页`;
  const FenYeCeng = document.getElementById("LiuShuiFenYeCeng");
  if (FenYeCeng) FenYeCeng.innerHTML = FenYe.HTML;
}
function GuanLiLiuShuiHTML() {
  const ShaiXuanXiang = [["QuanBu", "全部流水"], ["XiaoFei", "消费"], ["ChongZhi", "充值"]];
  return `<div class="YeGongJuTiao">
      <div class="SouSuoKuang">${TuBiao("search")}<input id="LiuShuiSouSuo" value="${ZhuanYi(ZongZhuangTai.LiuShuiGuanLiGuanJianZi)}" placeholder="搜索姓名 / 卡号 / 商户" oninput="ShaiXuanLiuShui()"></div>
      <div class="JueSeShaiXuan">
        ${ShaiXuanXiang.map(([Jian, Ming]) => `<button class="JueSeAn ${ZongZhuangTai.LiuShuiGuanLiShaixuan === Jian ? "HuoDong" : ""}" onclick="SheZhiLiuShuiLeiXing('${Jian}')">${Ming}</button>`).join("")}
      </div>
      <div class="GongJuYouKong"></div>
      <span class="LiuShuiAnQuanTiShi">${TuBiao("shield")} 金额以“分”为单位计算，避免小数误差</span>
    </div>
    <div class="BiaoGeKa">
      <div class="LiuShuiBiao">
        <div class="BiaoTou"><span>流水号</span><span>时间</span><span>用户</span><span>校园卡号</span><span>类型</span><span>商户 / 渠道</span><span style="text-align:right">金额</span><span style="text-align:right">交易后余额</span></div>
        <div id="LiuShuiBiaoTi"></div>
      </div>
      <div class="FenYeTiao"><span id="LiuShuiTongJi"></span><div class="FenYeAn" id="LiuShuiFenYeCeng"></div></div>
    </div>`;
}
function ShaiXuanLiuShui() {
  const ShuRu = document.getElementById("LiuShuiSouSuo");
  ZongZhuangTai.LiuShuiGuanLiGuanJianZi = ShuRu ? ShuRu.value : "";
  ZongZhuangTai.LiuShuiGuanLiYe = 1;
  XuanRanLiuShuiBiao();
}
function SheZhiLiuShuiLeiXing(Lei) {
  ZongZhuangTai.LiuShuiGuanLiShaixuan = Lei;
  ZongZhuangTai.LiuShuiGuanLiYe = 1;
  XuanRanGuanLiNeiRong();
}
function QieHuanLiuShuiYe(Ye) {
  ZongZhuangTai.LiuShuiGuanLiYe = Ye;
  XuanRanLiuShuiBiao();
}

/* -------------------- 管理端：系统说明 -------------------- */
function GuanLiBangZhuHTML() {
  return `<div class="BangZhuWangGe">
    <section class="BangZhuKa BangZhuDaKa">
      <div class="BangZhuXiaoBiao">${TuBiao("sparkle")} 星云校园卡 · 演示系统</div>
      <h2>一套业务规则，<br>两种运行形态。</h2>
      <p>课程要求的 C 语言核心版负责数据结构、业务函数与文件读写；Web 可视化版复用同一份 <code>data.dat</code> 格式，为现场演示提供更直观的交互界面。</p>
      <div class="JiShuPianLie">
        <span class="JiShuPian">C11 核心版</span><span class="JiShuPian">Python 标准库</span><span class="JiShuPian">原生 HTML / CSS / JS</span><span class="JiShuPian">JSON 交易流水</span>
      </div>
    </section>
    <section class="BangZhuKa">
      <h3>演示账号</h3>
      <div class="ZhangHaoHang"><span class="XiaoTouXiang" style="background:${TouXiangYanSe("林小满")}">林</span><div><b>学生 · 林小满</b><small>20260101 / 123456</small></div></div>
      <div class="ZhangHaoHang"><span class="XiaoTouXiang" style="background:${TouXiangYanSe("汪北阳")}">汪</span><div><b>业务员 · 汪北阳</b><small>yewu01 / 123456</small></div></div>
      <div class="ZhangHaoHang"><span class="XiaoTouXiang" style="background:${TouXiangYanSe("系统管理员")}">系</span><div><b>管理员 · 系统管理员</b><small>admin / 123456</small></div></div>
    </section>
    <section class="BangZhuKa">
      <h3>命名约定</h3>
      <p>所有自定义变量、函数、结构体与 JSON 字段均使用中文拼音首字母大写（CamelCase）形式。</p>
      <div class="DaiMaKuai"><span>校园卡：</span><code>XiaoYuanKa</code><br><span>用户编号：</span><code>YongHuBianHao</code><br><span>充值：</span><code>ChongZhi()</code><br><span>余额（分）：</span><code>YuEFen</code></div>
    </section>
    <section class="BangZhuKa">
      <h3>现场演示路线</h3>
      <ol class="YanShiLuXian">
        <li><b>学生端</b>：登录 → 查看余额 → 充值 → 付款码消费 → 查看账单</li>
        <li><b>业务员端</b>：用户查询 → 开卡 → 挂失 / 解挂</li>
        <li><b>管理端</b>：数据总览 → 用户管理 → 交易流水</li>
        <li><b>C 核心版</b>：编译运行 → 独立测试 62 项</li>
      </ol>
    </section>
  </div>`;
}

/* -------------------- 启动 -------------------- */
window.addEventListener("error", function (ShiJian) {
  const TiShiJieDian = document.getElementById("TingShiCeng");
  if (TiShiJieDian) {
    TiShiJieDian.innerHTML = `<div class="TingShi CuoWu">页面脚本错误：${ZhuanYi(ShiJian.message)}</div>`;
  }
});
KaiShi();
