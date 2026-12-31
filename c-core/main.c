/*
 * 简易校园卡管理系统
 * 使用 <stdio.h> 和 <string.h>，数据保存在 data.dat 中。
 *
 * 编译（MinGW GCC 16.2.0，Windows 命令提示符）：
 * gcc -std=c11 -Wall -Wextra -Werror -O2 -finput-charset=UTF-8 ^
 *     -fexec-charset=UTF-8 main.c -o campus_card.exe
 */

#include <stdio.h>
#include <string.h>

#define ZuiDaYongHuShu 100
#define ZuiDaXiaoYuanKaShu 100
#define ZiFuChuanChangDu 32
#define KaHaoChangDu 12
#define ZuiDaYuE 10000.00       /* 余额上限：10000.00 元 */
#define ZuiDaYuEFen 1000000L /* 以 0.01 元为单位，用于精确计算 */
#define ShuJuKuBiaoShi "CARDDB2"

#define JueSeGuanLiYuan 1
#define JueSeYeWuYuan 2
#define JueSeKaYongHu 3

#define KaZhengChang 1
#define KaGuaShi 2

#define ShuJuWenJian "data.dat"

typedef struct {
    int BianHao;
    char ZhangHao[ZiFuChuanChangDu];
    char MiMa[ZiFuChuanChangDu];
    char XingMing[ZiFuChuanChangDu];
    int JueSe;
} YongHu;

typedef struct {
    char KaHao[KaHaoChangDu];
    int YongHuBianHao;
    double YuE;
    int ZhuangTai;
} XiaoYuanKa;

typedef struct {
    char MoShu[8];
    int YongHuShuLiang;
    int XiaoYuanKaShuLiang;
} WenJianTou;

YongHu YongHuShuZu[ZuiDaYongHuShu];
XiaoYuanKa XiaoYuanKaShuZu[ZuiDaXiaoYuanKaShu];
int YongHuShuLiang = 0;
int XiaoYuanKaShuLiang = 0;

/* 保存失败时，用备份恢复内存数据 */
YongHu YongHuBeiFen[ZuiDaYongHuShu];
XiaoYuanKa XiaoYuanKaBeiFen[ZuiDaXiaoYuanKaShu];
int YongHuShuLiangBeiFen = 0;
int XiaoYuanKaShuLiangBeiFen = 0;

int DangQianYongHuBianHao = 0;
int ShuRuYiGuanBi = 0;

/* -------------------- 基础字符串与输入 -------------------- */

/* 安全复制字符串：最多复制 size-1 个字符，并补上结束符 */
void FuZhiZiFuChuan(char *MuBiao, const char *YuanWenBen, int RongLiang)
{
    strncpy(MuBiao, YuanWenBen, (size_t)RongLiang);
    MuBiao[RongLiang - 1] = '\0';
}

int ShiKongBaiFu(char ZiFu)
{
    return ZiFu == ' ' || ZiFu == '\t' || ZiFu == '\r' || ZiFu == '\n';
}

void ChuQuShouWeiKongBai(char *ZiFuChuan)
{
    int QiShi = 0;
    int JieShu;
    int SuoYinYi = 0;

    while (ZiFuChuan[QiShi] != '\0' && ShiKongBaiFu(ZiFuChuan[QiShi])) {
        QiShi++;
    }
    JieShu = (int)strlen(ZiFuChuan);
    while (JieShu > QiShi && ShiKongBaiFu(ZiFuChuan[JieShu - 1])) {
        JieShu--;
    }
    while (QiShi < JieShu) {
        ZiFuChuan[SuoYinYi] = ZiFuChuan[QiShi];
        SuoYinYi++;
        QiShi++;
    }
    ZiFuChuan[SuoYinYi] = '\0';
}

int JieXiZhengShu(const char *ZiFuChuan, int *ShuZhi)
{
    long LeiJiaShu = 0;
    int SuoYinYi = 0;

    if (ZiFuChuan[0] == '\0') {
        return 0;
    }
    while (ZiFuChuan[SuoYinYi] >= '0' && ZiFuChuan[SuoYinYi] <= '9') {
        LeiJiaShu = LeiJiaShu * 10 + (ZiFuChuan[SuoYinYi] - '0');
        if (LeiJiaShu > 1000000000L) {
            return 0;
        }
        SuoYinYi++;
    }
    if (ZiFuChuan[SuoYinYi] != '\0') {
        return 0;
    }
    *ShuZhi = (int)LeiJiaShu;
    return 1;
}

/* 把金额字符串转换为以 0.01 元为单位的整数，最多两位小数 */
int JieXiJinE(const char *ZiFuChuan, long *FenShu)
{
    long ZhengShuBuFen = 0;
    int XiaoShuBuFen = 0;
    int XiaoShuWeiShu = 0;
    int SuoYinYi = 0;

    while (ZiFuChuan[SuoYinYi] >= '0' && ZiFuChuan[SuoYinYi] <= '9') {
        ZhengShuBuFen = ZhengShuBuFen * 10 + (ZiFuChuan[SuoYinYi] - '0');
        if (ZhengShuBuFen > 1000000L) {
            return 0;
        }
        SuoYinYi++;
    }
    if (SuoYinYi == 0) {
        return 0;
    }
    if (ZiFuChuan[SuoYinYi] == '.') {
        SuoYinYi++;
        while (ZiFuChuan[SuoYinYi] >= '0' && ZiFuChuan[SuoYinYi] <= '9') {
            if (XiaoShuWeiShu == 2) {
                return 0;
            }
            XiaoShuBuFen = XiaoShuBuFen * 10 + (ZiFuChuan[SuoYinYi] - '0');
            XiaoShuWeiShu++;
            SuoYinYi++;
        }
        if (XiaoShuWeiShu == 0) {
            return 0;
        }
    }
    if (ZiFuChuan[SuoYinYi] != '\0') {
        return 0;
    }
    if (XiaoShuWeiShu == 1) {
        XiaoShuBuFen = XiaoShuBuFen * 10;
    }
    *FenShu = ZhengShuBuFen * 100 + XiaoShuBuFen;
    return 1;
}

/* 成功返回 1，输入结束返回 0 */
int DuQuYiHang(char *HuanChongQu, int RongLiang)
{
    int WenBenChangDu;

    if (fgets(HuanChongQu, RongLiang, stdin) == NULL) {
        ShuRuYiGuanBi = 1;
        return 0;
    }
    WenBenChangDu = (int)strlen(HuanChongQu);
    if (WenBenChangDu > 0 && HuanChongQu[WenBenChangDu - 1] == '\n') {
        HuanChongQu[WenBenChangDu - 1] = '\0';
    } else {
        int DuRuZiFu;
        while ((DuRuZiFu = getchar()) != '\n' && DuRuZiFu != EOF) {
        }
        if (DuRuZiFu == EOF) {
            ShuRuYiGuanBi = 1;
        }
    }
    WenBenChangDu = (int)strlen(HuanChongQu);
    if (WenBenChangDu > 0 && HuanChongQu[WenBenChangDu - 1] == '\r') {
        HuanChongQu[WenBenChangDu - 1] = '\0';
    }
    return 1;
}

