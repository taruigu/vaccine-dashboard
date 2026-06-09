# -*- coding: utf-8 -*-
"""
疫苗預約 / 登記系統 — 虛擬資料產生腳本
依《疫苗預約.docx》資料庫表結構產生模擬資料，輸出為 data/dataset.json。
全部資料採用繁體中文與臺灣地區地名 / 用語。
"""
import json
import os
import random
from datetime import datetime, timedelta, date

random.seed(20260609)

OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
os.makedirs(OUT_DIR, exist_ok=True)

NOW = datetime(2026, 6, 9, 14, 0, 0)


def dt(d):
    return d.strftime("%Y-%m-%d %H:%M:%S")


def ds(d):
    return d.strftime("%Y-%m-%d")


def rand_dt(start, end):
    delta = end - start
    sec = random.randint(0, int(delta.total_seconds()))
    return start + timedelta(seconds=sec)


# ---------------------------------------------------------------------------
# 臺灣縣市 / 行政區
# ---------------------------------------------------------------------------
TW_REGIONS = [
    ("臺灣省", "臺北市", "大安區"), ("臺灣省", "臺北市", "信義區"),
    ("臺灣省", "臺北市", "中正區"), ("臺灣省", "臺北市", "士林區"),
    ("臺灣省", "新北市", "板橋區"), ("臺灣省", "新北市", "新莊區"),
    ("臺灣省", "新北市", "中和區"), ("臺灣省", "新北市", "新店區"),
    ("臺灣省", "桃園市", "桃園區"), ("臺灣省", "桃園市", "中壢區"),
    ("臺灣省", "臺中市", "西屯區"), ("臺灣省", "臺中市", "北屯區"),
    ("臺灣省", "臺中市", "豐原區"), ("臺灣省", "臺南市", "東區"),
    ("臺灣省", "臺南市", "永康區"), ("臺灣省", "高雄市", "苓雅區"),
    ("臺灣省", "高雄市", "三民區"), ("臺灣省", "高雄市", "鳳山區"),
    ("臺灣省", "新竹市", "東區"), ("臺灣省", "基隆市", "仁愛區"),
    ("臺灣省", "嘉義市", "西區"), ("臺灣省", "彰化縣", "彰化市"),
]

STREETS = ["中山路", "中正路", "民生東路", "忠孝東路", "仁愛路", "信義路",
           "和平東路", "復興南路", "敦化北路", "建國北路", "民權西路", "市府路"]

# ---------------------------------------------------------------------------
# 姓名（繁體）
# ---------------------------------------------------------------------------
SURNAMES = list("陳林黃張李王吳劉蔡楊許鄭謝郭洪曾邱廖賴周葉蘇莊呂江何蕭羅高潘簡")
GIVEN_1 = list("家志俊建文淑美雅怡欣宇承柏宥詩品冠彥心彤婷婉冠宗昱睿軒翰")
GIVEN_2 = list("豪傑華強明慧君玲珍芳如萱琪庭安寧澤翔恩睿廷瑜霖樺榕薇蓁")
NATIONS = ["漢族", "漢族", "漢族", "漢族", "阿美族", "排灣族", "泰雅族", "布農族", "客家"]


def make_name():
    s = random.choice(SURNAMES)
    if random.random() < 0.7:
        return s + random.choice(GIVEN_1) + random.choice(GIVEN_2)
    return s + random.choice(GIVEN_2)


def make_id_card(gender):
    # 臺灣身分證格式：1 英文字母 + 9 數字，第 1 碼數字代表性別（1 男 / 2 女）
    letter = random.choice("ABCDEFGHJKLMNPQRSTUVXYWZIO")
    g = "1" if gender == 1 else "2"
    rest = "".join(str(random.randint(0, 9)) for _ in range(8))
    return f"{letter}{g}{rest}"


def make_phone():
    return "09" + "".join(str(random.randint(0, 9)) for _ in range(8))


