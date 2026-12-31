# -*- coding: utf-8 -*-
"""星云校园卡 · Web 可视化演示版后端。

只使用 Python 标准库，内置一个小型 HTTP 服务：
- 用户 / 校园卡：直接读写 C 语言核心版同格式的 data.dat（小端序）；
- 流水明细：另外保存在 liushui.json，供余额变动记录与统计图表使用；
- 自定义变量、函数、类与 JSON 字段统一使用中文拼音首字母大写。
运行：python FuWuQi.py  （默认 http://127.0.0.1:8765）
"""
from __future__ import annotations

import argparse
import json
import mimetypes
import os
import random
import re
import secrets
import struct
import sys
import threading
import time
import webbrowser
from datetime import datetime, timedelta
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

GenMuLu = Path(__file__).resolve().parent
WangYeMuLu = GenMuLu / "web"

# ------------------------- 与 C 核心版一致的常量 -------------------------
ZuiDaYongHuShu = 100
ZuiDaXiaoYuanKaShu = 100
ZiFuChuanChangDu = 32
KaHaoChangDu = 12
ZuiDaYuEFen = 1000000          # 10000.00 元，以“分”为单位
JueSeGuanLiYuan = 1
JueSeYeWuYuan = 2
JueSeKaYongHu = 3
KaZhengChang = 1
KaGuaShi = 2
JueSeMingChengBiao = {1: "管理员", 2: "业务员", 3: "学生"}
ZhuangTaiMingChengBiao = {1: "正常", 2: "已挂失"}
ShuJuBiaoShi = b"CARDDB2\0"
ZhiFuFangShiBiao = ["微信支付", "支付宝", "银行卡", "校园充值机"]
ShangHuBiao = [
    ("学苑食堂", "餐饮"),
    ("云选超市", "超市"),
    ("校园巴士", "交通"),
    ("图书馆打印", "图书文印"),
    ("宿舍水电", "生活缴费"),
    ("云选咖啡", "餐饮"),
]
DengLuPiaoJuMing = "XingYunHuiHua"

XueShengXingMingBiao = [
    "林小满", "苏清和", "沈知夏", "陈一诺", "周予安", "陆星野", "许嘉木", "顾明川",
    "江晚晴", "宋知意", "夏予墨", "唐可心", "秦书瑶", "程亦航", "方梓涵", "白景行",
    "谢云舒", "贺子衿", "韩思齐", "叶书言", "孟星河", "季安宁", "梁又青", "乔念念",
    "邱宇航", "顾星辰", "罗嘉宁", "温以宁", "程乐瑶", "段清欢", "裴知遥", "魏安然",
    "严书意", "苏念慈", "高景耀", "何知秋", "杜明朗", "谭若溪", "徐星澜", "曹雨眠",
    "余可期",
][:40]


class YeWuCuoWu(Exception):
    """可直接展示给用户的业务错误。"""


class QuanXianCuoWu(Exception):
    """当前登录角色没有执行该操作的权限。"""


class WeiDengLu(Exception):
    """尚未登录或登录状态已失效。"""


def JinEWen(Fen: int) -> str:
    """把“分”转成不带货币符号的两位小数字符串。"""
    Qian = "-" if Fen < 0 else ""
    JueDui = abs(int(Fen))
    return f"{Qian}{JueDui // 100}.{JueDui % 100:02d}"


def JieXiJinE(Zhi) -> int:
    """把输入的金额解析为“分”。只允许 1~7 位整数与最多两位小数。"""
    if isinstance(Zhi, bool) or Zhi is None:
        raise YeWuCuoWu("金额格式不正确，请输入最多两位小数的金额。")
    WenBen = str(Zhi).strip()
    PiPei = re.fullmatch(r"(\d{1,7})(?:\.(\d{1,2}))?", WenBen)
    if PiPei is None:
        raise YeWuCuoWu("金额格式不正确，请输入最多两位小数的金额。")
    Fen = int(PiPei.group(1)) * 100 + int((PiPei.group(2) or "").ljust(2, "0"))
    if Fen <= 0:
        raise YeWuCuoWu("金额必须大于 0.00 元。")
    if Fen > ZuiDaYuEFen:
        raise YeWuCuoWu("单笔金额不能超过 10000.00 元。")
    return Fen


def HeFaZhangHao(ZhangHao: str) -> bool:
    return 1 <= len(ZhangHao) <= 20 and not re.search(r"\s", ZhangHao) and ZhangHao != "0"


def HeFaMiMa(MiMa: str) -> bool:
    return 1 <= len(MiMa) <= 20 and not re.search(r"\s", MiMa)


def BianMaZiDuan(WenBen: str, ChangDu: int) -> bytes:
    """按 C 风格定长字符数组编码：UTF-8 字节 + 补零。"""
    ZiJie = str(WenBen).encode("utf-8")
    if len(ZiJie) >= ChangDu:
        ZiJie = ZiJie[: ChangDu - 1]
    return ZiJie.ljust(ChangDu, b"\0")


def JieMaZiDuan(ZiJie: bytes) -> str:
    return ZiJie.split(b"\0", 1)[0].decode("utf-8", errors="replace")