int TiShiBingDuQuWenBen(const char *TiShiWenBen, char *HuanChongQu, int RongLiang)
{
    printf("%s", TiShiWenBen);
    fflush(stdout);
    if (!DuQuYiHang(HuanChongQu, RongLiang)) {
        printf("\n");
        return 0;
    }
    return 1;
}

/* 读取 min~max 的整数，输入结束时返回 -1 */
int DuQuZhengShu(const char *TiShiWenBen, int ZuiXiao, int ZuiDa)
{
    char YiHang[100];
    int ShuZhi;

    while (!ShuRuYiGuanBi) {
        if (!TiShiBingDuQuWenBen(TiShiWenBen, YiHang, (int)sizeof(YiHang))) {
            return -1;
        }
        ChuQuShouWeiKongBai(YiHang);
        if (JieXiZhengShu(YiHang, &ShuZhi) && ShuZhi >= ZuiXiao && ShuZhi <= ZuiDa) {
            return ShuZhi;
        }
        printf("输入无效，请输入 %d 到 %d 之间的整数。\n", ZuiXiao, ZuiDa);
    }
    return -1;
}

/* 读取金额（元），allowZero 为 1 时允许 0.00 元 */
int DuQuJinE(const char *TiShiWenBen, int YunXuLing, double *ShuZhi)
{
    char YiHang[100];
    long FenShu;

    while (!ShuRuYiGuanBi) {
        if (!TiShiBingDuQuWenBen(TiShiWenBen, YiHang, (int)sizeof(YiHang))) {
            return 0;
        }
        ChuQuShouWeiKongBai(YiHang);
        if (JieXiJinE(YiHang, &FenShu)) {
            int HeFa = 0;

            if (YunXuLing) {
                if (FenShu >= 0) {
                    HeFa = 1;
                }
            } else {
                if (FenShu > 0) {
                    HeFa = 1;
                }
            }
            if (HeFa && FenShu <= ZuiDaYuEFen) {
                *ShuZhi = (double)FenShu / 100.0;
                return 1;
            }
        }
        if (YunXuLing) {
            printf("金额输入无效，请输入 0.00 到 10000.00 元，最多两位小数。\n");
        } else {
            printf("金额输入无效，请输入 0.01 到 10000.00 元，最多两位小数。\n");
        }
    }
    return 0;
}

int WuKongBaiHeFa(const char *ZiFuChuan, int ZuiDaChangDu)
{
    int WenBenChangDu = (int)strlen(ZiFuChuan);

    if (WenBenChangDu < 1 || WenBenChangDu > ZuiDaChangDu) {
        return 0;
    }
    return strpbrk(ZiFuChuan, " \t\r\n") == NULL;
}

/* -------------------- 数据查找 -------------------- */

int ChaZhaoYongHuZhangHao(const char *ZhangHao)
{
    int SuoYinYi;
    for (SuoYinYi = 0; SuoYinYi < YongHuShuLiang; SuoYinYi++) {
        if (strcmp(YongHuShuZu[SuoYinYi].ZhangHao, ZhangHao) == 0) {
            return SuoYinYi;
        }
    }
    return -1;
}

int ChaZhaoYongHuBianHao(int BianHao)
{
    int SuoYinYi;
    for (SuoYinYi = 0; SuoYinYi < YongHuShuLiang; SuoYinYi++) {
        if (YongHuShuZu[SuoYinYi].BianHao == BianHao) {
            return SuoYinYi;
        }
    }
    return -1;
}

int ChaZhaoKaHao(const char *KaHao)
{
    int SuoYinYi;
    for (SuoYinYi = 0; SuoYinYi < XiaoYuanKaShuLiang; SuoYinYi++) {
        if (strcmp(XiaoYuanKaShuZu[SuoYinYi].KaHao, KaHao) == 0) {
            return SuoYinYi;
        }
    }
    return -1;
}

int ChaZhaoYongHuKa(int YongHuBianHao)
{
    int SuoYinYi;
    for (SuoYinYi = 0; SuoYinYi < XiaoYuanKaShuLiang; SuoYinYi++) {
        if (XiaoYuanKaShuZu[SuoYinYi].YongHuBianHao == YongHuBianHao) {
            return SuoYinYi;
        }
    }
    return -1;
}

int XiaYiYongHuBianHao(void)
{
    int SuoYinYi;
    int ZuiDaBianHao = 0;
    for (SuoYinYi = 0; SuoYinYi < YongHuShuLiang; SuoYinYi++) {
        if (YongHuShuZu[SuoYinYi].BianHao > ZuiDaBianHao) {
            ZuiDaBianHao = YongHuShuZu[SuoYinYi].BianHao;
        }
    }
    return ZuiDaBianHao + 1;
}

int ShengChengKaHao(char *KaHao)
{
    int LeiJiaShu;
    char LinShiKaHao[KaHaoChangDu];

    for (LeiJiaShu = 1; LeiJiaShu < 10000; LeiJiaShu++) {
        sprintf(LinShiKaHao, "C%04d", LeiJiaShu);
        if (ChaZhaoKaHao(LinShiKaHao) < 0) {
            FuZhiZiFuChuan(KaHao, LinShiKaHao, KaHaoChangDu);
            return 1;
        }
    }
    return 0;
}

const char *JueSeMingCheng(int JueSe)
{
    if (JueSe == JueSeGuanLiYuan) {
        return "管理员";
    }
    if (JueSe == JueSeYeWuYuan) {
        return "业务员";
    }
    if (JueSe == JueSeKaYongHu) {
        return "卡用户";
    }
    return "未知";
}

const char *ZhuangTaiMingCheng(int ZhuangTai)
{
    if (ZhuangTai == KaZhengChang) {
        return "正常";
    }
    if (ZhuangTai == KaGuaShi) {
        return "挂失";
    }
    return "未知";
}

void DaYinJinE(double QianE)
{
    printf("%.2f 元", QianE);
}

long JinEZhuanFen(double QianE)
{
    return (long)(QianE * 100.0 + 0.5);
}

int WenBenYouJieShu(const char *ZiFuChuan, int RongLiang)
{
    return memchr(ZiFuChuan, '\0', (size_t)RongLiang) != NULL;
}

int WenJianTouHeFa(WenJianTou WenJianTouBu)
{
    if (WenJianTouBu.MoShu[7] != '\0') return 0;
    if (strcmp(WenJianTouBu.MoShu, ShuJuKuBiaoShi) != 0) return 0;
    if (WenJianTouBu.YongHuShuLiang < 1 || WenJianTouBu.YongHuShuLiang > ZuiDaYongHuShu) return 0;
    if (WenJianTouBu.XiaoYuanKaShuLiang < 0 || WenJianTouBu.XiaoYuanKaShuLiang > ZuiDaXiaoYuanKaShu) return 0;
    return 1;
}

int YongHuHeFa(int SuoYin)
{
    if (YongHuShuZu[SuoYin].BianHao <= 0) return 0;
    if (!WenBenYouJieShu(YongHuShuZu[SuoYin].ZhangHao, ZiFuChuanChangDu)) return 0;
    if (!WenBenYouJieShu(YongHuShuZu[SuoYin].MiMa, ZiFuChuanChangDu)) return 0;
    if (!WenBenYouJieShu(YongHuShuZu[SuoYin].XingMing, ZiFuChuanChangDu)) return 0;
    if (YongHuShuZu[SuoYin].ZhangHao[0] == '\0') return 0;
    if (YongHuShuZu[SuoYin].MiMa[0] == '\0') return 0;
    if (YongHuShuZu[SuoYin].XingMing[0] == '\0') return 0;
    if (YongHuShuZu[SuoYin].JueSe != JueSeGuanLiYuan &&
        YongHuShuZu[SuoYin].JueSe != JueSeYeWuYuan &&
        YongHuShuZu[SuoYin].JueSe != JueSeKaYongHu) return 0;
    return 1;
}