# ===========================================================================
# 1. 疫苗分類表 vaccine_category
# ===========================================================================
categories = [
    ("兒童疫苗", "嬰幼兒常規接種之疫苗"),
    ("成人疫苗", "成人補接種與加強劑疫苗"),
    ("新冠疫苗", "COVID-19 相關疫苗"),
    ("HPV疫苗", "人類乳突病毒疫苗"),
    ("流感疫苗", "季節性流行性感冒疫苗"),
    ("狂犬病疫苗", "暴露前 / 暴露後狂犬病疫苗"),
    ("肺炎鏈球菌疫苗", "肺炎鏈球菌相關疫苗"),
    ("B型肝炎疫苗", "B 型肝炎預防疫苗"),
]
vaccine_category = []
for i, (name, desc) in enumerate(categories, start=1):
    vaccine_category.append({
        "category_id": i,
        "category_name": name,
        "category_desc": desc,
        "sort_num": i,
        "create_time": dt(datetime(2023, 1, 1)),
    })

# ===========================================================================
# 2. 疫苗資訊主表 vaccine_info
# ===========================================================================
MANUF = ["國光生技", "高端疫苗", "賽諾菲", "葛蘭素史克(GSK)", "默沙東(MSD)",
         "輝瑞(Pfizer)", "莫德納(Moderna)", "台灣東洋", "賽諾菲巴斯德", "Novavax"]

# (分類id, 全稱, 簡稱, 規格, 總劑次, 適用人群, 收費類型 0免費1自費2部分補貼, 單價)
vaccines_def = [
    (1, "五合一疫苗(DTaP-IPV-Hib)", "五合一", "0.5ml/劑", 4, "嬰幼兒", 0, 0),
    (1, "卡介苗(BCG)", "卡介苗", "0.1ml/劑", 1, "新生兒", 0, 0),
    (1, "麻疹腮腺炎德國麻疹混合疫苗(MMR)", "MMR", "0.5ml/劑", 2, "幼兒", 0, 0),
    (1, "水痘疫苗", "水痘", "0.5ml/劑", 2, "幼兒", 0, 0),
    (1, "日本腦炎疫苗", "日本腦炎", "0.5ml/劑", 2, "幼兒", 0, 0),
    (1, "A型肝炎疫苗", "A肝", "0.5ml/劑", 2, "幼兒及成人", 2, 1200),
    (2, "破傷風白喉非細胞性百日咳疫苗(Tdap)", "Tdap", "0.5ml/劑", 1, "成人", 2, 900),
    (2, "帶狀疱疹疫苗", "帶狀疱疹", "0.5ml/劑", 2, "50歲以上成人", 1, 8000),
    (3, "莫德納COVID-19疫苗", "莫德納", "0.5ml/劑", 3, "6個月以上", 0, 0),
    (3, "輝瑞BNT疫苗", "BNT", "0.3ml/劑", 3, "6個月以上", 0, 0),
    (3, "高端COVID-19疫苗", "高端", "0.5ml/劑", 2, "成人", 0, 0),
    (3, "Novavax疫苗", "Novavax", "0.5ml/劑", 2, "12歲以上", 0, 0),
    (4, "二價HPV疫苗", "二價HPV", "0.5ml/劑", 2, "9歲以上女性", 0, 0),
    (4, "四價HPV疫苗", "四價HPV", "0.5ml/劑", 3, "9歲以上男女", 1, 3500),
    (4, "九價HPV疫苗", "九價HPV", "0.5ml/劑", 3, "9歲以上男女", 1, 6000),
    (5, "四價流感疫苗(賽諾菲)", "賽諾菲流感", "0.5ml/劑", 1, "6個月以上", 0, 0),
    (5, "四價流感疫苗(國光)", "國光流感", "0.5ml/劑", 1, "6個月以上", 0, 0),
    (5, "細胞培養流感疫苗", "細胞流感", "0.5ml/劑", 1, "成人", 1, 800),
    (6, "人用狂犬病疫苗", "狂犬病", "0.5ml/劑", 4, "暴露者及高風險族群", 2, 1500),
    (7, "13價肺炎鏈球菌疫苗", "13價肺炎", "0.5ml/劑", 4, "嬰幼兒及長者", 0, 0),
    (7, "23價肺炎鏈球菌疫苗", "23價肺炎", "0.5ml/劑", 1, "65歲以上長者", 0, 0),
    (8, "B型肝炎疫苗(嬰兒)", "B肝嬰兒", "0.5ml/劑", 3, "新生兒", 0, 0),
    (8, "B型肝炎疫苗(成人)", "B肝成人", "1.0ml/劑", 3, "成人", 2, 600),
]
vaccine_info = []
for i, (cid, name, short, spec, total, crowd, charge, price) in enumerate(vaccines_def, start=1):
    vaccine_info.append({
        "vaccine_id": i,
        "category_id": cid,
        "vaccine_name": name,
        "vaccine_short": short,
        "spec": spec,
        "manufacturer": random.choice(MANUF),
        "valid_period": "24個月",
        "total_dose": total,
        "interval_rule": "第1-2劑間隔28天，後續劑次間隔依接種指引" if total > 1 else "單劑接種",
        "crowd": crowd,
        "contraindication": "對疫苗成分過敏者、急性發燒患者暫緩接種",
        "price": price,
        "charge_type": charge,
        "status": 1,
        "create_time": dt(datetime(2023, 1, 5)),
        "update_time": dt(datetime(2025, 12, 1)),
    })