class ShuJuKu:
    """内存数据 + data.dat（C 核心版同格式）+ liushui.json（交易流水）。"""

    def __init__(self, ShuJuMuLu: Path):
        self.MuLu = Path(ShuJuMuLu)
        self.MuLu.mkdir(parents=True, exist_ok=True)
        self.ShuJuWenJian = self.MuLu / "data.dat"
        self.LiuShuiWenJian = self.MuLu / "liushui.json"
        self.Suo = threading.RLock()
        self.YongHuLieBiao: list[dict] = []
        self.XiaoYuanKaLieBiao: list[dict] = []
        self.LiuShuiLieBiao: list[dict] = []
        self.XiaYiLiuShuiHao = 1
        self.JiaZai()

    # ------------------------- 初始化与持久化 -------------------------
    def JiaZai(self) -> None:
        if self.ShuJuWenJian.exists():
            self.DuQuShuJu()
            self.DuQuLiuShui()
        else:
            self.ShengChengShiLiShuJu()
            self.BaoCunShuJu()
            self.BaoCunLiuShui()

    def DuQuShuJu(self) -> None:
        ZiJie = self.ShuJuWenJian.read_bytes()
        if len(ZiJie) < 16:
            raise RuntimeError("data.dat 长度不足，文件可能已损坏。")
        MoShu, YongHuShu, KaShu = struct.unpack_from("<8sii", ZiJie, 0)
        if MoShu != ShuJuBiaoShi:
            raise RuntimeError("data.dat 文件标识不正确，拒绝载入。")
        if not (1 <= YongHuShu <= ZuiDaYongHuShu) or not (0 <= KaShu <= ZuiDaXiaoYuanKaShu):
            raise RuntimeError("data.dat 文件头中的数量超出范围。")
        ChangDu = 16 + YongHuShu * 104 + KaShu * 32
        if len(ZiJie) != ChangDu:
            raise RuntimeError("data.dat 长度与文件头记录数不一致。")
        YongHuLieBiao = []
        PianYi = 16
        for _ in range(YongHuShu):
            BianHao, ZhangHao, MiMa, XingMing, JueSe = struct.unpack_from("<i32s32s32si", ZiJie, PianYi)
            PianYi += 104
            YongHuLieBiao.append({
                "BianHao": BianHao,
                "ZhangHao": JieMaZiDuan(ZhangHao),
                "MiMa": JieMaZiDuan(MiMa),
                "XingMing": JieMaZiDuan(XingMing),
                "JueSe": JueSe,
            })
        XiaoYuanKaLieBiao = []
        for _ in range(KaShu):
            KaHao, YongHuBianHao, YuE, ZhuangTai = struct.unpack_from("<12sidi4x", ZiJie, PianYi)
            PianYi += 32
            XiaoYuanKaLieBiao.append({
                "KaHao": JieMaZiDuan(KaHao),
                "YongHuBianHao": YongHuBianHao,
                "YuEFen": int(round(YuE * 100)),
                "ZhuangTai": ZhuangTai,
            })
        self.JianYanShuJu(YongHuLieBiao, XiaoYuanKaLieBiao)
        self.YongHuLieBiao = YongHuLieBiao
        self.XiaoYuanKaLieBiao = XiaoYuanKaLieBiao

    def JianYanShuJu(self, YongHuLieBiao: list[dict], XiaoYuanKaLieBiao: list[dict]) -> None:
        BianHaoJi = set()
        ZhangHaoJi = set()
        for YongHu in YongHuLieBiao:
            if YongHu["BianHao"] <= 0 or YongHu["BianHao"] in BianHaoJi:
                raise RuntimeError("data.dat 中存在重复或非法用户编号。")
            if not YongHu["ZhangHao"] or not HeFaZhangHao(YongHu["ZhangHao"]):
                raise RuntimeError("data.dat 中存在非法账号。")
            if YongHu["ZhangHao"] in ZhangHaoJi:
                raise RuntimeError("data.dat 中存在重复账号。")
            if not YongHu["MiMa"] or not YongHu["XingMing"]:
                raise RuntimeError("data.dat 中存在空的密码或姓名。")
            if YongHu["JueSe"] not in JueSeMingChengBiao:
                raise RuntimeError("data.dat 中存在非法角色。")
            BianHaoJi.add(YongHu["BianHao"])
            ZhangHaoJi.add(YongHu["ZhangHao"])
        YongHuBiao = {YongHu["BianHao"]: YongHu for YongHu in YongHuLieBiao}
        if 1 not in YongHuBiao or YongHuBiao[1]["JueSe"] != JueSeGuanLiYuan:
            raise RuntimeError("data.dat 中缺少初始管理员。")
        KaHaoJi = set()
        ChiKaRenJi = set()
        for Ka in XiaoYuanKaLieBiao:
            if not Ka["KaHao"] or Ka["KaHao"] in KaHaoJi:
                raise RuntimeError("data.dat 中存在重复或空卡号。")
            if Ka["YongHuBianHao"] not in YongHuBiao:
                raise RuntimeError("data.dat 中存在没有对应持卡人的校园卡。")
            if YongHuBiao[Ka["YongHuBianHao"]]["JueSe"] != JueSeKaYongHu:
                raise RuntimeError("data.dat 中只有卡用户（学生）可以持卡。")
            if Ka["YongHuBianHao"] in ChiKaRenJi:
                raise RuntimeError("data.dat 中同一用户存在多张校园卡。")
            if Ka["ZhuangTai"] not in (KaZhengChang, KaGuaShi):
                raise RuntimeError("data.dat 中存在非法卡片状态。")
            if not (0 <= Ka["YuEFen"] <= ZuiDaYuEFen):
                raise RuntimeError("data.dat 中存在超出上限的余额。")
            KaHaoJi.add(Ka["KaHao"])
            ChiKaRenJi.add(Ka["YongHuBianHao"])

    def BaoCunShuJu(self) -> None:
        with self.Suo:
            Bu = bytearray()
            Bu += struct.pack("<8sii", ShuJuBiaoShi, len(self.YongHuLieBiao), len(self.XiaoYuanKaLieBiao))
            for YongHu in self.YongHuLieBiao:
                Bu += struct.pack(
                    "<i32s32s32si",
                    YongHu["BianHao"],
                    BianMaZiDuan(YongHu["ZhangHao"], ZiFuChuanChangDu),
                    BianMaZiDuan(YongHu["MiMa"], ZiFuChuanChangDu),
                    BianMaZiDuan(YongHu["XingMing"], ZiFuChuanChangDu),
                    YongHu["JueSe"],
                )
            for Ka in self.XiaoYuanKaLieBiao:
                Bu += struct.pack(
                    "<12sidi4x",
                    BianMaZiDuan(Ka["KaHao"], KaHaoChangDu),
                    Ka["YongHuBianHao"],
                    Ka["YuEFen"] / 100.0,
                    Ka["ZhuangTai"],
                )
            LinShiWenJian = self.ShuJuWenJian.with_name(self.ShuJuWenJian.name + ".tmp")
            LinShiWenJian.write_bytes(bytes(Bu))
            os.replace(LinShiWenJian, self.ShuJuWenJian)

    def DuQuLiuShui(self) -> None:
        if not self.LiuShuiWenJian.exists():
            self.LiuShuiLieBiao = []
            self.XiaYiLiuShuiHao = 1
            self.BaoCunLiuShui()
            return
        try:
            Bao = json.loads(self.LiuShuiWenJian.read_text(encoding="utf-8"))
            LiuShuiLieBiao = Bao.get("LiuShuiLieBiao", [])
            if not isinstance(LiuShuiLieBiao, list):
                raise ValueError("流水格式不正确")
        except Exception as CuoWu:
            raise RuntimeError(f"liushui.json 无法读取：{CuoWu}") from CuoWu
        self.LiuShuiLieBiao = sorted(LiuShuiLieBiao, key=lambda Xiang: (Xiang["ShiJian"], Xiang["LiuShuiHao"]))
        self.XiaYiLiuShuiHao = int(Bao.get("XiaYiLiuShuiHao", len(self.LiuShuiLieBiao) + 1))

    def BaoCunLiuShui(self) -> None:
        with self.Suo:
            LinShiWenJian = self.LiuShuiWenJian.with_name(self.LiuShuiWenJian.name + ".tmp")
            LinShiWenJian.write_text(
                json.dumps({"XiaYiLiuShuiHao": self.XiaYiLiuShuiHao, "LiuShuiLieBiao": self.LiuShuiLieBiao},
                           ensure_ascii=False, indent=1),
                encoding="utf-8",
            )
            os.replace(LinShiWenJian, self.LiuShuiWenJian)

    # ------------------------- 演示数据 -------------------------
    def ShengChengShiLiShuJu(self) -> None:
        SuiJi = random.Random(20261221)
        YongHuLieBiao = [
            {"BianHao": 1, "ZhangHao": "admin", "MiMa": "123456", "XingMing": "系统管理员", "JueSe": 1},
            {"BianHao": 2, "ZhangHao": "yewu01", "MiMa": "123456", "XingMing": "汪北阳", "JueSe": 2},
            {"BianHao": 3, "ZhangHao": "yewu02", "MiMa": "123456", "XingMing": "周雨桐", "JueSe": 2},
        ]
        XueShengZhangHaoLieBiao = [f"2026{i:04d}" for i in range(101, 141)]
        for XuHao, (ZhangHao, XingMing) in enumerate(zip(XueShengZhangHaoLieBiao, XueShengXingMingBiao)):
            YongHuLieBiao.append({"BianHao": 4 + XuHao, "ZhangHao": ZhangHao, "MiMa": "123456",
                                  "XingMing": XingMing, "JueSe": 3})
        XiaoYuanKaLieBiao = []
        for XuHao in range(38):
            XiaoYuanKaLieBiao.append({
                "KaHao": "XY" + XueShengZhangHaoLieBiao[XuHao],
                "YongHuBianHao": 4 + XuHao,
                "YuEFen": 0,
                "ZhuangTai": KaGuaShi if XuHao == 5 else KaZhengChang,
            })
        self.YongHuLieBiao = YongHuLieBiao
        self.XiaoYuanKaLieBiao = XiaoYuanKaLieBiao
        self.LiuShuiLieBiao = []
        self.XiaYiLiuShuiHao = 1
        JinTian = datetime.now().replace(second=0, microsecond=0)
        LiuShuiBiao = []

        def TianJia(KaHao: str, YongHuBianHao: int, LeiXing: str, JinEFen: int, ShangHu: str,
                    FenLei: str, ShiJian: datetime, YuEFen: int) -> None:
            LiuShuiBiao.append({
                "LiuShuiHao": 0,
                "KaHao": KaHao,
                "YongHuBianHao": YongHuBianHao,
                "LeiXing": LeiXing,
                "JinEFen": JinEFen,
                "ShangHu": ShangHu,
                "FenLei": FenLei,
                "ShiJian": ShiJian.strftime("%Y-%m-%d %H:%M"),
                "YuEFen": YuEFen,
            })

        def SuiJiShiKe(RiQi: datetime, DuanHao: int, DuanShu: int) -> datetime:
            """在一天内的若干时间段里取一个时刻；今天不会生成未来时间。"""
            ShangWu = RiQi.replace(hour=7, minute=20) + timedelta(minutes=DuanHao * 150 + SuiJi.randint(0, 50))
            XiaWu = RiQi.replace(hour=12, minute=0) + timedelta(minutes=DuanHao * 110 + SuiJi.randint(0, 70))
            ShiKe = ShangWu if SuiJi.random() < 0.45 else XiaWu
            if RiQi.date() == JinTian.date():
                ZuiWan = min(JinTian - timedelta(minutes=4), RiQi.replace(hour=19, minute=20))
                if ZuiWan <= RiQi.replace(hour=6, minute=30):
                    return RiQi.replace(hour=6, minute=50)
                QiShi = RiQi.replace(hour=6, minute=50)
                FanWei = int((ZuiWan - QiShi).total_seconds() // 60)
                if FanWei <= 1:
                    return ZuiWan
                return QiShi + timedelta(minutes=SuiJi.randrange(0, FanWei))
            return ShiKe

        for XuHao, Ka in enumerate(XiaoYuanKaLieBiao):
            if Ka["YongHuBianHao"] == 4:
                continue  # 演示学生「林小满」单独写入一份完整、可核对的流水
            YuEFen = SuiJi.randrange(10000, 32000)
            for ChaoQian in range(-6, 1):
                RiQi = (JinTian + timedelta(days=ChaoQian)).replace(hour=0, minute=0)
                ShiJianLieBiao = sorted(SuiJiShiKe(RiQi, DuanHao, 2) for DuanHao in range(SuiJi.randint(1, 2)))
                for XuHaoShiJian, ShiKe in enumerate(ShiJianLieBiao):
                    Quan = SuiJi.random()
                    if Quan < 0.40:
                        ShangHu, FenLei, ZuiDi, ZuiGao = "学苑食堂", "餐饮", 800, 2600
                    elif Quan < 0.63:
                        ShangHu, FenLei, ZuiDi, ZuiGao = "云选超市", "超市", 500, 4200
                    elif Quan < 0.75:
                        ShangHu, FenLei, ZuiDi, ZuiGao = "校园巴士", "交通", 100, 200
                    elif Quan < 0.83:
                        ShangHu, FenLei, ZuiDi, ZuiGao = "图书馆打印", "图书文印", 50, 500
                    elif Quan < 0.90:
                        ShangHu, FenLei, ZuiDi, ZuiGao = "宿舍水电", "生活缴费", 1000, 5000
                    else:
                        ShangHu, FenLei, ZuiDi, ZuiGao = "云选咖啡", "餐饮", 900, 2200
                    JinEFen = SuiJi.randrange(ZuiDi, ZuiGao + 1)
                    JinEFen = (JinEFen + 5) // 10 * 10
                    if YuEFen < JinEFen + 500 or (XuHaoShiJian == 0 and SuiJi.random() < 0.15):
                        ChongZhiFen = SuiJi.choice([5000, 10000, 20000])
                        if YuEFen + ChongZhiFen > ZuiDaYuEFen:
                            ChongZhiFen = max(0, ZuiDaYuEFen - YuEFen)
                        if ChongZhiFen > 0:
                            YuEFen += ChongZhiFen
                            TianJia(Ka["KaHao"], Ka["YongHuBianHao"], "ChongZhi", ChongZhiFen,
                                    SuiJi.choice(["微信支付", "支付宝"]), "充值",
                                    ShiKe - timedelta(minutes=18), YuEFen)
                    if YuEFen < JinEFen:
                        continue
                    YuEFen -= JinEFen
                    TianJia(Ka["KaHao"], Ka["YongHuBianHao"], "XiaoFei", JinEFen, ShangHu, FenLei, ShiKe, YuEFen)
            Ka["YuEFen"] = YuEFen

        # 演示学生林小满：11 笔流水，从 322.30 元到 386.50 元，逐笔可核对
        LinYongHu = 4
        LinKaHao = "XY20260101"
        LinYuEFen = 32230
        DongZuoLieBiao = [
            (-6, "08:15", "ChongZhi", 10000, "微信支付", "充值"),
            (-6, "12:05", "XiaoFei", 1450, "学苑食堂", "餐饮"),
            (-5, "07:40", "XiaoFei", 100, "校园巴士", "交通"),
            (-5, "13:20", "XiaoFei", 200, "图书馆打印", "图书文印"),
            (-4, "18:40", "XiaoFei", 1830, "云选超市", "超市"),
            (-3, "12:15", "XiaoFei", 1350, "学苑食堂", "餐饮"),
            (-2, "09:12", "ChongZhi", 5000, "支付宝", "充值"),
            (-2, "12:10", "XiaoFei", 1200, "学苑食堂", "餐饮"),
            (-1, "12:06", "XiaoFei", 1500, "学苑食堂", "餐饮"),
            (-1, "18:20", "XiaoFei", 850, "云选超市", "超市"),
            (0, "07:42", "XiaoFei", 100, "校园巴士", "交通"),
        ]
        for TianShu, ShiKeWenBen, LeiXing, JinEFen, ShangHu, FenLei in DongZuoLieBiao:
            ShiJian = (JinTian + timedelta(days=TianShu))
            Shi, Fen = (int(BuFen) for BuFen in ShiKeWenBen.split(":"))
            if TianShu == 0 and JinTian.time() < datetime.strptime("08:05", "%H:%M").time():
                ShiJian = ShiJian.replace(hour=0, minute=10)
            else:
                ShiJian = ShiJian.replace(hour=Shi, minute=Fen)
            LinYuEFen += JinEFen if LeiXing == "ChongZhi" else -JinEFen
            TianJia(LinKaHao, LinYongHu, LeiXing, JinEFen, ShangHu, FenLei, ShiJian, LinYuEFen)
        for Ka in XiaoYuanKaLieBiao:
            if Ka["YongHuBianHao"] == LinYongHu:
                Ka["YuEFen"] = LinYuEFen

        LiuShuiBiao.sort(key=lambda Xiang: (Xiang["ShiJian"], Xiang["KaHao"]))
        for XuHao, Xiang in enumerate(LiuShuiBiao, 1):
            Xiang["LiuShuiHao"] = XuHao
        self.LiuShuiLieBiao = LiuShuiBiao
        self.XiaYiLiuShuiHao = len(LiuShuiBiao) + 1

    # ------------------------- 查询辅助 -------------------------
    def ZhaoYongHu(self, BianHao: int) -> dict | None:
        for YongHu in self.YongHuLieBiao:
            if YongHu["BianHao"] == BianHao:
                return YongHu
        return None

    def ZhaoYongHuZhangHao(self, ZhangHao: str) -> dict | None:
        for YongHu in self.YongHuLieBiao:
            if YongHu["ZhangHao"] == ZhangHao:
                return YongHu
        return None

    def ZhaoKaYongHu(self, YongHuBianHao: int) -> dict | None:
        for Ka in self.XiaoYuanKaLieBiao:
            if Ka["YongHuBianHao"] == YongHuBianHao:
                return Ka
        return None

    def ZhaoKaHao(self, KaHao: str) -> dict | None:
        for Ka in self.XiaoYuanKaLieBiao:
            if Ka["KaHao"] == KaHao:
                return Ka
        return None

    def GongKaiYongHu(self, YongHu: dict) -> dict:
        with self.Suo:
            Ka = self.ZhaoKaYongHu(YongHu["BianHao"])
            return {
                "BianHao": YongHu["BianHao"],
                "ZhangHao": YongHu["ZhangHao"],
                "XingMing": YongHu["XingMing"],
                "JueSe": YongHu["JueSe"],
                "JueSeMing": JueSeMingChengBiao.get(YongHu["JueSe"], "未知"),
                "YouKa": Ka is not None,
                "KaHao": Ka["KaHao"] if Ka else "",
                "ZhuangTai": Ka["ZhuangTai"] if Ka else 0,
                "ZhuangTaiMing": ZhuangTaiMingChengBiao.get(Ka["ZhuangTai"], "未开卡") if Ka else "未开卡",
                "YuEFen": Ka["YuEFen"] if Ka else 0,
                "YuE": JinEWen(Ka["YuEFen"]) if Ka else "0.00",
            }

    def GongKaiLiuShui(self, LiuShui: dict) -> dict:
        YongHu = self.ZhaoYongHu(LiuShui["YongHuBianHao"])
        return {
            **LiuShui,
            "XingMing": YongHu["XingMing"] if YongHu else "未知用户",
            "ZhangHao": YongHu["ZhangHao"] if YongHu else "",
            "JinE": JinEWen(LiuShui["JinEFen"]),
            "YuE": JinEWen(LiuShui["YuEFen"]),
        }

    def YongHuQuanBu(self) -> list[dict]:
        with self.Suo:
            LieBiao = [self.GongKaiYongHu(YongHu) for YongHu in self.YongHuLieBiao]
            LieBiao.sort(key=lambda Xiang: ({3: 0, 2: 1, 1: 2}.get(Xiang["JueSe"], 9), Xiang["BianHao"]))
            return LieBiao

    def LiuShuiQuanBu(self, YongHuBianHao: int | None = None, KaHao: str | None = None) -> list[dict]:
        with self.Suo:
            LieBiao = self.LiuShuiLieBiao
            if YongHuBianHao is not None:
                LieBiao = [Xiang for Xiang in LieBiao if Xiang["YongHuBianHao"] == YongHuBianHao]
            if KaHao:
                LieBiao = [Xiang for Xiang in LieBiao if Xiang["KaHao"] == KaHao]
            return [self.GongKaiLiuShui(Xiang) for Xiang in sorted(LieBiao, key=lambda X: (X["ShiJian"], X["LiuShuiHao"]), reverse=True)]

    # ------------------------- 业务方法 -------------------------
    def DengLu(self, ZhangHao: str, MiMa: str) -> dict:
        ZhangHao = str(ZhangHao or "").strip()
        YongHu = self.ZhaoYongHuZhangHao(ZhangHao)
        if YongHu is None:
            raise YeWuCuoWu("账号不存在，请检查后重试。")
        if YongHu["MiMa"] != str(MiMa or ""):
            raise YeWuCuoWu("密码不正确，请重新输入。")
        return self.GongKaiYongHu(YongHu)

    def QuYongHu(self, YongHuBianHao: int) -> dict:
        YongHu = self.ZhaoYongHu(YongHuBianHao)
        if YongHu is None:
            raise WeiDengLu("当前账号已不存在，请重新登录。")
        return self.GongKaiYongHu(YongHu)

    def ZhuCe(self, ZhangHao: str, MiMa: str, XingMing: str) -> dict:
        with self.Suo:
            ZhangHao = str(ZhangHao or "").strip()
            XingMing = str(XingMing or "").strip()
            if not HeFaZhangHao(ZhangHao):
                raise YeWuCuoWu("账号须为 1—20 位且不含空白，不能使用 0。")
            if not HeFaMiMa(str(MiMa or "")):
                raise YeWuCuoWu("密码须为 1—20 位且不含空白。")
            if not XingMing or len(XingMing.encode("utf-8")) >= ZiFuChuanChangDu:
                raise YeWuCuoWu("姓名不能为空且长度不能超过 31 字节。")
            if self.ZhaoYongHuZhangHao(ZhangHao) is not None:
                raise YeWuCuoWu("账号已存在。")
            if len(self.YongHuLieBiao) >= ZuiDaYongHuShu:
                raise YeWuCuoWu("用户数量已达到容量上限。")
            BianHao = max(YongHu["BianHao"] for YongHu in self.YongHuLieBiao) + 1
            YongHu = {"BianHao": BianHao, "ZhangHao": ZhangHao, "MiMa": str(MiMa), "XingMing": XingMing,
                      "JueSe": JueSeKaYongHu}
            self.YongHuLieBiao.append(YongHu)
            self.BaoCunShuJu()
            return self.GongKaiYongHu(YongHu)

    def ChuangJianYongHu(self, ZhangHao: str, MiMa: str, XingMing: str, JueSe: int) -> dict:
        with self.Suo:
            ZhangHao = str(ZhangHao or "").strip()
            XingMing = str(XingMing or "").strip()
            if not HeFaZhangHao(ZhangHao):
                raise YeWuCuoWu("账号须为 1—20 位且不含空白，不能使用 0。")
            if not HeFaMiMa(str(MiMa or "")):
                raise YeWuCuoWu("密码须为 1—20 位且不含空白。")
            if not XingMing or len(XingMing.encode("utf-8")) >= ZiFuChuanChangDu:
                raise YeWuCuoWu("姓名不能为空且长度不能超过 31 字节。")
            try:
                JueSe = int(JueSe)
            except (TypeError, ValueError):
                raise YeWuCuoWu("角色取值不正确。")
            if JueSe not in JueSeMingChengBiao:
                raise YeWuCuoWu("角色取值不正确。")
            if self.ZhaoYongHuZhangHao(ZhangHao) is not None:
                raise YeWuCuoWu("账号已存在。")
            if len(self.YongHuLieBiao) >= ZuiDaYongHuShu:
                raise YeWuCuoWu("用户数量已达到容量上限。")
            BianHao = max(YongHu["BianHao"] for YongHu in self.YongHuLieBiao) + 1
            YongHu = {"BianHao": BianHao, "ZhangHao": ZhangHao, "MiMa": str(MiMa), "XingMing": XingMing,
                      "JueSe": JueSe}
            self.YongHuLieBiao.append(YongHu)
            self.BaoCunShuJu()
            return self.GongKaiYongHu(YongHu)

    def ShanChuYongHu(self, BianHao: int) -> None:
        with self.Suo:
            YongHu = self.ZhaoYongHu(BianHao)
            if YongHu is None:
                raise YeWuCuoWu("用户不存在。")
            if YongHu["BianHao"] == 1:
                raise YeWuCuoWu("初始管理员不能删除。")
            Ka = self.ZhaoKaYongHu(BianHao)
            if Ka is not None and Ka["YuEFen"] != 0:
                raise YeWuCuoWu("该用户的校园卡还有余额，不能删除。")
            if Ka is not None:
                self.XiaoYuanKaLieBiao.remove(Ka)
            self.YongHuLieBiao.remove(YongHu)
            self.BaoCunShuJu()

    def KaiKa(self, YongHuBianHao: int) -> dict:
        with self.Suo:
            YongHu = self.ZhaoYongHu(YongHuBianHao)
            if YongHu is None:
                raise YeWuCuoWu("用户不存在。")
            if YongHu["JueSe"] != JueSeKaYongHu:
                raise YeWuCuoWu("只有学生（卡用户）可以开卡。")
            if self.ZhaoKaYongHu(YongHuBianHao) is not None:
                raise YeWuCuoWu("该用户已经开卡。")
            if len(self.XiaoYuanKaLieBiao) >= ZuiDaXiaoYuanKaShu:
                raise YeWuCuoWu("校园卡数量已达到上限。")
            ZuiDaHaoMa = 20260138
            for Ka in self.XiaoYuanKaLieBiao:
                if Ka["KaHao"].startswith("XY") and Ka["KaHao"][2:].isdigit():
                    ZuiDaHaoMa = max(ZuiDaHaoMa, int(Ka["KaHao"][2:]))
            while True:
                ZuiDaHaoMa += 1
                KaHao = "XY%08d" % ZuiDaHaoMa
                if self.ZhaoKaHao(KaHao) is None and len(KaHao) < KaHaoChangDu:
                    break
            Ka = {"KaHao": KaHao, "YongHuBianHao": YongHuBianHao, "YuEFen": 0, "ZhuangTai": KaZhengChang}
            self.XiaoYuanKaLieBiao.append(Ka)
            self.BaoCunShuJu()
            return {"KaHao": KaHao, "YongHuBianHao": YongHuBianHao, "ZhuangTai": KaZhengChang}

    def GuaShi(self, KaHao: str) -> None:
        with self.Suo:
            Ka = self.ZhaoKaHao(KaHao)
            if Ka is None:
                raise YeWuCuoWu("未找到该校园卡。")
            if Ka["ZhuangTai"] == KaGuaShi:
                raise YeWuCuoWu("该卡已经挂失，无需重复操作。")
            Ka["ZhuangTai"] = KaGuaShi
            self.BaoCunShuJu()

    def JieGua(self, KaHao: str) -> None:
        with self.Suo:
            Ka = self.ZhaoKaHao(KaHao)
            if Ka is None:
                raise YeWuCuoWu("未找到该校园卡。")
            if Ka["ZhuangTai"] == KaZhengChang:
                raise YeWuCuoWu("该卡状态正常，无需解挂。")
            Ka["ZhuangTai"] = KaZhengChang
            self.BaoCunShuJu()

    def JiLuLiuShui(self, Ka: dict, LeiXing: str, JinEFen: int, ShangHu: str, FenLei: str) -> dict:
        LiuShui = {
            "LiuShuiHao": self.XiaYiLiuShuiHao,
            "KaHao": Ka["KaHao"],
            "YongHuBianHao": Ka["YongHuBianHao"],
            "LeiXing": LeiXing,
            "JinEFen": JinEFen,
            "ShangHu": ShangHu,
            "FenLei": FenLei,
            "ShiJian": datetime.now().strftime("%Y-%m-%d %H:%M"),
            "YuEFen": Ka["YuEFen"],
        }
        self.XiaYiLiuShuiHao += 1
        self.LiuShuiLieBiao.append(LiuShui)
        self.LiuShuiLieBiao.sort(key=lambda Xiang: (Xiang["ShiJian"], Xiang["LiuShuiHao"]))
        return LiuShui

    def ChongZhi(self, YongHuBianHao: int, JinE, FangShi: str = "微信支付") -> dict:
        with self.Suo:
            Ka = self.ZhaoKaYongHu(YongHuBianHao)
            if Ka is None:
                raise YeWuCuoWu("该账号尚未开卡，不能充值。")
            if Ka["ZhuangTai"] == KaGuaShi:
                raise YeWuCuoWu("校园卡已挂失，不能充值。")
            Fen = JieXiJinE(JinE)
            if Ka["YuEFen"] + Fen > ZuiDaYuEFen:
                raise YeWuCuoWu("充值后余额不能超过上限 10000.00 元。")
            FangShi = str(FangShi or "微信支付")
            if FangShi not in ZhiFuFangShiBiao:
                FangShi = "微信支付"
            Ka["YuEFen"] += Fen
            self.JiLuLiuShui(Ka, "ChongZhi", Fen, FangShi, "充值")
            self.BaoCunShuJu()
            self.BaoCunLiuShui()
            return self.GongKaiYongHu(self.ZhaoYongHu(YongHuBianHao))

    def XiaoFei(self, YongHuBianHao: int, JinE, ShangHu: str, FenLei: str) -> dict:
        with self.Suo:
            Ka = self.ZhaoKaYongHu(YongHuBianHao)
            if Ka is None:
                raise YeWuCuoWu("该账号尚未开卡，不能消费。")
            if Ka["ZhuangTai"] == KaGuaShi:
                raise YeWuCuoWu("校园卡已挂失，不能消费。")
            Fen = JieXiJinE(JinE)
            if Fen > Ka["YuEFen"]:
                raise YeWuCuoWu("余额不足，无法完成本次支付。")
            ShangHu = str(ShangHu or "校园消费").strip()[:30] or "校园消费"
            FenLei = str(FenLei or "其他").strip()[:12] or "其他"
            Ka["YuEFen"] -= Fen
            self.JiLuLiuShui(Ka, "XiaoFei", Fen, ShangHu, FenLei)
            self.BaoCunShuJu()
            self.BaoCunLiuShui()
            return self.GongKaiYongHu(self.ZhaoYongHu(YongHuBianHao))

    def ShangHuShouKuan(self, KaHao: str, JinE, ShangHu: str, FenLei: str) -> dict:
        with self.Suo:
            Ka = self.ZhaoKaHao(KaHao)
            if Ka is None:
                raise YeWuCuoWu("未找到该校园卡。")
            if Ka["ZhuangTai"] == KaGuaShi:
                raise YeWuCuoWu("校园卡已挂失，不能消费。")
            Fen = JieXiJinE(JinE)
            if Fen > Ka["YuEFen"]:
                raise YeWuCuoWu("余额不足，无法完成本次支付。")
            Ka["YuEFen"] -= Fen
            self.JiLuLiuShui(Ka, "XiaoFei", Fen, str(ShangHu or "校园商户"), str(FenLei or "其他"))
            self.BaoCunShuJu()
            self.BaoCunLiuShui()
            return self.GongKaiYongHu(self.ZhaoYongHu(Ka["YongHuBianHao"]))

    def XiuGaiMiMa(self, YongHuBianHao: int, JiuMiMa: str, XinMiMa: str) -> None:
        with self.Suo:
            YongHu = self.ZhaoYongHu(YongHuBianHao)
            if YongHu is None:
                raise WeiDengLu("当前账号已不存在，请重新登录。")
            if YongHu["MiMa"] != str(JiuMiMa or ""):
                raise YeWuCuoWu("原密码不正确。")
            if not HeFaMiMa(str(XinMiMa or "")):
                raise YeWuCuoWu("新密码须为 1—20 位且不含空白。")
            if str(XinMiMa) == YongHu["MiMa"]:
                raise YeWuCuoWu("新密码不能与原密码相同。")
            YongHu["MiMa"] = str(XinMiMa)
            self.BaoCunShuJu()

    # ------------------------- 统计 -------------------------
    def ZongLan(self) -> dict:
        with self.Suo:
            JinTian = datetime.now()
            JinTianWenBen = JinTian.strftime("%Y-%m-%d")
            ZuoRiWenBen = (JinTian - timedelta(days=1)).strftime("%Y-%m-%d")
            JinRiLiuShui = [Xiang for Xiang in self.LiuShuiLieBiao if Xiang["ShiJian"].startswith(JinTianWenBen)]
            JinRiXiaoFeiFen = sum(Xiang["JinEFen"] for Xiang in JinRiLiuShui if Xiang["LeiXing"] == "XiaoFei")
            ZuoRiXiaoFeiFen = sum(
                Xiang["JinEFen"] for Xiang in self.LiuShuiLieBiao
                if Xiang["ShiJian"].startswith(ZuoRiWenBen) and Xiang["LeiXing"] == "XiaoFei"
            )
            JinRiChongZhiBiShu = sum(1 for Xiang in JinRiLiuShui if Xiang["LeiXing"] == "ChongZhi")
            JinRiXiaoFeiBiShu = sum(1 for Xiang in JinRiLiuShui if Xiang["LeiXing"] == "XiaoFei")
            QuShiLieBiao = []
            ZuiDaFen = 0
            for TianShu in range(6, -1, -1):
                RiQi = JinTian - timedelta(days=TianShu)
                RiQiWenBen = RiQi.strftime("%Y-%m-%d")
                DangRi = [Xiang for Xiang in self.LiuShuiLieBiao if Xiang["ShiJian"].startswith(RiQiWenBen)]
                XiaoFeiFen = sum(Xiang["JinEFen"] for Xiang in DangRi if Xiang["LeiXing"] == "XiaoFei")
                ZuiDaFen = max(ZuiDaFen, XiaoFeiFen)
                QuShiLieBiao.append({
                    "RiQi": RiQiWenBen,
                    "BiaoQian": RiQi.strftime("%m-%d"),
                    "XiaoFeiFen": XiaoFeiFen,
                    "XiaoFei": JinEWen(XiaoFeiFen),
                    "BiShu": sum(1 for Xiang in DangRi if Xiang["LeiXing"] == "XiaoFei"),
                })
            FenLeiJiHe: dict[str, int] = {}
            QiTianQian = (JinTian - timedelta(days=6)).strftime("%Y-%m-%d")
            for Xiang in self.LiuShuiLieBiao:
                if Xiang["LeiXing"] != "XiaoFei":
                    continue
                if not (QiTianQian <= Xiang["ShiJian"][:10] <= JinTianWenBen):
                    continue
                FenLei = Xiang.get("FenLei", "其他")
                FenLeiJiHe[FenLei] = FenLeiJiHe.get(FenLei, 0) + Xiang["JinEFen"]
            FenLeiLieBiao = [
                {"FenLei": FenLei, "JinEFen": Fen, "JinE": JinEWen(Fen)}
                for FenLei, Fen in sorted(FenLeiJiHe.items(), key=lambda Xiang: Xiang[1], reverse=True)
            ]
            GuaShiTiXing = []
            for Ka in self.XiaoYuanKaLieBiao:
                if Ka["ZhuangTai"] == KaGuaShi:
                    YongHu = self.ZhaoYongHu(Ka["YongHuBianHao"])
                    GuaShiTiXing.append({
                        "KaHao": Ka["KaHao"],
                        "YongHuBianHao": Ka["YongHuBianHao"],
                        "XingMing": YongHu["XingMing"] if YongHu else "未知",
                        "ZhangHao": YongHu["ZhangHao"] if YongHu else "",
                        "YuE": JinEWen(Ka["YuEFen"]),
                    })
            ZuiJinLiuShui = [self.GongKaiLiuShui(Xiang) for Xiang in
                             sorted(self.LiuShuiLieBiao, key=lambda X: (X["ShiJian"], X["LiuShuiHao"]), reverse=True)[:7]]
            ZengZhang = None
            if ZuoRiXiaoFeiFen > 0:
                ZengZhang = round((JinRiXiaoFeiFen - ZuoRiXiaoFeiFen) / ZuoRiXiaoFeiFen * 100, 1)
            return {
                "XueXiaoMing": "星云校园卡运营中心",
                "JinRi": JinTianWenBen,
                "YongHuZongShu": len(self.YongHuLieBiao),
                "XueShengZongShu": sum(1 for YongHu in self.YongHuLieBiao if YongHu["JueSe"] == JueSeKaYongHu),
                "XiaoYuanKaZongShu": len(self.XiaoYuanKaLieBiao),
                "ZhengChangKaShu": sum(1 for Ka in self.XiaoYuanKaLieBiao if Ka["ZhuangTai"] == KaZhengChang),
                "GuaShiKaShu": sum(1 for Ka in self.XiaoYuanKaLieBiao if Ka["ZhuangTai"] == KaGuaShi),
                "KaNeiZiJinFen": sum(Ka["YuEFen"] for Ka in self.XiaoYuanKaLieBiao),
                "KaNeiZiJin": JinEWen(sum(Ka["YuEFen"] for Ka in self.XiaoYuanKaLieBiao)),
                "JinRiXiaoFeiFen": JinRiXiaoFeiFen,
                "JinRiXiaoFei": JinEWen(JinRiXiaoFeiFen),
                "JinRiBiShu": len(JinRiLiuShui),
                "JinRiChongZhiBiShu": JinRiChongZhiBiShu,
                "JinRiXiaoFeiBiShu": JinRiXiaoFeiBiShu,
                "JinRiZengZhang": ZengZhang,
                "QuShiLieBiao": QuShiLieBiao,
                "ZuiDaQuShiFen": max(ZuiDaFen, 1),
                "FenLeiLieBiao": FenLeiLieBiao,
                "ZuiJinLiuShui": ZuiJinLiuShui,
                "GuaShiTiXing": GuaShiTiXing,
            }


# ------------------------- HTTP 服务 -------------------------
HuiHuaBiao: dict[str, int] = {}
HuiHuaSuo = threading.Lock()
ShuJuKuShiLi: ShuJuKu | None = None
JingMoZhuangTai = False


class QingQiuChuLiQi(BaseHTTPRequestHandler):
    server_version = "XingYunCampusCard/1.0"

    def log_message(self, GeShi, *CanShu):
        if not JingMoZhuangTai:
            sys.stdout.write("[%s] %s %s\n" % (time.strftime("%H:%M:%S"), self.address_string(), GeShi % CanShu))
            sys.stdout.flush()

    # ---------- 响应与鉴权 ----------
    def FaSong(self, ZhuangTai: int, ShuJu=None, TouBu=None, NeiRongLeiXing="application/json; charset=utf-8") -> None:
        if isinstance(ShuJu, (dict, list)) or ShuJu is None:
            TiBu = b"" if ShuJu is None else json.dumps(ShuJu, ensure_ascii=False).encode("utf-8")
        elif isinstance(ShuJu, str):
            TiBu = ShuJu.encode("utf-8")
        else:
            TiBu = ShuJu
        self.send_response(ZhuangTai)
        self.send_header("Content-Type", NeiRongLeiXing)
        self.send_header("Content-Length", str(len(TiBu)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if TouBu:
            for Ming, Zhi in TouBu:
                self.send_header(Ming, Zhi)
        self.end_headers()
        if TiBu:
            self.wfile.write(TiBu)

    def FaSongJieGuo(self, ShuJu=None, XiaoXi="操作成功", ZhuangTai=200, TouBu=None) -> None:
        self.FaSong(ZhuangTai, {"ChengGong": ZhuangTai < 400, "XiaoXi": XiaoXi, "ShuJu": ShuJu}, TouBu)

    def DuQingQiuShuJu(self) -> dict:
        ChangDu = int(self.headers.get("Content-Length") or 0)
        if ChangDu > 200000:
            raise YeWuCuoWu("请求内容过长。")
        YuanShi = self.rfile.read(ChangDu) if ChangDu else b"{}"
        try:
            ShuJu = json.loads(YuanShi.decode("utf-8"))
        except Exception:
            raise YeWuCuoWu("请求内容不是合法的 JSON。")
        if not isinstance(ShuJu, dict):
            raise YeWuCuoWu("请求内容格式不正确。")
        return ShuJu

    def QuHuiHuaBianHao(self) -> int | None:
        YuanShi = self.headers.get("Cookie", "")
        if not YuanShi:
            return None
        cookie = SimpleCookie()
        try:
            cookie.load(YuanShi)
        except Exception:
            return None
        if DengLuPiaoJuMing not in cookie:
            return None
        PiaoJu = cookie[DengLuPiaoJuMing].value
        with HuiHuaSuo:
            return HuiHuaBiao.get(PiaoJu)

    def YaoQiuDengLu(self) -> dict:
        YongHuBianHao = self.QuHuiHuaBianHao()
        if YongHuBianHao is None:
            raise WeiDengLu("请先登录后再操作。")
        YongHu = ShuJuKuShiLi.ZhaoYongHu(YongHuBianHao)
        if YongHu is None:
            raise WeiDengLu("当前账号已不存在，请重新登录。")
        return YongHu

    def YaoQiuJueSe(self, *YunXuJueSe: int) -> dict:
        YongHu = self.YaoQiuDengLu()
        if YongHu["JueSe"] not in YunXuJueSe:
            raise QuanXianCuoWu("当前角色没有执行该操作的权限。")
        return YongHu

    # ---------- GET ----------
    def do_GET(self):
        try:
            LuJing = urlparse(self.path).path
            if LuJing.startswith("/api/"):
                self.ChuLiApiGet(LuJing)
                return
            self.FaSongJingTai(LuJing)
        except WeiDengLu as CuoWu:
            self.FaSongJieGuo(None, str(CuoWu), 401)
        except QuanXianCuoWu as CuoWu:
            self.FaSongJieGuo(None, str(CuoWu), 403)
        except YeWuCuoWu as CuoWu:
            self.FaSongJieGuo(None, str(CuoWu), 400)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as CuoWu:
            self.FaSongJieGuo(None, f"服务器内部错误：{CuoWu}", 500)

    def ChuLiApiGet(self, LuJing: str) -> None:
        if LuJing == "/api/JianKang":
            self.FaSongJieGuo({"ZhuangTai": "ZhengChang", "ShiJian": datetime.now().strftime("%Y-%m-%d %H:%M:%S")},
                              "服务正常")
            return
        if LuJing == "/api/DangQian":
            YongHu = self.YaoQiuDengLu()
            self.FaSongJieGuo(ShuJuKuShiLi.GongKaiYongHu(YongHu))
            return
        if LuJing == "/api/ZongLan":
            self.YaoQiuJueSe(JueSeGuanLiYuan, JueSeYeWuYuan)
            self.FaSongJieGuo(ShuJuKuShiLi.ZongLan())
            return
        if LuJing == "/api/YongHuLieBiao":
            self.YaoQiuJueSe(JueSeGuanLiYuan, JueSeYeWuYuan)
            self.FaSongJieGuo({"YongHuLieBiao": ShuJuKuShiLi.YongHuQuanBu()})
            return
        if LuJing == "/api/LiuShui":
            YongHu = self.YaoQiuDengLu()
            if YongHu["JueSe"] == JueSeKaYongHu:
                LiuShui = ShuJuKuShiLi.LiuShuiQuanBu(YongHuBianHao=YongHu["BianHao"])
            else:
                LiuShui = ShuJuKuShiLi.LiuShuiQuanBu()
            self.FaSongJieGuo({"LiuShuiLieBiao": LiuShui})
            return
        raise YeWuCuoWu("接口不存在。")

    def FaSongJingTai(self, LuJing: str) -> None:
        if LuJing == "/":
            LuJing = "/index.html"
        MuBiao = (WangYeMuLu / LuJing.lstrip("/")).resolve()
        WangYeGen = WangYeMuLu.resolve()
        if not str(MuBiao).startswith(str(WangYeGen) + os.sep) and MuBiao != WangYeGen:
            self.FaSongJieGuo(None, "路径不合法。", 403)
            return
        if not MuBiao.is_file():
            self.FaSong(404, "<h1>404 · 页面不存在</h1>", None, "text/html; charset=utf-8")
            return
        LeiXing, _ = mimetypes.guess_type(str(MuBiao))
        if MuBiao.suffix.lower() in (".html", ".htm"):
            LeiXing = "text/html; charset=utf-8"
        elif MuBiao.suffix.lower() == ".js":
            LeiXing = "application/javascript; charset=utf-8"
        elif MuBiao.suffix.lower() == ".css":
            LeiXing = "text/css; charset=utf-8"
        self.FaSong(200, MuBiao.read_bytes(), None, LeiXing or "application/octet-stream")

    # ---------- POST ----------
    def do_POST(self):
        try:
            LuJing = urlparse(self.path).path
            ShuJu = self.DuQingQiuShuJu()
            self.ChuLiApiPost(LuJing, ShuJu)
        except WeiDengLu as CuoWu:
            self.FaSongJieGuo(None, str(CuoWu), 401)
        except QuanXianCuoWu as CuoWu:
            self.FaSongJieGuo(None, str(CuoWu), 403)
        except YeWuCuoWu as CuoWu:
            self.FaSongJieGuo(None, str(CuoWu), 400)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as CuoWu:
            self.FaSongJieGuo(None, f"服务器内部错误：{CuoWu}", 500)

    def ChuLiApiPost(self, LuJing: str, ShuJu: dict) -> None:
        if LuJing == "/api/DengLu":
            YongHu = ShuJuKuShiLi.DengLu(ShuJu.get("ZhangHao", ""), ShuJu.get("MiMa", ""))
            PiaoJu = secrets.token_urlsafe(24)
            with HuiHuaSuo:
                HuiHuaBiao[PiaoJu] = YongHu["BianHao"]
            TouBu = [("Set-Cookie", f"{DengLuPiaoJuMing}={PiaoJu}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800")]
            self.FaSongJieGuo(YongHu, "登录成功", 200, TouBu)
            return
        if LuJing == "/api/DengChu":
            YuanShi = self.headers.get("Cookie", "")
            cookie = SimpleCookie()
            try:
                cookie.load(YuanShi)
                PiaoJu = cookie[DengLuPiaoJuMing].value if DengLuPiaoJuMing in cookie else ""
            except Exception:
                PiaoJu = ""
            if PiaoJu:
                with HuiHuaSuo:
                    HuiHuaBiao.pop(PiaoJu, None)
            self.FaSongJieGuo(None, "已退出登录", 200,
                             [("Set-Cookie", f"{DengLuPiaoJuMing}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0")])
            return
        if LuJing == "/api/ZhuCe":
            QueRenMiMa = str(ShuJu.get("QueRenMiMa") or ShuJu.get("MiMa", ""))
            if str(ShuJu.get("MiMa", "")) != QueRenMiMa:
                raise YeWuCuoWu("两次输入的密码不一致。")
            YongHu = ShuJuKuShiLi.ZhuCe(ShuJu.get("ZhangHao", ""), ShuJu.get("MiMa", ""), ShuJu.get("XingMing", ""))
            self.FaSongJieGuo(YongHu, "注册成功，请登录。")
            return
        if LuJing == "/api/ChongZhi":
            YongHu = self.YaoQiuJueSe(JueSeKaYongHu)
            JieGuo = ShuJuKuShiLi.ChongZhi(YongHu["BianHao"], ShuJu.get("JinE"), ShuJu.get("FangShi", "微信支付"))
            self.FaSongJieGuo(JieGuo, "充值成功")
            return
        if LuJing == "/api/XiaoFei":
            YongHu = self.YaoQiuJueSe(JueSeKaYongHu)
            JieGuo = ShuJuKuShiLi.XiaoFei(YongHu["BianHao"], ShuJu.get("JinE"),
                                          ShuJu.get("ShangHu", "校园消费"), ShuJu.get("FenLei", "其他"))
            self.FaSongJieGuo(JieGuo, "支付成功")
            return
        if LuJing == "/api/ShangHuShouKuan":
            self.YaoQiuJueSe(JueSeGuanLiYuan, JueSeYeWuYuan)
            JieGuo = ShuJuKuShiLi.ShangHuShouKuan(ShuJu.get("KaHao", ""), ShuJu.get("JinE"),
                                                  ShuJu.get("ShangHu", "校园商户"), ShuJu.get("FenLei", "其他"))
            self.FaSongJieGuo(JieGuo, "收款成功")
            return
        if LuJing in ("/api/GuaShi", "/api/JieGua"):
            YongHu = self.YaoQiuDengLu()
            if YongHu["JueSe"] == JueSeKaYongHu:
                Ka = ShuJuKuShiLi.ZhaoKaYongHu(YongHu["BianHao"])
                if Ka is None:
                    raise YeWuCuoWu("该账号尚未开卡。")
                KaHao = Ka["KaHao"]
            else:
                KaHao = str(ShuJu.get("KaHao", "")).strip()
                if not KaHao:
                    raise YeWuCuoWu("请提供校园卡号。")
            if LuJing == "/api/GuaShi":
                ShuJuKuShiLi.GuaShi(KaHao)
                self.FaSongJieGuo(ShuJuKuShiLi.GongKaiYongHu(YongHu), "挂失成功")
            else:
                ShuJuKuShiLi.JieGua(KaHao)
                self.FaSongJieGuo(ShuJuKuShiLi.GongKaiYongHu(YongHu), "解挂成功")
            return
        if LuJing == "/api/KaiKa":
            self.YaoQiuJueSe(JueSeGuanLiYuan, JueSeYeWuYuan)
            try:
                YongHuBianHao = int(ShuJu.get("YongHuBianHao"))
            except (TypeError, ValueError):
                raise YeWuCuoWu("用户编号不正确。")
            JieGuo = ShuJuKuShiLi.KaiKa(YongHuBianHao)
            self.FaSongJieGuo(JieGuo, "开卡成功")
            return
        if LuJing == "/api/ChuangJianYongHu":
            self.YaoQiuJueSe(JueSeGuanLiYuan)
            JieGuo = ShuJuKuShiLi.ChuangJianYongHu(ShuJu.get("ZhangHao", ""), ShuJu.get("MiMa", ""),
                                                   ShuJu.get("XingMing", ""), ShuJu.get("JueSe", JueSeKaYongHu))
            self.FaSongJieGuo(JieGuo, "用户创建成功")
            return
        if LuJing == "/api/ShanChuYongHu":
            CaoZuoYuan = self.YaoQiuJueSe(JueSeGuanLiYuan)
            try:
                BianHao = int(ShuJu.get("BianHao"))
            except (TypeError, ValueError):
                raise YeWuCuoWu("用户编号不正确。")
            ShuJuKuShiLi.ShanChuYongHu(BianHao)
            if BianHao == CaoZuoYuan["BianHao"]:
                with HuiHuaSuo:
                    for PiaoJu, DangQianBianHao in list(HuiHuaBiao.items()):
                        if DangQianBianHao == BianHao:
                            HuiHuaBiao.pop(PiaoJu, None)
            self.FaSongJieGuo(None, "删除成功")
            return
        if LuJing == "/api/XiuGaiMiMa":
            YongHu = self.YaoQiuDengLu()
            ShuJuKuShiLi.XiuGaiMiMa(YongHu["BianHao"], ShuJu.get("JiuMiMa", ""), ShuJu.get("XinMiMa", ""))
            self.FaSongJieGuo(None, "密码修改成功")
            return
        raise YeWuCuoWu("接口不存在。")


def QiDongFuWu(DiZhi: str, Duankou: int, ShuJuMuLu: Path, DaKaiLiuLanQi: bool, JingMo: bool) -> None:
    global ShuJuKuShiLi, JingMoZhuangTai
    JingMoZhuangTai = JingMo
    ShuJuKuShiLi = ShuJuKu(ShuJuMuLu)
    HTTP = ThreadingHTTPServer((DiZhi, Duankou), QingQiuChuLiQi)
    HTTP.daemon_threads = True
    WangZhi = f"http://{DiZhi}:{Duankou}"
    print("═" * 62)
    print("  星云校园卡 · 校园卡管理系统 Web 可视化版")
    print("═" * 62)
    print(f"  访问地址：{WangZhi}")
    print(f"  数据文件：{ShuJuKuShiLi.ShuJuWenJian}")
    print(f"  流水文件：{ShuJuKuShiLi.LiuShuiWenJian}")
    print("  演示账号：admin / 123456（管理员）")
    print("            yewu01 / 123456（业务员）")
    print("            20260101 / 123456（学生 林小满）")
    print("  按 Ctrl+C 停止服务。")
    print("═" * 62)
    if DaKaiLiuLanQi:
        threading.Timer(0.7, lambda: webbrowser.open(WangZhi)).start()
    try:
        HTTP.serve_forever()
    except KeyboardInterrupt:
        print("\n正在停止服务……")
    finally:
        HTTP.server_close()


def ZhuChengXu() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
    JieXiQi = argparse.ArgumentParser(description="星云校园卡 Web 可视化演示版")
    JieXiQi.add_argument("--Dizhi", default="127.0.0.1", help="监听地址，默认 127.0.0.1")
    JieXiQi.add_argument("--Duankou", type=int, default=8765, help="监听端口，默认 8765")
    JieXiQi.add_argument("--ShuJuMuLu", default=None, help="数据文件目录，默认与 FuWuQi.py 同目录")
    JieXiQi.add_argument("--DaKai", action="store_true", help="启动后自动打开浏览器")
    JieXiQi.add_argument("--JingMo", action="store_true", help="不输出请求日志")
    JieXiQi.add_argument("--ChongZhiShuJu", action="store_true", help="删除已有数据并重建演示数据后启动")
    CanShu = JieXiQi.parse_args()
    ShuJuMuLu = Path(CanShu.ShuJuMuLu) if CanShu.ShuJuMuLu else GenMuLu
    if CanShu.ChongZhiShuJu:
        for WenJianMing in ("data.dat", "liushui.json"):
            WenJian = ShuJuMuLu / WenJianMing
            if WenJian.exists():
                WenJian.unlink()
    try:
        QiDongFuWu(CanShu.Dizhi, CanShu.Duankou, ShuJuMuLu, CanShu.DaKai, CanShu.JingMo)
    except OSError as CuoWu:
        print(f"启动失败：{CuoWu}")
        print("请检查端口是否被占用，或使用 --Duankou 指定其他端口。")
        sys.exit(1)
    except RuntimeError as CuoWu:
        print(f"数据文件无法载入：{CuoWu}")
        sys.exit(1)


if __name__ == "__main__":
    ZhuChengXu()