int XiaoYuanKaHeFa(int SuoYin)
{
    int ChiKaRenSuoYin = ChaZhaoYongHuBianHao(XiaoYuanKaShuZu[SuoYin].YongHuBianHao);

    if (!WenBenYouJieShu(XiaoYuanKaShuZu[SuoYin].KaHao, KaHaoChangDu)) return 0;
    if (XiaoYuanKaShuZu[SuoYin].KaHao[0] == '\0') return 0;
    if (ChiKaRenSuoYin < 0) return 0;
    if (YongHuShuZu[ChiKaRenSuoYin].JueSe != JueSeKaYongHu) return 0;
    if (!(XiaoYuanKaShuZu[SuoYin].YuE >= 0.0)) return 0;
    if (!(XiaoYuanKaShuZu[SuoYin].YuE <= ZuiDaYuE)) return 0;
    if (XiaoYuanKaShuZu[SuoYin].ZhuangTai != KaZhengChang &&
        XiaoYuanKaShuZu[SuoYin].ZhuangTai != KaGuaShi) return 0;
    return 1;
}

/* -------------------- 文件读写 -------------------- */

int BaoCunShuJu(void)
{
    WenJianTou WenJianTouBu;
    FILE *WenJianZhiZhen;
    int SuoYinYi;
    int ChengGong = 1;

    FuZhiZiFuChuan(WenJianTouBu.MoShu, ShuJuKuBiaoShi, 8);
    WenJianTouBu.YongHuShuLiang = YongHuShuLiang;
    WenJianTouBu.XiaoYuanKaShuLiang = XiaoYuanKaShuLiang;

    WenJianZhiZhen = fopen(ShuJuWenJian, "wb");
    if (WenJianZhiZhen == NULL) {
        printf("错误：无法打开 %s 进行保存。\n", ShuJuWenJian);
        return 0;
    }

    if (fwrite(&WenJianTouBu, sizeof(WenJianTouBu), 1, WenJianZhiZhen) != 1) {
        ChengGong = 0;
    }
    for (SuoYinYi = 0; ChengGong && SuoYinYi < YongHuShuLiang; SuoYinYi++) {
        if (fwrite(&YongHuShuZu[SuoYinYi], sizeof(YongHu), 1, WenJianZhiZhen) != 1) {
            ChengGong = 0;
        }
    }
    for (SuoYinYi = 0; ChengGong && SuoYinYi < XiaoYuanKaShuLiang; SuoYinYi++) {
        if (fwrite(&XiaoYuanKaShuZu[SuoYinYi], sizeof(XiaoYuanKa), 1, WenJianZhiZhen) != 1) {
            ChengGong = 0;
        }
    }
    if (fclose(WenJianZhiZhen) != 0) {
        ChengGong = 0;
    }
    if (!ChengGong) {
        printf("错误：写入 %s 失败，数据保存失败。\n", ShuJuWenJian);
        return 0;
    }
    return 1;
}

/* 读取成功返回 1，文件不存在返回 0，文件损坏返回 -1 */
int JiaZaiShuJu(void)
{
    WenJianTou WenJianTouBu;
    FILE *WenJianZhiZhen;
    int SuoYinYi;
    int SuoYinEr;

    WenJianZhiZhen = fopen(ShuJuWenJian, "rb");
    if (WenJianZhiZhen == NULL) {
        return 0;
    }

    if (fread(&WenJianTouBu, sizeof(WenJianTouBu), 1, WenJianZhiZhen) != 1) {
        fclose(WenJianZhiZhen);
        return -1;
    }
    if (!WenJianTouHeFa(WenJianTouBu)) {
        fclose(WenJianZhiZhen);
        return -1;
    }

    YongHuShuLiang = WenJianTouBu.YongHuShuLiang;
    XiaoYuanKaShuLiang = WenJianTouBu.XiaoYuanKaShuLiang;

    for (SuoYinYi = 0; SuoYinYi < YongHuShuLiang; SuoYinYi++) {
        if (fread(&YongHuShuZu[SuoYinYi], sizeof(YongHu), 1, WenJianZhiZhen) != 1) {
            fclose(WenJianZhiZhen);
            return -1;
        }
    }
    for (SuoYinYi = 0; SuoYinYi < XiaoYuanKaShuLiang; SuoYinYi++) {
        if (fread(&XiaoYuanKaShuZu[SuoYinYi], sizeof(XiaoYuanKa), 1, WenJianZhiZhen) != 1) {
            fclose(WenJianZhiZhen);
            return -1;
        }
    }
    if (fgetc(WenJianZhiZhen) != EOF || ferror(WenJianZhiZhen)) {
        fclose(WenJianZhiZhen);
        return -1;
    }
    fclose(WenJianZhiZhen);

    /* 简单检查读入的数据，防止损坏的数据进入系统 */
    for (SuoYinYi = 0; SuoYinYi < YongHuShuLiang; SuoYinYi++) {
        if (!YongHuHeFa(SuoYinYi)) {
            return -1;
        }
    }
    for (SuoYinYi = 0; SuoYinYi < XiaoYuanKaShuLiang; SuoYinYi++) {
        if (!XiaoYuanKaHeFa(SuoYinYi)) {
            return -1;
        }
    }
    /* 每次取两名不同的用户，比较编号和账号是否重复。 */
    for (SuoYinYi = 0; SuoYinYi < YongHuShuLiang; SuoYinYi++) {
        for (SuoYinEr = SuoYinYi + 1; SuoYinEr < YongHuShuLiang; SuoYinEr++) {
            if (YongHuShuZu[SuoYinYi].BianHao == YongHuShuZu[SuoYinEr].BianHao) {
                return -1;
            }
            if (strcmp(YongHuShuZu[SuoYinYi].ZhangHao, YongHuShuZu[SuoYinEr].ZhangHao) == 0) {
                return -1;
            }
        }
    }
    /* 卡号不能重复，同一用户也不能有两张卡。 */
    for (SuoYinYi = 0; SuoYinYi < XiaoYuanKaShuLiang; SuoYinYi++) {
        for (SuoYinEr = SuoYinYi + 1; SuoYinEr < XiaoYuanKaShuLiang; SuoYinEr++) {
            if (strcmp(XiaoYuanKaShuZu[SuoYinYi].KaHao, XiaoYuanKaShuZu[SuoYinEr].KaHao) == 0) {
                return -1;
            }
            if (XiaoYuanKaShuZu[SuoYinYi].YongHuBianHao == XiaoYuanKaShuZu[SuoYinEr].YongHuBianHao) {
                return -1;
            }
        }
    }
    /* 初始管理员的编号固定为 1，修改账号后仍按编号识别。 */
    SuoYinYi = ChaZhaoYongHuBianHao(1);
    if (SuoYinYi < 0 || YongHuShuZu[SuoYinYi].JueSe != JueSeGuanLiYuan) {
        return -1;
    }
    return 1;
}

