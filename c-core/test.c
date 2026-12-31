/*
 * 独立测试程序：与 main.c 放在同一个专用测试目录中。
 * 编译（Windows 命令提示符，先进入测试目录）：
 * gcc -std=c11 -Wall -Wextra -Werror -O2 -finput-charset=UTF-8 ^
 *     -fexec-charset=UTF-8 test.c -o test.exe
 * 运行：test.exe
 * 本程序会读写测试目录中的 data.dat，请勿在正式数据目录运行。
 */

/* 临时改名原程序的 main，避免与测试程序的 main 重复。 */
#define main XiaoYuanKaZhuChengXu
#include "main.c"
#undef main

FILE *CeShiBaoGao;
int CeShiZongShu = 0;
int TongGuoShu = 0;
const char *CeShiFenZu;

/* condition 为真表示实际结果符合预期。 */
void JianChaJieGuo(const char *MingCheng, int TiaoJian)
{
    CeShiZongShu++;
    if (TiaoJian) {
        TongGuoShu++;
        fprintf(CeShiBaoGao, "%02d\t%s\t%s\tPASS\n", CeShiZongShu, CeShiFenZu, MingCheng);
    } else {
        fprintf(CeShiBaoGao, "%02d\t%s\t%s\tFAIL\n", CeShiZongShu, CeShiFenZu, MingCheng);
    }
}

/* 把预先准备好的输入放入文件，再让被测函数从该文件读取。 */
int SheZhiShuRu(const char *WenBen)
{
    FILE *WenJianZhiZhen = fopen("test_input.txt", "w");
    if (WenJianZhiZhen == NULL) {
        ShuRuYiGuanBi = 1;
        return 0;
    }
    fputs(WenBen, WenJianZhiZhen);
    fclose(WenJianZhiZhen);
    if (freopen("test_input.txt", "r", stdin) == NULL) {
        ShuRuYiGuanBi = 1;
        return 0;
    }
    ShuRuYiGuanBi = 0;
    return 1;
}

/* 每项测试都从同一组数据开始，避免前一项测试影响后一项。 */
void ChongZhiCeShiShuJu(void)
{
    int SuoYinYi;
    const char *ZhangHaoLieBiao[] = {
        "admin", "second", "clerk", "alice", "bob", "plain"
    };

    ChuShiHuaShuJu();
    YongHuShuLiang = 6;
    for (SuoYinYi = 0; SuoYinYi < YongHuShuLiang; SuoYinYi++) {
        YongHuShuZu[SuoYinYi].BianHao = SuoYinYi + 1;
        FuZhiZiFuChuan(YongHuShuZu[SuoYinYi].ZhangHao, ZhangHaoLieBiao[SuoYinYi], ZiFuChuanChangDu);
        FuZhiZiFuChuan(YongHuShuZu[SuoYinYi].MiMa, "123456", ZiFuChuanChangDu);
        FuZhiZiFuChuan(YongHuShuZu[SuoYinYi].XingMing, ZhangHaoLieBiao[SuoYinYi], ZiFuChuanChangDu);
        YongHuShuZu[SuoYinYi].JueSe = JueSeKaYongHu;
    }
    YongHuShuZu[0].JueSe = JueSeGuanLiYuan;
    YongHuShuZu[1].JueSe = JueSeGuanLiYuan;
    YongHuShuZu[2].JueSe = JueSeYeWuYuan;

    XiaoYuanKaShuLiang = 2;
    for (SuoYinYi = 0; SuoYinYi < XiaoYuanKaShuLiang; SuoYinYi++) {
        sprintf(XiaoYuanKaShuZu[SuoYinYi].KaHao, "C%04d", SuoYinYi + 1);
        XiaoYuanKaShuZu[SuoYinYi].YongHuBianHao = SuoYinYi + 4;
        XiaoYuanKaShuZu[SuoYinYi].YuE = 0.0;
        XiaoYuanKaShuZu[SuoYinYi].ZhuangTai = KaZhengChang;
    }
    DangQianYongHuBianHao = 1;
    ShuRuYiGuanBi = 0;
}