# ===========================================================================
# 3. 接種點位表 vaccination_site
# ===========================================================================
SITE_SUFFIX = ["衛生所", "區衛生所", "聯合醫院", "醫療社團法人診所", "疫苗接種站", "區健康服務中心"]
vaccination_site = []
chosen_regions = random.sample(TW_REGIONS, 14)
for i, (prov, city, dist) in enumerate(chosen_regions, start=1):
    suffix = random.choice(SITE_SUFFIX)
    name = f"{city}{dist}{suffix}"
    vaccination_site.append({
        "site_id": i,
        "site_name": name,
        "province": prov,
        "city": city,
        "district": dist,
        "address": f"{city}{dist}{random.choice(STREETS)}{random.randint(1,300)}號",
        "contact_phone": "0" + str(random.choice([2, 3, 4, 7])) + "-" + str(random.randint(20000000, 89999999)),
        "business_hours": "週一至週五 08:00-17:00；週六 08:00-12:00",
        "max_daily": random.choice([150, 200, 250, 300, 400]),
        "status": 1,
        "create_time": dt(datetime(2023, 2, 1)),
    })

# ===========================================================================
# 4. 工作人員表 staff
# ===========================================================================
JOB_TYPES = {1: "接種醫師", 2: "護理師", 3: "前臺人員", 4: "管理員"}
staff = []
sid = 1
for site in vaccination_site:
    # 每點位 4~6 名人員
    n = random.randint(4, 6)
    job_pool = [1, 1, 2, 2, 2, 3, 3, 4]
    for _ in range(n):
        jt = random.choice(job_pool)
        staff.append({
            "staff_id": sid,
            "site_id": site["site_id"],
            "real_name": make_name(),
            "job_type": jt,
            "job_type_name": JOB_TYPES[jt],
            "phone": make_phone(),
            "account": f"staff{sid:04d}",
            "password": "******（加密儲存）",
            "status": 1 if random.random() > 0.05 else 0,
            "create_time": dt(rand_dt(datetime(2023, 2, 1), datetime(2024, 6, 1))),
        })
        sid += 1
# 接種人員清單（醫師 / 護理師）
vacc_staff_ids = [s["staff_id"] for s in staff if s["job_type"] in (1, 2) and s["status"] == 1]
front_staff_ids = [s["staff_id"] for s in staff if s["job_type"] in (3, 4) and s["status"] == 1]

# ===========================================================================
# 5. 使用者基礎資訊表 user_base + 6. 使用者健康史表 user_health
# ===========================================================================
USER_COUNT = 1800
USER_TYPE = {1: "一般居民", 2: "兒童", 3: "特殊人群"}
ALLERGY = ["", "", "", "對蛋白質過敏", "對 neomycin 過敏", "曾對疫苗成分過敏", "對乳膠過敏"]
DISEASE = ["", "", "", "高血壓", "第二型糖尿病", "氣喘", "心臟疾病", "慢性腎臟病"]
SYMPTOM = ["", "", "", "近期輕微咳嗽", "睡眠不足", "輕微鼻塞", "無明顯不適"]