void ChuShiHuaShuJu(void)
{
    YongHuShuLiang = 0;
    XiaoYuanKaShuLiang = 0;

    YongHuShuZu[0].BianHao = 1;
    FuZhiZiFuChuan(YongHuShuZu[0].ZhangHao, "admin", ZiFuChuanChangDu);
    FuZhiZiFuChuan(YongHuShuZu[0].MiMa, "123456", ZiFuChuanChangDu);
    FuZhiZiFuChuan(YongHuShuZu[0].XingMing, "系统管理员", ZiFuChuanChangDu);
    YongHuShuZu[0].JueSe = JueSeGuanLiYuan;
    YongHuShuLiang = 1;
}

void BeiFenShuJu(void)
{
    int SuoYinYi;
    for (SuoYinYi = 0; SuoYinYi < YongHuShuLiang; SuoYinYi++) {
        YongHuBeiFen[SuoYinYi] = YongHuShuZu[SuoYinYi];
    }
    for (SuoYinYi = 0; SuoYinYi < XiaoYuanKaShuLiang; SuoYinYi++) {
        XiaoYuanKaBeiFen[SuoYinYi] = XiaoYuanKaShuZu[SuoYinYi];
    }
    YongHuShuLiangBeiFen = YongHuShuLiang;
    XiaoYuanKaShuLiangBeiFen = XiaoYuanKaShuLiang;
}

void HuiFuShuJu(void)
{
    int SuoYinYi;
    for (SuoYinYi = 0; SuoYinYi < YongHuShuLiangBeiFen; SuoYinYi++) {
        YongHuShuZu[SuoYinYi] = YongHuBeiFen[SuoYinYi];
    }
    for (SuoYinYi = 0; SuoYinYi < XiaoYuanKaShuLiangBeiFen; SuoYinYi++) {
        XiaoYuanKaShuZu[SuoYinYi] = XiaoYuanKaBeiFen[SuoYinYi];
    }
    YongHuShuLiang = YongHuShuLiangBeiFen;
    XiaoYuanKaShuLiang = XiaoYuanKaShuLiangBeiFen;
}

/* 修改数据后调用：保存失败就恢复数据，并且不报告操作成功 */
int WanChengBianGeng(void)
{
    if (BaoCunShuJu()) {
        return 1;
    }
    HuiFuShuJu();
    printf("本次操作失败，数据已恢复。\n");
    return 0;
}

/* -------------------- 显示信息 -------------------- */

void XianShiYongHu(int SuoYin)
{
    int KaSuoYin = ChaZhaoYongHuKa(YongHuShuZu[SuoYin].BianHao);

    printf("用户编号：%d\n", YongHuShuZu[SuoYin].BianHao);
    printf("账号：%s\n", YongHuShuZu[SuoYin].ZhangHao);
    printf("密码：********\n");
    printf("姓名：%s\n", YongHuShuZu[SuoYin].XingMing);
    printf("角色：%s\n", JueSeMingCheng(YongHuShuZu[SuoYin].JueSe));
    if (KaSuoYin < 0) {
        printf("校园卡：未开卡\n");
    } else {
        printf("校园卡：%s，状态：%s，余额：",
               XiaoYuanKaShuZu[KaSuoYin].KaHao, ZhuangTaiMingCheng(XiaoYuanKaShuZu[KaSuoYin].ZhuangTai));
        DaYinJinE(XiaoYuanKaShuZu[KaSuoYin].YuE);
        printf("\n");
    }
}

void XianShiXiaoYuanKa(int SuoYin)
{
    int YongHuSuoYin = ChaZhaoYongHuBianHao(XiaoYuanKaShuZu[SuoYin].YongHuBianHao);

    printf("卡号：%s\n", XiaoYuanKaShuZu[SuoYin].KaHao);
    if (YongHuSuoYin >= 0) {
        printf("所属用户：%s（账号：%s）\n",
               YongHuShuZu[YongHuSuoYin].XingMing, YongHuShuZu[YongHuSuoYin].ZhangHao);
    }
    printf("余额：");
    DaYinJinE(XiaoYuanKaShuZu[SuoYin].YuE);
    printf("\n状态：%s\n", ZhuangTaiMingCheng(XiaoYuanKaShuZu[SuoYin].ZhuangTai));
}

/* -------------------- 修改密码 -------------------- */

void XiuGaiMiMa(void)
{
    char JiuMiMa[100];
    char XinMiMa[100];
    char QueRenMiMa[100];
    int SuoYin = ChaZhaoYongHuBianHao(DangQianYongHuBianHao);

    printf("\n--- 修改本人密码 ---\n");
    if (SuoYin < 0) {
        printf("当前用户不存在。\n");
        return;
    }
    if (!TiShiBingDuQuWenBen("原密码：", JiuMiMa, sizeof(JiuMiMa))) {
        return;
    }
    if (strcmp(JiuMiMa, YongHuShuZu[SuoYin].MiMa) != 0) {
        printf("原密码错误。\n");
        return;
    }
    if (!TiShiBingDuQuWenBen("新密码（1-20 位，不含空白）：", XinMiMa,
                    sizeof(XinMiMa))) {
        return;
    }
    if (!WuKongBaiHeFa(XinMiMa, 20)) {
        printf("新密码格式不正确。\n");
        return;
    }
    if (strcmp(XinMiMa, YongHuShuZu[SuoYin].MiMa) == 0) {
        printf("新密码不能与原密码相同。\n");
        return;
    }
    if (!TiShiBingDuQuWenBen("再次输入新密码：", QueRenMiMa,
                    sizeof(QueRenMiMa))) {
        return;
    }
    if (strcmp(XinMiMa, QueRenMiMa) != 0) {
        printf("两次输入的密码不一致。\n");
        return;
    }

    BeiFenShuJu();
    FuZhiZiFuChuan(YongHuShuZu[SuoYin].MiMa, XinMiMa, ZiFuChuanChangDu);
    if (WanChengBianGeng()) {
        printf("密码修改成功。\n");
    }
}

/* -------------------- 管理员功能 -------------------- */