void CeShiYongHu(void)
{
    CeShiFenZu = "用户操作";
    ChongZhiCeShiShuJu();
    SheZhiShuRu("newuser\n123456\nNew User\n3\n");
    ChuangJianYongHu();
    JianChaJieGuo("增加普通用户后数量为7且账号可查", YongHuShuLiang == 7 &&
                ChaZhaoYongHuZhangHao("newuser") == 6);
    SheZhiShuRu("newuser\n");
    ChuangJianYongHu();
    JianChaJieGuo("重复账号不能创建", YongHuShuLiang == 7);
    ChongZhiCeShiShuJu();
    SheZhiShuRu("registered\n123456\n123456\nStudent\n");
    ZhuCeYongHu();
    JianChaJieGuo("自行注册为普通用户且未开卡", YongHuShuLiang == 7 &&
                YongHuShuZu[6].JueSe == JueSeKaYongHu && ChaZhaoYongHuKa(YongHuShuZu[6].BianHao) < 0);
    SheZhiShuRu("registered\n");
    ZhuCeYongHu();
    JianChaJieGuo("重复账号不能注册", YongHuShuLiang == 7);
    JianChaJieGuo("不存在的账号和编号查询返回未找到",
                ChaZhaoYongHuZhangHao("absent") == -1 && ChaZhaoYongHuBianHao(999) == -1);

    ChongZhiCeShiShuJu();
    SheZhiShuRu("alice\n1\nalice_new\n");
    XiuGaiYongHuZiLiao();
    JianChaJieGuo("修改账号后仍通过原编号关联校园卡",
                ChaZhaoYongHuZhangHao("alice_new") == 3 &&
                YongHuShuZu[3].BianHao == 4 && ChaZhaoYongHuKa(4) == 0);
    SheZhiShuRu("alice_new\n1\nbob\n");
    XiuGaiYongHuZiLiao();
    JianChaJieGuo("修改账号时不能与其他用户重复",
                strcmp(YongHuShuZu[3].ZhangHao, "alice_new") == 0);
    SheZhiShuRu("alice_new\n2\nNew Name\n");
    XiuGaiYongHuZiLiao();
    JianChaJieGuo("可以修改姓名", strcmp(YongHuShuZu[3].XingMing, "New Name") == 0);
    SheZhiShuRu("alice_new\n2\n   \n");
    XiuGaiYongHuZiLiao();
    JianChaJieGuo("姓名为空时拒绝修改", strcmp(YongHuShuZu[3].XingMing, "New Name") == 0);
    SheZhiShuRu("alice_new\n1\n0\n");
    XiuGaiYongHuZiLiao();
    JianChaJieGuo("账号不能使用菜单保留值0",
                strcmp(YongHuShuZu[3].ZhangHao, "alice_new") == 0);
}

void CeShiShanChu(void)
{
    CeShiFenZu = "删除规则";
    ChongZhiCeShiShuJu();
    SheZhiShuRu("plain\n");
    ShanChuYongHu();
    JianChaJieGuo("未开卡用户可以删除", YongHuShuLiang == 5 &&
                ChaZhaoYongHuZhangHao("plain") < 0 && XiaoYuanKaShuLiang == 2);
    ChongZhiCeShiShuJu();
    SheZhiShuRu("clerk\n");
    ShanChuYongHu();
    JianChaJieGuo("业务员可以删除", ChaZhaoYongHuZhangHao("clerk") < 0);
    ChongZhiCeShiShuJu();
    SheZhiShuRu("second\n");
    ShanChuYongHu();
    JianChaJieGuo("其他管理员可以删除", ChaZhaoYongHuZhangHao("second") < 0);
    ChongZhiCeShiShuJu();
    SheZhiShuRu("admin\n");
    ShanChuYongHu();
    JianChaJieGuo("初始管理员不可删除", YongHuShuLiang == 6 && ChaZhaoYongHuBianHao(1) >= 0);
    SheZhiShuRu("admin\n1\nmanager\n");
    XiuGaiYongHuZiLiao();
    SheZhiShuRu("manager\n");
    ShanChuYongHu();
    JianChaJieGuo("初始管理员改账号后仍不可删除",
                YongHuShuLiang == 6 && ChaZhaoYongHuBianHao(1) >= 0);
    ChongZhiCeShiShuJu();
    XiaoYuanKaShuZu[0].YuE = 0.01;
    SheZhiShuRu("alice\n");
    ShanChuYongHu();
    JianChaJieGuo("有余额时不能删除", YongHuShuLiang == 6 && XiaoYuanKaShuLiang == 2 &&
                XiaoYuanKaShuZu[0].YuE == 0.01);
    ChongZhiCeShiShuJu();
    SheZhiShuRu("alice\n");
    ShanChuYongHu();
    JianChaJieGuo("零余额用户与关联卡一起删除", YongHuShuLiang == 5 && XiaoYuanKaShuLiang == 1 &&
                ChaZhaoYongHuZhangHao("alice") < 0 && ChaZhaoYongHuKa(4) < 0);
    JianChaJieGuo("数组前移后其他用户与卡保持关联",
                XiaoYuanKaShuZu[0].YongHuBianHao == 5 && ChaZhaoYongHuBianHao(5) >= 0);
    ChongZhiCeShiShuJu();
    XiaoYuanKaShuZu[0].ZhuangTai = KaGuaShi;
    SheZhiShuRu("alice\n");
    ShanChuYongHu();
    JianChaJieGuo("挂失且零余额的卡也可随用户删除", YongHuShuLiang == 5 && XiaoYuanKaShuLiang == 1);
    ChongZhiCeShiShuJu();
    DangQianYongHuBianHao = 2;
    SheZhiShuRu("2\nsecond\n");
    GuanLiYuanCaiDan();
    JianChaJieGuo("其他管理员删除本人后退出菜单",
                DangQianYongHuBianHao == 0 && ChaZhaoYongHuBianHao(2) < 0 && ShuRuYiGuanBi == 0);
}