user_base = []
user_health = []
for uid in range(1, USER_COUNT + 1):
    gender = random.choice([0, 1, 1, 0])  # 0女1男
    # 年齡分布：兒童多、成人多、部分長者
    r = random.random()
    if r < 0.22:
        age = random.randint(0, 3)
    elif r < 0.40:
        age = random.randint(4, 18)
    elif r < 0.82:
        age = random.randint(19, 60)
    else:
        age = random.randint(61, 92)
    birth = date(2026 - age, random.randint(1, 12), random.randint(1, 28))
    if age <= 12:
        utype = 2
    elif age >= 61 or random.random() < 0.12:
        utype = 3
    else:
        utype = 1
    prov, city, dist = random.choice(TW_REGIONS)
    reg_time = rand_dt(datetime(2025, 6, 9), NOW)
    user_base.append({
        "user_id": uid,
        "id_card": make_id_card(gender),
        "real_name": make_name(),
        "gender": gender,
        "gender_name": "男" if gender == 1 else "女",
        "birth_date": ds(birth),
        "age": age,
        "phone": make_phone(),
        "nation": random.choice(NATIONS),
        "province": prov,
        "city": city,
        "district": dist,
        "detail_addr": f"{city}{dist}{random.choice(STREETS)}{random.randint(1,500)}號",
        "user_type": utype,
        "user_type_name": USER_TYPE[utype],
        "emergency_contact": make_name(),
        "emergency_phone": make_phone(),
        "register_time": dt(reg_time),
        "register_site": random.choice(vaccination_site)["site_id"],
        "status": 1 if random.random() > 0.02 else 0,
    })
    preg = 0
    if gender == 0 and 18 <= age <= 45:
        preg = random.choice([0, 0, 0, 1, 2])
    user_health.append({
        "health_id": uid,
        "user_id": uid,
        "allergy_history": random.choice(ALLERGY),
        "disease_history": random.choice(DISEASE),
        "recent_symptom": random.choice(SYMPTOM),
        "pregnancy_status": preg if gender == 0 else None,
        "remark": "",
        "update_time": dt(reg_time + timedelta(days=random.randint(0, 30))),
    })

# ===========================================================================
# 7. 疫苗預約紀錄表 vaccine_reservation
# ===========================================================================
TIME_SLOTS = ["上午 08:00-10:00", "上午 10:00-12:00", "下午 13:30-15:30", "下午 15:30-17:00"]
RESERVE_CHANNEL = {1: "線上程式", 2: "線下窗口", 3: "電話"}
RESERVE_STATUS = {0: "待接種", 1: "已完成接種", 2: "取消預約", 3: "逾期作廢"}
CANCEL_REASON = ["臨時有事", "身體不適", "改約其他時段", "已於他處接種", "交通因素"]

RESERVE_COUNT = 5000
vaccine_reservation = []
for rid in range(1, RESERVE_COUNT + 1):
    user = random.choice(user_base)
    vac = random.choice(vaccine_info)
    site_id = random.choice(vaccination_site)["site_id"]
    reserve_dt = rand_dt(datetime(2025, 6, 9), NOW)
    channel = random.choices([1, 2, 3], weights=[55, 35, 10])[0]
    # 狀態分布：已完成多、部分待接種、少量取消 / 逾期
    status = random.choices([0, 1, 2, 3], weights=[12, 70, 11, 7])[0]
    vaccine_reservation.append({
        "reserve_id": rid,
        "user_id": user["user_id"],
        "vaccine_id": vac["vaccine_id"],
        "site_id": site_id,
        "reserve_date": ds(reserve_dt),
        "reserve_time_slot": random.choice(TIME_SLOTS),
        "reserve_channel": channel,
        "reserve_channel_name": RESERVE_CHANNEL[channel],
        "reserve_staff": (random.choice(front_staff_ids) if front_staff_ids else None) if channel != 1 else None,
        "reserve_status": status,
        "reserve_status_name": RESERVE_STATUS[status],
        "cancel_reason": random.choice(CANCEL_REASON) if status == 2 else "",
        "create_time": dt(reserve_dt - timedelta(days=random.randint(1, 14))),
        "update_time": dt(reserve_dt),
    })

# ===========================================================================
# 8. 實際接種紀錄表 vaccination_record（由已完成預約衍生）
# ===========================================================================
ADVERSE = ["", "", "", "", "", "接種部位紅腫", "輕微發燒", "倦怠 / 肌肉痠痛", "頭痛", "局部疼痛"]
REVIEW_FAIL_REASON = ["當日發燒", "急性疾病發作", "近期接種其他疫苗", "對疫苗成分過敏", "孕期暫緩"]