void ChuangJianYongHu(void)
{
    char ZhangHao[100];
    char MiMa[100];
    char XingMing[100];
    int JueSe;
    int SuoYin;

    printf("\n--- 创建用户 ---\n");
    if (YongHuShuLiang >= ZuiDaYongHuShu) {
        printf("用户数量已达到上限 %d。\n", ZuiDaYongHuShu);
        return;
    }
    if (!TiShiBingDuQuWenBen("账号（1-20 位，不含空白）：", ZhangHao, sizeof(ZhangHao))) {
        return;
    }
    ChuQuShouWeiKongBai(ZhangHao);
    if (!WuKongBaiHeFa(ZhangHao, 20) || strcmp(ZhangHao, "0") == 0) {
        printf("账号格式不正确。\n");
        return;
    }
    if (ChaZhaoYongHuZhangHao(ZhangHao) >= 0) {
        printf("账号已存在。\n");
        return;
    }
    if (!TiShiBingDuQuWenBen("密码（1-20 位，不含空白）：", MiMa,
                    sizeof(MiMa))) {
        return;
    }
    if (!WuKongBaiHeFa(MiMa, 20)) {
        printf("密码格式不正确。\n");
        return;
    }
    if (!TiShiBingDuQuWenBen("姓名：", XingMing, sizeof(XingMing))) {
        return;
    }
    ChuQuShouWeiKongBai(XingMing);
    if ((int)strlen(XingMing) < 1 || (int)strlen(XingMing) >= ZiFuChuanChangDu) {
        printf("姓名格式不正确。\n");
        return;
    }
    JueSe = DuQuZhengShu("角色（1=管理员，2=业务员，3=卡用户）：", 1, 3);
    if (JueSe < 0) {
        return;
    }

    BeiFenShuJu();
    SuoYin = YongHuShuLiang;
    YongHuShuZu[SuoYin].BianHao = XiaYiYongHuBianHao();
    FuZhiZiFuChuan(YongHuShuZu[SuoYin].ZhangHao, ZhangHao, ZiFuChuanChangDu);
    FuZhiZiFuChuan(YongHuShuZu[SuoYin].MiMa, MiMa, ZiFuChuanChangDu);
    FuZhiZiFuChuan(YongHuShuZu[SuoYin].XingMing, XingMing, ZiFuChuanChangDu);
    YongHuShuZu[SuoYin].JueSe = JueSe;
    YongHuShuLiang++;

    if (WanChengBianGeng()) {
        printf("创建成功，用户编号为 %d。\n", YongHuShuZu[SuoYin].BianHao);
    }
}

void ShanChuYongHu(void)
{
    char ZhangHao[100];
    int SuoYin;
    int SuoYinYi;
    int KaSuoYin;
    int CaoZuoYuanSuoYin = ChaZhaoYongHuBianHao(DangQianYongHuBianHao);
    int BeiShanChuYongHuBianHao;

    printf("\n--- 删除用户 ---\n");
    if (CaoZuoYuanSuoYin < 0) {
        printf("请先登录管理员账号。\n");
        return;
    }
    if (YongHuShuZu[CaoZuoYuanSuoYin].JueSe != JueSeGuanLiYuan) {
        printf("只有系统管理员可以删除用户。\n");
        return;
    }
    if (!TiShiBingDuQuWenBen("要删除的用户账号：", ZhangHao, sizeof(ZhangHao))) {
        return;
    }
    ChuQuShouWeiKongBai(ZhangHao);
    SuoYin = ChaZhaoYongHuZhangHao(ZhangHao);
    if (SuoYin < 0) {
        printf("账号不存在。\n");
        return;
    }
    if (YongHuShuZu[SuoYin].BianHao == 1) {
        printf("初始管理员不能删除。\n");
        return;
    }
    KaSuoYin = ChaZhaoYongHuKa(YongHuShuZu[SuoYin].BianHao);
    if (KaSuoYin >= 0) {
        if (XiaoYuanKaShuZu[KaSuoYin].YuE != 0.0) {
            printf("该用户的校园卡还有余额，不能删除。\n");
            return;
        }
    }

    BeiFenShuJu();
    BeiShanChuYongHuBianHao = YongHuShuZu[SuoYin].BianHao;

    /* 先删除关联的校园卡，把后面的卡依次向前移动。 */
    if (KaSuoYin >= 0) {
        for (SuoYinYi = KaSuoYin; SuoYinYi < XiaoYuanKaShuLiang - 1; SuoYinYi++) {
            XiaoYuanKaShuZu[SuoYinYi] = XiaoYuanKaShuZu[SuoYinYi + 1];
        }
        XiaoYuanKaShuLiang--;
    }
    /* 再删除用户，把后面的用户依次向前移动。 */
    for (SuoYinYi = SuoYin; SuoYinYi < YongHuShuLiang - 1; SuoYinYi++) {
        YongHuShuZu[SuoYinYi] = YongHuShuZu[SuoYinYi + 1];
    }
    YongHuShuLiang--;
    if (WanChengBianGeng()) {
        printf("删除成功。\n");
        if (BeiShanChuYongHuBianHao == DangQianYongHuBianHao) {
            DangQianYongHuBianHao = 0;
            printf("当前账号已删除，已退出登录。\n");
        }
    }
}

/* 管理员可以修改任意用户的账号或姓名，编号和角色保持不变。 */
void XiuGaiYongHuZiLiao(void)
{
    char ZhangHao[100];
    char XinWenBen[100];
    int CaoZuoYuanSuoYin = ChaZhaoYongHuBianHao(DangQianYongHuBianHao);
    int SuoYin;
    int XuanZe;
    int LingYiSuoYin;

    printf("\n--- 修改用户资料 ---\n");
    if (CaoZuoYuanSuoYin < 0) {
        printf("请先登录管理员账号。\n");
        return;
    }
    if (YongHuShuZu[CaoZuoYuanSuoYin].JueSe != JueSeGuanLiYuan) {
        printf("只有系统管理员可以修改用户资料。\n");
        return;
    }
    if (!TiShiBingDuQuWenBen("要修改的用户账号：", ZhangHao, sizeof(ZhangHao))) {
        return;
    }
    ChuQuShouWeiKongBai(ZhangHao);
    SuoYin = ChaZhaoYongHuZhangHao(ZhangHao);
    if (SuoYin < 0) {
        printf("账号不存在。\n");
        return;
    }

    printf("当前账号：%s，姓名：%s\n", YongHuShuZu[SuoYin].ZhangHao, YongHuShuZu[SuoYin].XingMing);
    XuanZe = DuQuZhengShu("修改内容（1=账号，2=姓名，0=返回）：", 0, 2);
    if (XuanZe <= 0) {
        return;
    }
    if (XuanZe == 1) {
        if (!TiShiBingDuQuWenBen("新账号（1-20 位，不含空白）：", XinWenBen, sizeof(XinWenBen))) {
            return;
        }
        ChuQuShouWeiKongBai(XinWenBen);
        if (!WuKongBaiHeFa(XinWenBen, 20) || strcmp(XinWenBen, "0") == 0) {
            printf("账号格式不正确。\n");
            return;
        }
        LingYiSuoYin = ChaZhaoYongHuZhangHao(XinWenBen);
        if (LingYiSuoYin >= 0 && LingYiSuoYin != SuoYin) {
            printf("账号已存在，不能使用其他用户的账号。\n");
            return;
        }
        BeiFenShuJu();
        FuZhiZiFuChuan(YongHuShuZu[SuoYin].ZhangHao, XinWenBen, ZiFuChuanChangDu);
    } else {
        if (!TiShiBingDuQuWenBen("新姓名：", XinWenBen, sizeof(XinWenBen))) {
            return;
        }
        ChuQuShouWeiKongBai(XinWenBen);
        if ((int)strlen(XinWenBen) < 1 || (int)strlen(XinWenBen) >= ZiFuChuanChangDu) {
            printf("姓名格式不正确。\n");
            return;
        }
        BeiFenShuJu();
        FuZhiZiFuChuan(YongHuShuZu[SuoYin].XingMing, XinWenBen, ZiFuChuanChangDu);
    }
    if (WanChengBianGeng()) {
        printf("用户资料修改成功。\n");
    }
}