void CeShiXiaoYuanKa(void)
{
    CeShiFenZu = "校园卡操作";
    ChongZhiCeShiShuJu();
    DangQianYongHuBianHao = 3;
    SheZhiShuRu("plain\n");
    KaiTongXiaoYuanKa();
    JianChaJieGuo("为已有普通用户开卡且初始余额为0", XiaoYuanKaShuLiang == 3 &&
                XiaoYuanKaShuZu[2].YongHuBianHao == 6 && XiaoYuanKaShuZu[2].YuE == 0.0);
    SheZhiShuRu("plain\n");
    KaiTongXiaoYuanKa();
    JianChaJieGuo("同一用户不能重复开卡", XiaoYuanKaShuLiang == 3);
    SheZhiShuRu("absent\n");
    KaiTongXiaoYuanKa();
    JianChaJieGuo("不存在的用户不能开卡", XiaoYuanKaShuLiang == 3);
    SheZhiShuRu("admin\n");
    KaiTongXiaoYuanKa();
    JianChaJieGuo("管理员不能办理校园卡", XiaoYuanKaShuLiang == 3);
    JianChaJieGuo("按卡号与用户编号可以找到同一张卡",
                ChaZhaoKaHao("C0001") == ChaZhaoYongHuKa(4));
    JianChaJieGuo("不存在的卡号查询返回未找到", ChaZhaoKaHao("NONE") == -1);
    SheZhiShuRu("C0001\n");
    GuaShiXiaoYuanKa();
    JianChaJieGuo("挂失后状态为挂失", XiaoYuanKaShuZu[0].ZhuangTai == KaGuaShi);
    SheZhiShuRu("C0001\n");
    GuaShiXiaoYuanKa();
    JianChaJieGuo("重复挂失不改变状态", XiaoYuanKaShuZu[0].ZhuangTai == KaGuaShi);
    SheZhiShuRu("C0001\n");
    JieGuaXiaoYuanKa();
    JianChaJieGuo("解挂后恢复正常", XiaoYuanKaShuZu[0].ZhuangTai == KaZhengChang);
    SheZhiShuRu("C0001\n");
    JieGuaXiaoYuanKa();
    JianChaJieGuo("正常卡不能重复解挂", XiaoYuanKaShuZu[0].ZhuangTai == KaZhengChang);
}