vaccination_record = []
recid = 1
review_fail_log = []  # 用於不符合接種統計
for res in vaccine_reservation:
    if res["reserve_status"] != 1:
        # 少量無預約直接接種於後面補
        continue
    vac = vaccine_info[res["vaccine_id"] - 1]
    dose_num = random.randint(1, max(1, vac["total_dose"]))
    actual_time = datetime.strptime(res["reserve_date"], "%Y-%m-%d") + timedelta(
        hours=random.randint(8, 16), minutes=random.choice([0, 15, 30, 45]))
    review = random.choices([1, 0], weights=[94, 6])[0]
    if review == 0:
        review_fail_log.append(random.choice(REVIEW_FAIL_REASON))
    vacc_time = actual_time
    next_time = None
    if dose_num < vac["total_dose"]:
        next_time = ds(actual_time.date() + timedelta(days=random.choice([28, 30, 60, 90, 180])))
    vaccination_record.append({
        "record_id": recid,
        "user_id": res["user_id"],
        "reserve_id": res["reserve_id"],
        "vaccine_id": res["vaccine_id"],
        "site_id": res["site_id"],
        "dose_num": dose_num,
        "actual_vacc_time": dt(vacc_time),
        "batch_no": f"BN{random.randint(2024,2026)}{random.randint(1000,9999)}",
        "production_date": ds(vacc_time.date() - timedelta(days=random.randint(60, 300))),
        "vacc_staff": random.choice(vacc_staff_ids) if vacc_staff_ids else None,
        "doctor_review": review,
        "doctor_review_name": "符合" if review == 1 else "不符合接種",
        "adverse_reaction": random.choice(ADVERSE) if review == 1 else "",
        "next_vacc_time": next_time,
        "remark": "",
        "create_time": dt(vacc_time),
    })
    recid += 1

# 補充少量無預約之臨櫃接種
for _ in range(300):
    user = random.choice(user_base)
    vac = random.choice(vaccine_info)
    site_id = random.choice(vaccination_site)["site_id"]
    vacc_time = rand_dt(datetime(2025, 6, 9), NOW)
    dose_num = random.randint(1, max(1, vac["total_dose"]))
    review = random.choices([1, 0], weights=[94, 6])[0]
    if review == 0:
        review_fail_log.append(random.choice(REVIEW_FAIL_REASON))
    vaccination_record.append({
        "record_id": recid,
        "user_id": user["user_id"],
        "reserve_id": None,
        "vaccine_id": vac["vaccine_id"],
        "site_id": site_id,
        "dose_num": dose_num,
        "actual_vacc_time": dt(vacc_time),
        "batch_no": f"BN{random.randint(2024,2026)}{random.randint(1000,9999)}",
        "production_date": ds(vacc_time.date() - timedelta(days=random.randint(60, 300))),
        "vacc_staff": random.choice(vacc_staff_ids) if vacc_staff_ids else None,
        "doctor_review": review,
        "doctor_review_name": "符合" if review == 1 else "不符合接種",
        "adverse_reaction": random.choice(ADVERSE) if review == 1 else "",
        "next_vacc_time": None,
        "remark": "臨櫃直接接種（無預約）",
        "create_time": dt(vacc_time),
    })
    recid += 1

# ===========================================================================
# 9. 使用者接種計畫表 user_vaccine_plan
# ===========================================================================
PLAN_STATUS = {0: "待執行", 1: "已完成", 2: "已放棄", 3: "逾期"}
SOURCE = {1: "系統自動生成", 2: "人工添加"}
user_vaccine_plan = []
pid = 1
for rec in vaccination_record:
    if rec["next_vacc_time"]:
        nd = datetime.strptime(rec["next_vacc_time"], "%Y-%m-%d")
        if nd < NOW:
            status = random.choices([1, 3, 2], weights=[70, 20, 10])[0]
        else:
            status = 0
        remind = random.choices([0, 1], weights=[30, 70])[0]
        user_vaccine_plan.append({
            "plan_id": pid,
            "user_id": rec["user_id"],
            "vaccine_id": rec["vaccine_id"],
            "plan_dose": rec["dose_num"] + 1,
            "plan_date": rec["next_vacc_time"],
            "plan_status": status,
            "plan_status_name": PLAN_STATUS[status],
            "source": 1,
            "source_name": SOURCE[1],
            "remind_flag": remind,
            "create_time": rec["create_time"],
        })
        pid += 1
        if pid > 2500:
            break