void ChaXunYongHu(void)
{
    char ZhangHao[100];
    int ChaXunFangShi;
    int BianHao;
    int SuoYin;

    printf("\n--- 查询用户 ---\n");
    ChaXunFangShi = DuQuZhengShu("查询方式（1=用户编号，2=账号）：", 1, 2);
    if (ChaXunFangShi < 0) {
        return;
    }

    if (ChaXunFangShi == 1) {
        BianHao = DuQuZhengShu("用户编号：", 1, 1000000000);
        if (BianHao < 0) {
            return;
        }
        SuoYin = ChaZhaoYongHuBianHao(BianHao);
    } else {
        if (!TiShiBingDuQuWenBen("用户账号：", ZhangHao, sizeof(ZhangHao))) {
            return;
        }
        ChuQuShouWeiKongBai(ZhangHao);
        SuoYin = ChaZhaoYongHuZhangHao(ZhangHao);
    }

    if (SuoYin < 0) {
        printf("没有找到该用户。\n");
    } else {
        XianShiYongHu(SuoYin);
    }
}

void GuanLiYuanXiuGaiMiMa(void)
{
    char ZhangHao[100];
    char XinMiMa[100];
    char QueRenMiMa[100];
    int SuoYin;

    printf("\n--- 修改用户密码 ---\n");
    if (!TiShiBingDuQuWenBen("用户账号：", ZhangHao, sizeof(ZhangHao))) {
        return;
    }
    ChuQuShouWeiKongBai(ZhangHao);
    SuoYin = ChaZhaoYongHuZhangHao(ZhangHao);
    if (SuoYin < 0) {
        printf("账号不存在。\n");
        return;
    }
    printf("正在修改用户：%s（账号：%s）\n",
           YongHuShuZu[SuoYin].XingMing, YongHuShuZu[SuoYin].ZhangHao);

    if (!TiShiBingDuQuWenBen("新密码（1-20 位，不含空白）：", XinMiMa,
                    sizeof(XinMiMa))) {
        return;
    }
    if (!WuKongBaiHeFa(XinMiMa, 20)) {
        printf("新密码格式不正确。\n");
        return;
    }
    if (strcmp(XinMiMa, YongHuShuZu[SuoYin].MiMa) == 0) {
        printf("新密码不能与原密码相同。\n");
        return;
    }
    if (!TiShiBingDuQuWenBen("再次输入新密码：", QueRenMiMa,
                    sizeof(QueRenMiMa))) {
        return;
    }
    if (strcmp(XinMiMa, QueRenMiMa) != 0) {
        printf("两次输入的密码不一致。\n");
        return;
    }

    BeiFenShuJu();
    FuZhiZiFuChuan(YongHuShuZu[SuoYin].MiMa, XinMiMa, ZiFuChuanChangDu);
    if (WanChengBianGeng()) {
        printf("用户密码修改成功。\n");
    }
}

void GuanLiYuanXiuGaiYuE(void)
{
    char ZhangHao[100];
    double XinYuE;
    int YongHuSuoYin;
    int KaSuoYin;

    printf("\n--- 修改用户余额 ---\n");
    if (!TiShiBingDuQuWenBen("用户账号：", ZhangHao, sizeof(ZhangHao))) {
        return;
    }
    ChuQuShouWeiKongBai(ZhangHao);
    YongHuSuoYin = ChaZhaoYongHuZhangHao(ZhangHao);
    if (YongHuSuoYin < 0) {
        printf("账号不存在。\n");
        return;
    }
    KaSuoYin = ChaZhaoYongHuKa(YongHuShuZu[YongHuSuoYin].BianHao);
    if (KaSuoYin < 0) {
        printf("该用户尚未开卡，没有余额信息。\n");
        return;
    }

    printf("用户：%s（账号：%s）\n",
           YongHuShuZu[YongHuSuoYin].XingMing, YongHuShuZu[YongHuSuoYin].ZhangHao);
    printf("卡号：%s，状态：%s，当前余额：",
           XiaoYuanKaShuZu[KaSuoYin].KaHao, ZhuangTaiMingCheng(XiaoYuanKaShuZu[KaSuoYin].ZhuangTai));
    DaYinJinE(XiaoYuanKaShuZu[KaSuoYin].YuE);
    printf("\n");
    if (!DuQuJinE("请输入新的余额（元，0.00-10000.00）：", 1, &XinYuE)) {
        return;
    }

    BeiFenShuJu();
    XiaoYuanKaShuZu[KaSuoYin].YuE = XinYuE;
    if (WanChengBianGeng()) {
        printf("余额修改成功，当前余额：");
        DaYinJinE(XiaoYuanKaShuZu[KaSuoYin].YuE);
        printf("。\n");
    }
}

void GuanLiYuanCaiDan(void)
{
    int XuanZe;
    int SuoYin;

    while (!ShuRuYiGuanBi) {
        /* 删除本人后，不再继续显示管理员菜单。 */
        SuoYin = ChaZhaoYongHuBianHao(DangQianYongHuBianHao);
        if (SuoYin < 0) {
            break;
        }
        if (YongHuShuZu[SuoYin].JueSe != JueSeGuanLiYuan) {
            break;
        }
        printf("\n===== 管理员菜单 =====\n");
        printf("1. 创建用户\n");
        printf("2. 删除用户\n");
        printf("3. 查询用户\n");
        printf("4. 修改用户密码\n");
        printf("5. 修改用户余额\n");
        printf("6. 修改本人密码\n");
        printf("7. 修改用户资料\n");
        printf("0. 退出登录\n");
        XuanZe = DuQuZhengShu("请选择：", 0, 7);
        if (XuanZe < 0 || XuanZe == 0) {
            break;
        }
        switch (XuanZe) {
        case 1: ChuangJianYongHu(); break;
        case 2: ShanChuYongHu(); break;
        case 3: ChaXunYongHu(); break;
        case 4: GuanLiYuanXiuGaiMiMa(); break;
        case 5: GuanLiYuanXiuGaiYuE(); break;
        case 6: XiuGaiMiMa(); break;
        case 7: XiuGaiYongHuZiLiao(); break;
        }
    }
}

/* -------------------- 业务员功能 -------------------- */

void KaiTongXiaoYuanKa(void)
{
    char ZhangHao[100];
    char KaHao[KaHaoChangDu];
    int YongHuSuoYin;
    int SuoYin;

    printf("\n--- 开卡 ---\n");
    if (XiaoYuanKaShuLiang >= ZuiDaXiaoYuanKaShu) {
        printf("校园卡数量已达到上限。\n");
        return;
    }
    if (!TiShiBingDuQuWenBen("用户账号：", ZhangHao, sizeof(ZhangHao))) {
        return;
    }
    ChuQuShouWeiKongBai(ZhangHao);
    YongHuSuoYin = ChaZhaoYongHuZhangHao(ZhangHao);
    if (YongHuSuoYin < 0) {
        printf("账号不存在，不能开卡。\n");
        return;
    }
    if (YongHuShuZu[YongHuSuoYin].JueSe != JueSeKaYongHu) {
        printf("该账号不是卡用户，不能开卡。\n");
        return;
    }
    if (ChaZhaoYongHuKa(YongHuShuZu[YongHuSuoYin].BianHao) >= 0) {
        printf("该用户已经开卡，不能重复开卡。\n");
        return;
    }
    if (!ShengChengKaHao(KaHao)) {
        printf("无法生成卡号。\n");
        return;
    }

    BeiFenShuJu();
    SuoYin = XiaoYuanKaShuLiang;
    FuZhiZiFuChuan(XiaoYuanKaShuZu[SuoYin].KaHao, KaHao, KaHaoChangDu);
    XiaoYuanKaShuZu[SuoYin].YongHuBianHao = YongHuShuZu[YongHuSuoYin].BianHao;
    XiaoYuanKaShuZu[SuoYin].YuE = 0;
    XiaoYuanKaShuZu[SuoYin].ZhuangTai = KaZhengChang;
    XiaoYuanKaShuLiang++;

    if (WanChengBianGeng()) {
        printf("开卡成功，卡号为 %s。\n", KaHao);
    }
}