void CeShiYuE(void)
{
    long FenShu;
    CeShiFenZu = "余额操作";
    ChongZhiCeShiShuJu();
    DangQianYongHuBianHao = 4;
    SheZhiShuRu("50.00\n");
    ChongZhi();
    JianChaJieGuo("充值50元后余额为50元", JinEZhuanFen(XiaoYuanKaShuZu[0].YuE) == 5000);
    SheZhiShuRu("12.34\n");
    XiaoFei();
    JianChaJieGuo("消费12.34元后余额为37.66元", JinEZhuanFen(XiaoYuanKaShuZu[0].YuE) == 3766);
    SheZhiShuRu("40.00\n");
    XiaoFei();
    JianChaJieGuo("余额不足时消费失败且余额不变", JinEZhuanFen(XiaoYuanKaShuZu[0].YuE) == 3766);
    SheZhiShuRu("37.66\n");
    XiaoFei();
    JianChaJieGuo("可以恰好消费全部余额", XiaoYuanKaShuZu[0].YuE == 0.0);
    XiaoYuanKaShuZu[0].ZhuangTai = KaGuaShi;
    SheZhiShuRu("1.00\n");
    ChongZhi();
    XiaoFei();
    JianChaJieGuo("挂失卡不能充值或消费", XiaoYuanKaShuZu[0].YuE == 0.0);
    DangQianYongHuBianHao = 6;
    ChongZhi();
    XiaoFei();
    JianChaJieGuo("未开卡不能充值或消费", XiaoYuanKaShuLiang == 2 && XiaoYuanKaShuZu[0].YuE == 0.0);
    ChongZhiCeShiShuJu();
    DangQianYongHuBianHao = 4;
    XiaoYuanKaShuZu[0].YuE = 9999.99;
    SheZhiShuRu("0.01\n");
    ChongZhi();
    JianChaJieGuo("余额允许达到10000元上限", JinEZhuanFen(XiaoYuanKaShuZu[0].YuE) == 1000000L);
    SheZhiShuRu("0.01\n");
    ChongZhi();
    JianChaJieGuo("超过余额上限的充值被拒绝", JinEZhuanFen(XiaoYuanKaShuZu[0].YuE) == 1000000L);
    ChongZhiCeShiShuJu();
    DangQianYongHuBianHao = 4;
    SheZhiShuRu("0\n-1\n1.234\nabc\n1.00\n");
    ChongZhi();
    JianChaJieGuo("零负数多位小数和非数字被拒绝后可重输", XiaoYuanKaShuZu[0].YuE == 1.0);
    JianChaJieGuo("金额解析支持最小金额与两位小数",
                JieXiJinE("0.01", &FenShu) && FenShu == 1);
}

void CeShiDengLuQuanXian(void)
{
    CeShiFenZu = "登录与权限";
    ChongZhiCeShiShuJu();
    DangQianYongHuBianHao = 0;
    SheZhiShuRu("alice\nwrong\n");
    DengLuZhangHao();
    JianChaJieGuo("密码错误且输入结束时未登录", DangQianYongHuBianHao == 0 && ShuRuYiGuanBi == 1);
    ChongZhiCeShiShuJu();
    DangQianYongHuBianHao = 0;
    XiaoYuanKaShuZu[0].YuE = 10.0;
    SheZhiShuRu("absent\nalice\nwrong\n123456\n3\n1.00\n0\n");
    DengLuZhangHao();
    JianChaJieGuo("账号重输和密码重输后可登录并消费", XiaoYuanKaShuZu[0].YuE == 9.0 &&
                DangQianYongHuBianHao == 0 && ShuRuYiGuanBi == 0);
    ChongZhiCeShiShuJu();
    DangQianYongHuBianHao = 0;
    SheZhiShuRu("clerk\n123456\n3\nC0001\n0\n");
    DengLuZhangHao();
    JianChaJieGuo("业务员登录进入业务菜单完成挂失", XiaoYuanKaShuZu[0].ZhuangTai == KaGuaShi);
    ChongZhiCeShiShuJu();
    DangQianYongHuBianHao = 0;
    SheZhiShuRu("admin\n123456\n7\nalice\n2\nNew Name\n0\n");
    DengLuZhangHao();
    JianChaJieGuo("管理员登录进入管理菜单修改资料",
                strcmp(YongHuShuZu[3].XingMing, "New Name") == 0);
    ChongZhiCeShiShuJu();
    DangQianYongHuBianHao = 3;
    SheZhiShuRu("plain\n");
    ShanChuYongHu();
    JianChaJieGuo("业务员不能删除用户", YongHuShuLiang == 6);
    DangQianYongHuBianHao = 4;
    ShanChuYongHu();
    JianChaJieGuo("普通用户不能删除用户", YongHuShuLiang == 6);
    SheZhiShuRu("alice\n2\nChanged\n");
    XiuGaiYongHuZiLiao();
    JianChaJieGuo("普通用户不能调用管理员资料修改", strcmp(YongHuShuZu[3].XingMing, "alice") == 0);
    ChongZhiCeShiShuJu();
    DangQianYongHuBianHao = 4;
    SheZhiShuRu("123456\nnewpass\nnewpass\n");
    XiuGaiMiMa();
    JianChaJieGuo("本人输入正确原密码后可以修改密码",
                strcmp(YongHuShuZu[3].MiMa, "newpass") == 0);
    SheZhiShuRu("wrong\n");
    XiuGaiMiMa();
    JianChaJieGuo("原密码错误时不能修改密码", strcmp(YongHuShuZu[3].MiMa, "newpass") == 0);
}