# 補充人工新增計畫
while pid <= 2600:
    user = random.choice(user_base)
    vac = random.choice(vaccine_info)
    plan_date = rand_dt(NOW, NOW + timedelta(days=120))
    status = 0
    user_vaccine_plan.append({
        "plan_id": pid,
        "user_id": user["user_id"],
        "vaccine_id": vac["vaccine_id"],
        "plan_dose": 1,
        "plan_date": ds(plan_date),
        "plan_status": status,
        "plan_status_name": PLAN_STATUS[status],
        "source": 2,
        "source_name": SOURCE[2],
        "remind_flag": random.choice([0, 1]),
        "create_time": dt(NOW - timedelta(days=random.randint(1, 30))),
    })
    pid += 1

# ===========================================================================
# 10. 疫苗庫存表 vaccine_stock
# ===========================================================================
vaccine_stock = []
stid = 1
for site in vaccination_site:
    for vac in random.sample(vaccine_info, random.randint(10, 16)):
        warning = random.choice([10, 20, 30])
        stock = random.choices(
            [random.randint(0, warning), random.randint(warning, 80), random.randint(80, 600)],
            weights=[15, 25, 60])[0]
        in_time = rand_dt(datetime(2025, 9, 1), NOW)
        expire = in_time.date() + timedelta(days=random.choice([60, 120, 200, 365, 500]))
        vaccine_stock.append({
            "stock_id": stid,
            "site_id": site["site_id"],
            "vaccine_id": vac["vaccine_id"],
            "batch_no": f"BN{random.randint(2024,2026)}{random.randint(1000,9999)}",
            "stock_num": stock,
            "in_stock_time": ds(in_time.date()),
            "expire_time": ds(expire),
            "warning_num": warning,
        })
        stid += 1

# ===========================================================================
# 11. 操作日誌表 system_log
# ===========================================================================
OPERATE_TYPES = ["新增檔案", "預約登記", "接種執行", "修改資訊", "庫存入庫", "庫存出庫",
                 "取消預約", "計畫提醒推送", "報表匯出", "登入系統"]
system_log = []
for lid in range(1, 501):
    op_type = random.choice([1, 2])
    if op_type == 1:
        op_id = random.choice([s["staff_id"] for s in staff])
        op_name = "工作人員"
    else:
        op_id = random.choice(user_base)["user_id"]
        op_name = "普通使用者"
    system_log.append({
        "log_id": lid,
        "operator_id": op_id,
        "operator_type": op_type,
        "operator_type_name": op_name,
        "operate_type": random.choice(OPERATE_TYPES),
        "content": "系統操作紀錄（合規稽核留痕）",
        "ip_addr": f"{random.randint(1,223)}.{random.randint(0,255)}.{random.randint(0,255)}.{random.randint(1,254)}",
        "operate_time": dt(rand_dt(datetime(2026, 1, 1), NOW)),
    })

# ===========================================================================
# 彙整輸出
# ===========================================================================
dataset = {
    "meta": {
        "generated_at": dt(NOW),
        "description": "疫苗預約 / 登記系統模擬資料集（繁體中文・臺灣）",
        "source": "依《疫苗預約.docx》資料庫表結構產生",
    },
    "dict": {
        "user_type": USER_TYPE,
        "reserve_status": RESERVE_STATUS,
        "reserve_channel": RESERVE_CHANNEL,
        "plan_status": PLAN_STATUS,
        "job_type": JOB_TYPES,
    },
    "vaccine_category": vaccine_category,
    "vaccine_info": vaccine_info,
    "vaccination_site": vaccination_site,
    "staff": staff,
    "user_base": user_base,
    "user_health": user_health,
    "vaccine_reservation": vaccine_reservation,
    "vaccination_record": vaccination_record,
    "user_vaccine_plan": user_vaccine_plan,
    "vaccine_stock": vaccine_stock,
    "system_log": system_log,
    "review_fail_log": review_fail_log,
}

out_path = os.path.join(OUT_DIR, "dataset.json")
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(dataset, f, ensure_ascii=False, separators=(",", ":"))

# 同步輸出 JS 包裝檔，方便以 file:// 直接開啟網頁（避免本地 fetch 限制）
js_path = os.path.join(OUT_DIR, "dataset.js")
with open(js_path, "w", encoding="utf-8") as f:
    f.write("window.__VACCINE_DATA__ = ")
    json.dump(dataset, f, ensure_ascii=False, separators=(",", ":"))
    f.write(";")

print("資料產生完成 ->", out_path)
print("JS 包裝檔 ->", js_path)
for k, v in dataset.items():
    if isinstance(v, list):
        print(f"  {k}: {len(v)} 筆")