void ChaXunXiaoYuanKa(void)
{
    char KaHao[100];
    int SuoYin;

    printf("\n--- 查询校园卡 ---\n");
    if (!TiShiBingDuQuWenBen("卡号：", KaHao, sizeof(KaHao))) {
        return;
    }
    ChuQuShouWeiKongBai(KaHao);
    SuoYin = ChaZhaoKaHao(KaHao);
    if (SuoYin < 0) {
        printf("未找到该校园卡。\n");
    } else {
        XianShiXiaoYuanKa(SuoYin);
    }
}

void GuaShiXiaoYuanKa(void)
{
    char KaHao[100];
    int SuoYin;

    printf("\n--- 挂失 ---\n");
    if (!TiShiBingDuQuWenBen("卡号：", KaHao, sizeof(KaHao))) {
        return;
    }
    ChuQuShouWeiKongBai(KaHao);
    SuoYin = ChaZhaoKaHao(KaHao);
    if (SuoYin < 0) {
        printf("未找到该校园卡。\n");
        return;
    }
    if (XiaoYuanKaShuZu[SuoYin].ZhuangTai == KaGuaShi) {
        printf("该卡已经挂失，不能重复挂失。\n");
        return;
    }

    BeiFenShuJu();
    XiaoYuanKaShuZu[SuoYin].ZhuangTai = KaGuaShi;
    if (WanChengBianGeng()) {
        printf("挂失成功。\n");
    }
}

void JieGuaXiaoYuanKa(void)
{
    char KaHao[100];
    int SuoYin;

    printf("\n--- 解挂 ---\n");
    if (!TiShiBingDuQuWenBen("卡号：", KaHao, sizeof(KaHao))) {
        return;
    }
    ChuQuShouWeiKongBai(KaHao);
    SuoYin = ChaZhaoKaHao(KaHao);
    if (SuoYin < 0) {
        printf("未找到该校园卡。\n");
        return;
    }
    if (XiaoYuanKaShuZu[SuoYin].ZhuangTai == KaZhengChang) {
        printf("该卡状态正常，不能解挂。\n");
        return;
    }

    BeiFenShuJu();
    XiaoYuanKaShuZu[SuoYin].ZhuangTai = KaZhengChang;
    if (WanChengBianGeng()) {
        printf("解挂成功。\n");
    }
}

void YeWuYuanCaiDan(void)
{
    int XuanZe;

    while (!ShuRuYiGuanBi) {
        printf("\n===== 卡业务员菜单 =====\n");
        printf("1. 开卡\n");
        printf("2. 查询卡信息\n");
        printf("3. 挂失\n");
        printf("4. 解挂\n");
        printf("5. 修改本人密码\n");
        printf("0. 退出登录\n");
        XuanZe = DuQuZhengShu("请选择：", 0, 5);
        if (XuanZe < 0 || XuanZe == 0) {
            break;
        }
        switch (XuanZe) {
        case 1: KaiTongXiaoYuanKa(); break;
        case 2: ChaXunXiaoYuanKa(); break;
        case 3: GuaShiXiaoYuanKa(); break;
        case 4: JieGuaXiaoYuanKa(); break;
        case 5: XiuGaiMiMa(); break;
        }
    }
}

/* -------------------- 卡用户功能 -------------------- */

void ChaXunYuE(void)
{
    int YongHuSuoYin = ChaZhaoYongHuBianHao(DangQianYongHuBianHao);
    int KaSuoYin = ChaZhaoYongHuKa(DangQianYongHuBianHao);

    printf("\n--- 查询余额 ---\n");
    if (KaSuoYin < 0) {
        printf("您尚未开卡，无法查询余额。\n");
        return;
    }
    printf("用户：%s\n", YongHuShuZu[YongHuSuoYin].XingMing);
    printf("卡号：%s\n", XiaoYuanKaShuZu[KaSuoYin].KaHao);
    printf("状态：%s\n", ZhuangTaiMingCheng(XiaoYuanKaShuZu[KaSuoYin].ZhuangTai));
    printf("余额：");
    DaYinJinE(XiaoYuanKaShuZu[KaSuoYin].YuE);
    printf("\n");
}

void ChongZhi(void)
{
    int KaSuoYin = ChaZhaoYongHuKa(DangQianYongHuBianHao);
    double JinE;
    long YuEFen;
    long JinEFen;

    printf("\n--- 充值 ---\n");
    if (KaSuoYin < 0) {
        printf("您尚未开卡，不能充值。\n");
        return;
    }
    if (XiaoYuanKaShuZu[KaSuoYin].ZhuangTai == KaGuaShi) {
        printf("校园卡已挂失，不能充值。\n");
        return;
    }
    if (!DuQuJinE("充值金额（元）：", 0, &JinE)) {
        return;
    }
    YuEFen = JinEZhuanFen(XiaoYuanKaShuZu[KaSuoYin].YuE);
    JinEFen = JinEZhuanFen(JinE);
    if (JinEFen > ZuiDaYuEFen - YuEFen) {
        printf("充值后余额不能超过上限 ");
        DaYinJinE(ZuiDaYuE);
        printf("。\n");
        return;
    }

    BeiFenShuJu();
    XiaoYuanKaShuZu[KaSuoYin].YuE =
        (double)(YuEFen + JinEFen) / 100.0;
    if (WanChengBianGeng()) {
        printf("充值成功，当前余额：");
        DaYinJinE(XiaoYuanKaShuZu[KaSuoYin].YuE);
        printf("。\n");
    }
}

void XiaoFei(void)
{
    int KaSuoYin = ChaZhaoYongHuKa(DangQianYongHuBianHao);
    double JinE;
    long YuEFen;
    long JinEFen;

    printf("\n--- 消费 ---\n");
    if (KaSuoYin < 0) {
        printf("您尚未开卡，不能消费。\n");
        return;
    }
    if (XiaoYuanKaShuZu[KaSuoYin].ZhuangTai == KaGuaShi) {
        printf("校园卡已挂失，不能消费。\n");
        return;
    }
    if (!DuQuJinE("消费金额（元）：", 0, &JinE)) {
        return;
    }
    YuEFen = JinEZhuanFen(XiaoYuanKaShuZu[KaSuoYin].YuE);
    JinEFen = JinEZhuanFen(JinE);
    if (JinEFen > YuEFen) {
        printf("余额不足。\n");
        return;
    }

    BeiFenShuJu();
    XiaoYuanKaShuZu[KaSuoYin].YuE =
        (double)(YuEFen - JinEFen) / 100.0;
    if (WanChengBianGeng()) {
        printf("消费成功，当前余额：");
        DaYinJinE(XiaoYuanKaShuZu[KaSuoYin].YuE);
        printf("。\n");
    }
}