void CeShiRongLiang(void)
{
    CeShiFenZu = "数组容量";
    ChongZhiCeShiShuJu();
    YongHuShuLiang = ZuiDaYongHuShu;
    ChuangJianYongHu();
    ZhuCeYongHu();
    JianChaJieGuo("用户数组满时创建与注册均被拒绝", YongHuShuLiang == ZuiDaYongHuShu);
    ChongZhiCeShiShuJu();
    XiaoYuanKaShuLiang = ZuiDaXiaoYuanKaShu;
    KaiTongXiaoYuanKa();
    JianChaJieGuo("校园卡数组满时拒绝开卡", XiaoYuanKaShuLiang == ZuiDaXiaoYuanKaShu);
}

void CeShiWenJian(void)
{
    FILE *WenJianZhiZhen;
    CeShiFenZu = "文件保存与校验";
    ChongZhiCeShiShuJu();
    JianChaJieGuo("数据保存成功", BaoCunShuJu() == 1);
    YongHuShuLiang = 0;
    XiaoYuanKaShuLiang = 0;
    JianChaJieGuo("重新读取恢复用户数量和卡数量",
                JiaZaiShuJu() == 1 && YongHuShuLiang == 6 && XiaoYuanKaShuLiang == 2);
    JianChaJieGuo("恢复后的账号卡号与余额正确", strcmp(YongHuShuZu[3].ZhangHao, "alice") == 0 &&
                strcmp(XiaoYuanKaShuZu[0].KaHao, "C0001") == 0 && XiaoYuanKaShuZu[0].YuE == 0.0);
    ChongZhiCeShiShuJu();
    FuZhiZiFuChuan(YongHuShuZu[4].ZhangHao, YongHuShuZu[3].ZhangHao, ZiFuChuanChangDu);
    BaoCunShuJu();
    JianChaJieGuo("文件中的重复账号被拒绝载入", JiaZaiShuJu() == -1);
    ChongZhiCeShiShuJu();
    YongHuShuZu[4].BianHao = YongHuShuZu[3].BianHao;
    XiaoYuanKaShuLiang = 0;
    BaoCunShuJu();
    JianChaJieGuo("文件中的重复用户编号被拒绝载入", JiaZaiShuJu() == -1);
    ChongZhiCeShiShuJu();
    FuZhiZiFuChuan(XiaoYuanKaShuZu[1].KaHao, XiaoYuanKaShuZu[0].KaHao, KaHaoChangDu);
    BaoCunShuJu();
    JianChaJieGuo("文件中的重复卡号被拒绝载入", JiaZaiShuJu() == -1);
    ChongZhiCeShiShuJu();
    XiaoYuanKaShuZu[1].YongHuBianHao = XiaoYuanKaShuZu[0].YongHuBianHao;
    BaoCunShuJu();
    JianChaJieGuo("文件中的同一用户多张卡被拒绝载入", JiaZaiShuJu() == -1);
    ChongZhiCeShiShuJu();
    XiaoYuanKaShuZu[0].YongHuBianHao = 999;
    BaoCunShuJu();
    JianChaJieGuo("文件中不存在持卡用户的卡被拒绝载入", JiaZaiShuJu() == -1);
    WenJianZhiZhen = fopen(ShuJuWenJian, "wb");
    if (WenJianZhiZhen != NULL) {
        fputs("bad", WenJianZhiZhen);
        fclose(WenJianZhiZhen);
    }
    JianChaJieGuo("截断的数据文件被拒绝载入", JiaZaiShuJu() == -1);
    remove(ShuJuWenJian);
    JianChaJieGuo("文件不存在时返回首次运行标志", JiaZaiShuJu() == 0);
}

int main(void)
{
    CeShiBaoGao = fopen("test_results.txt", "w");
    if (CeShiBaoGao == NULL) {
        printf("无法创建测试结果文件。\n");
        return 1;
    }
    CeShiFenZu = "测试准备";
    JianChaJieGuo("可以创建输入文件并重定向标准输入", SheZhiShuRu("0\n"));
    if (ShuRuYiGuanBi) {
        fclose(CeShiBaoGao);
        return 1;
    }
    CeShiYongHu();
    CeShiShanChu();
    CeShiXiaoYuanKa();
    CeShiYuE();
    CeShiDengLuQuanXian();
    CeShiRongLiang();
    CeShiWenJian();
    fprintf(CeShiBaoGao, "TOTAL %d PASS %d FAIL %d\n", CeShiZongShu, TongGuoShu, CeShiZongShu - TongGuoShu);
    fclose(CeShiBaoGao);
    printf("\nTOTAL %d PASS %d FAIL %d\n", CeShiZongShu, TongGuoShu, CeShiZongShu - TongGuoShu);
    if (CeShiZongShu != TongGuoShu) {
        return 1;
    }
    return 0;
}