void KaYongHuCaiDan(void)
{
    int XuanZe;

    while (!ShuRuYiGuanBi) {
        printf("\n===== 卡用户菜单 =====\n");
        printf("1. 查询余额\n");
        printf("2. 充值\n");
        printf("3. 消费\n");
        printf("4. 修改本人密码\n");
        printf("0. 退出登录\n");
        XuanZe = DuQuZhengShu("请选择：", 0, 4);
        if (XuanZe < 0 || XuanZe == 0) {
            break;
        }
        switch (XuanZe) {
        case 1: ChaXunYuE(); break;
        case 2: ChongZhi(); break;
        case 3: XiaoFei(); break;
        case 4: XiuGaiMiMa(); break;
        }
    }
}

/* -------------------- 登录、注册与主程序 -------------------- */

void ZhuCeYongHu(void)
{
    char ZhangHao[100];
    char MiMa[100];
    char QueRenMiMa[100];
    char XingMing[100];
    int SuoYin;

    printf("\n--- 用户注册 ---\n");
    if (YongHuShuLiang >= ZuiDaYongHuShu) {
        printf("用户数量已达到上限 %d。\n", ZuiDaYongHuShu);
        return;
    }
    if (!TiShiBingDuQuWenBen("账号（1-20 位，不含空白）：", ZhangHao, sizeof(ZhangHao))) {
        return;
    }
    ChuQuShouWeiKongBai(ZhangHao);
    if (!WuKongBaiHeFa(ZhangHao, 20) || strcmp(ZhangHao, "0") == 0) {
        printf("账号格式不正确。\n");
        return;
    }
    if (ChaZhaoYongHuZhangHao(ZhangHao) >= 0) {
        printf("账号已存在。\n");
        return;
    }
    if (!TiShiBingDuQuWenBen("密码（1-20 位，不含空白）：", MiMa,
                    sizeof(MiMa))) {
        return;
    }
    if (!WuKongBaiHeFa(MiMa, 20)) {
        printf("密码格式不正确。\n");
        return;
    }
    if (!TiShiBingDuQuWenBen("再次输入密码：", QueRenMiMa,
                    sizeof(QueRenMiMa))) {
        return;
    }
    if (strcmp(MiMa, QueRenMiMa) != 0) {
        printf("两次输入的密码不一致。\n");
        return;
    }
    if (!TiShiBingDuQuWenBen("姓名：", XingMing, sizeof(XingMing))) {
        return;
    }
    ChuQuShouWeiKongBai(XingMing);
    if ((int)strlen(XingMing) < 1 || (int)strlen(XingMing) >= ZiFuChuanChangDu) {
        printf("姓名格式不正确。\n");
        return;
    }

    BeiFenShuJu();
    SuoYin = YongHuShuLiang;
    YongHuShuZu[SuoYin].BianHao = XiaYiYongHuBianHao();
    FuZhiZiFuChuan(YongHuShuZu[SuoYin].ZhangHao, ZhangHao, ZiFuChuanChangDu);
    FuZhiZiFuChuan(YongHuShuZu[SuoYin].MiMa, MiMa, ZiFuChuanChangDu);
    FuZhiZiFuChuan(YongHuShuZu[SuoYin].XingMing, XingMing, ZiFuChuanChangDu);
    YongHuShuZu[SuoYin].JueSe = JueSeKaYongHu;
    YongHuShuLiang++;

    if (WanChengBianGeng()) {
        printf("注册成功，用户编号为 %d，请使用该账号登录。\n",
               YongHuShuZu[SuoYin].BianHao);
    }
}

void DengLuZhangHao(void)
{
    char ZhangHao[100];
    char MiMa[100];
    int SuoYin;
    int JueSe;
    int YiDengLu;

    while (!ShuRuYiGuanBi) {
        printf("\n--- 登录 ---\n");
        if (!TiShiBingDuQuWenBen("账号（0=返回）：", ZhangHao, sizeof(ZhangHao))) {
            return;
        }
        ChuQuShouWeiKongBai(ZhangHao);
        if (strcmp(ZhangHao, "0") == 0) {
            return;
        }
        if (ZhangHao[0] == '\0') {
            continue;
        }

        SuoYin = ChaZhaoYongHuZhangHao(ZhangHao);
        if (SuoYin < 0) {
            printf("账号不存在，请重新输入账号。\n");
            continue;
        }

        /* 账号存在后，密码错误时只重新输入密码 */
        YiDengLu = 0;
        while (!ShuRuYiGuanBi && !YiDengLu) {
            if (!TiShiBingDuQuWenBen("密码：", MiMa, sizeof(MiMa))) {
                break;
            }
            if (strcmp(YongHuShuZu[SuoYin].MiMa, MiMa) == 0) {
                YiDengLu = 1;
            } else {
                printf("密码错误，请重新输入密码。\n");
            }
        }
        if (!YiDengLu) {
            return;
        }

        DangQianYongHuBianHao = YongHuShuZu[SuoYin].BianHao;
        JueSe = YongHuShuZu[SuoYin].JueSe;
        printf("登录成功，欢迎 %s，当前角色：%s。\n",
               YongHuShuZu[SuoYin].XingMing, JueSeMingCheng(JueSe));

        if (JueSe == JueSeGuanLiYuan) {
            GuanLiYuanCaiDan();
        } else if (JueSe == JueSeYeWuYuan) {
            YeWuYuanCaiDan();
        } else if (JueSe == JueSeKaYongHu) {
            KaYongHuCaiDan();
        }
        DangQianYongHuBianHao = 0;
        return;
    }
}

void DengLu(void)
{
    int XuanZe;

    while (!ShuRuYiGuanBi) {
        printf("\n===== 校园卡管理系统 =====\n");
        printf("1. 登录\n");
        printf("2. 注册\n");
        printf("0. 退出\n");
        XuanZe = DuQuZhengShu("请选择：", 0, 2);
        if (XuanZe < 0 || XuanZe == 0) {
            break;
        }
        switch (XuanZe) {
        case 1: DengLuZhangHao(); break;
        case 2: ZhuCeYongHu(); break;
        }
    }
}

int main(void)
{
    int JieGuo;

    printf("正在读取数据文件……\n");
    JieGuo = JiaZaiShuJu();

    if (JieGuo < 0) {
        printf("数据文件损坏或格式不正确。\n");
        printf("为保护原文件，本次不覆盖数据，程序退出。\n");
        return 1;
    }
    if (JieGuo == 0) {
        printf("未找到数据文件，正在创建初始管理员。\n");
        ChuShiHuaShuJu();
        if (!BaoCunShuJu()) {
            printf("初始数据保存失败，程序退出。\n");
            return 1;
        }
        printf("初始管理员账号：admin，密码：123456。\n");
    } else {
        printf("数据读取成功。\n");
    }

    DengLu();

    printf("正在保存数据……\n");
    if (!BaoCunShuJu()) {
        printf("退出前保存失败，请检查文件权限。\n");
        return 1;
    }
    printf("数据已保存，程序退出。\n");
    return 0;
}
