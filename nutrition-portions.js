// ============================================================
// DAVID COACHING — Khẩu phần quen thuộc (gram)
// ============================================================
// SINH TỰ ĐỘNG bởi scripts/usda/build-micros.mjs từ scripts/usda/portion-map.json.
// source USDA: gram lấy từ food_portion của USDA SR Legacy. grams null: khẩu phần kiểu Việt chờ
// David điền. approved false: học viên chưa thấy khẩu phần này.

export const PORTIONS = Object.freeze([
  {
    "id": "trung-ga-nguyen-qua--1-qua-to",
    "food": "Trứng gà nguyên quả",
    "label": "1 quả to",
    "note": "",
    "approved": true,
    "grams": 50,
    "source": {
      "db": "USDA",
      "fdcId": 171287,
      "measure": "1 large"
    }
  },
  {
    "id": "trung-ga-nguyen-qua--1-qua-vua",
    "food": "Trứng gà nguyên quả",
    "label": "1 quả vừa",
    "note": "",
    "approved": true,
    "grams": 44,
    "source": {
      "db": "USDA",
      "fdcId": 171287,
      "measure": "1 medium"
    }
  },
  {
    "id": "long-trang-trung--long-trang-1-qua-to",
    "food": "Lòng trắng trứng",
    "label": "Lòng trắng 1 quả to",
    "note": "",
    "approved": true,
    "grams": 33,
    "source": {
      "db": "USDA",
      "fdcId": 172183,
      "measure": "1 large"
    }
  },
  {
    "id": "chuoi--1-qua-vua",
    "food": "Chuối",
    "label": "1 quả vừa",
    "note": "USDA: chuối dài 18–20 cm.",
    "approved": true,
    "grams": 118,
    "source": {
      "db": "USDA",
      "fdcId": 173944,
      "measure": "1 medium (7\" to 7-7/8\" long)"
    }
  },
  {
    "id": "chuoi--1-qua-nho",
    "food": "Chuối",
    "label": "1 quả nhỏ",
    "note": "USDA: chuối dài 15–17 cm.",
    "approved": true,
    "grams": 101,
    "source": {
      "db": "USDA",
      "fdcId": 173944,
      "measure": "1 small (6\" to 6-7/8\" long)"
    }
  },
  {
    "id": "tao--1-qua-vua",
    "food": "Táo",
    "label": "1 quả vừa",
    "note": "USDA: đường kính 7,5 cm.",
    "approved": true,
    "grams": 182,
    "source": {
      "db": "USDA",
      "fdcId": 171688,
      "measure": "1 medium (3\" dia)"
    }
  },
  {
    "id": "cam--1-qua-vua",
    "food": "Cam",
    "label": "1 quả vừa",
    "note": "USDA: đường kính 6,7 cm, phần ăn được.",
    "approved": true,
    "grams": 131,
    "source": {
      "db": "USDA",
      "fdcId": 169097,
      "measure": "1 fruit (2-5/8\" dia)"
    }
  },
  {
    "id": "oi--1-qua-nho",
    "food": "Ổi",
    "label": "1 quả nhỏ",
    "note": "USDA: ổi Mỹ nhỏ; ổi Việt Nam thường to hơn.",
    "approved": true,
    "grams": 55,
    "source": {
      "db": "USDA",
      "fdcId": 173044,
      "measure": "1 fruit, without refuse"
    }
  },
  {
    "id": "xoai-chin--1-qua-phan-an-duoc",
    "food": "Xoài chín",
    "label": "1 quả (phần ăn được)",
    "note": "",
    "approved": true,
    "grams": 336,
    "source": {
      "db": "USDA",
      "fdcId": 169910,
      "measure": "1 fruit without refuse"
    }
  },
  {
    "id": "banh-mi-trang--1-lat-banh-mi-sandwich",
    "food": "Bánh mì trắng",
    "label": "1 lát bánh mì sandwich",
    "note": "",
    "approved": true,
    "grams": 29,
    "source": {
      "db": "USDA",
      "fdcId": 174924,
      "measure": "1 slice"
    }
  },
  {
    "id": "banh-mi-nguyen-cam--1-lat",
    "food": "Bánh mì nguyên cám",
    "label": "1 lát",
    "note": "",
    "approved": true,
    "grams": 32,
    "source": {
      "db": "USDA",
      "fdcId": 172688,
      "measure": "1 slice"
    }
  },
  {
    "id": "khoai-lang-luoc--1-cu-vua",
    "food": "Khoai lang (luộc)",
    "label": "1 củ vừa",
    "note": "",
    "approved": true,
    "grams": 151,
    "source": {
      "db": "USDA",
      "fdcId": 168484,
      "measure": "1 medium"
    }
  },
  {
    "id": "khoai-tay-luoc--1-cu-vua",
    "food": "Khoai tây (luộc)",
    "label": "1 củ vừa",
    "note": "",
    "approved": true,
    "grams": 167,
    "source": {
      "db": "USDA",
      "fdcId": 170440,
      "measure": "1 medium (2-1/4\" to 3-1/4\" dia.)"
    }
  },
  {
    "id": "bap-ngot-luoc--1-trai-vua-phan-hat",
    "food": "Bắp ngọt (luộc)",
    "label": "1 trái vừa (phần hạt)",
    "note": "",
    "approved": true,
    "grams": 103,
    "source": {
      "db": "USDA",
      "fdcId": 169999,
      "measure": "1 ear medium (6-3/4\" to 7-1/2\" long)"
    }
  },
  {
    "id": "dau-an-oliu-dau-nanh--1-thia-canh",
    "food": "Dầu ăn (oliu, đậu nành)",
    "label": "1 thìa canh",
    "note": "",
    "approved": true,
    "grams": 13.5,
    "source": {
      "db": "USDA",
      "fdcId": 171413,
      "measure": "1 tablespoon"
    }
  },
  {
    "id": "dau-an-oliu-dau-nanh--1-thia-ca-phe",
    "food": "Dầu ăn (oliu, đậu nành)",
    "label": "1 thìa cà phê",
    "note": "",
    "approved": true,
    "grams": 4.5,
    "source": {
      "db": "USDA",
      "fdcId": 171413,
      "measure": "1 tsp"
    }
  },
  {
    "id": "bo-dau-phong--2-thia-canh",
    "food": "Bơ đậu phộng",
    "label": "2 thìa canh",
    "note": "",
    "approved": true,
    "grams": 32,
    "source": {
      "db": "USDA",
      "fdcId": 172470,
      "measure": "2 tbsp"
    }
  },
  {
    "id": "me-vung--1-thia-canh",
    "food": "Mè (vừng)",
    "label": "1 thìa canh",
    "note": "",
    "approved": true,
    "grams": 9,
    "source": {
      "db": "USDA",
      "fdcId": 170150,
      "measure": "1 tbsp"
    }
  },
  {
    "id": "duong-trang--1-thia-ca-phe",
    "food": "Đường trắng",
    "label": "1 thìa cà phê",
    "note": "",
    "approved": true,
    "grams": 4.2,
    "source": {
      "db": "USDA",
      "fdcId": 169655,
      "measure": "1 tsp"
    }
  },
  {
    "id": "hanh-nhan--23-hat-28-g",
    "food": "Hạnh nhân",
    "label": "23 hạt (28 g)",
    "note": "",
    "approved": true,
    "grams": 28.35,
    "source": {
      "db": "USDA",
      "fdcId": 170567,
      "measure": "1 oz (23 whole kernels)"
    }
  },
  {
    "id": "sua-tuoi-khong-duong--1-coc-240-ml",
    "food": "Sữa tươi không đường",
    "label": "1 cốc 240 ml",
    "note": "",
    "approved": true,
    "grams": 244,
    "source": {
      "db": "USDA",
      "fdcId": 172217,
      "measure": "1 cup"
    }
  },
  {
    "id": "sua-dau-nanh-khong-duong--1-coc-240-ml",
    "food": "Sữa đậu nành không đường",
    "label": "1 cốc 240 ml",
    "note": "",
    "approved": true,
    "grams": 243,
    "source": {
      "db": "USDA",
      "fdcId": 172446,
      "measure": "1 cup"
    }
  },
  {
    "id": "sua-chua-hy-lap-khong-duong--1-hop-170-g",
    "food": "Sữa chua Hy Lạp không đường",
    "label": "1 hộp 170 g",
    "note": "",
    "approved": true,
    "grams": 170,
    "source": {
      "db": "USDA",
      "fdcId": 170894,
      "measure": "1 container"
    }
  },
  {
    "id": "pho-mai-cheddar--1-lat",
    "food": "Phô mai cheddar",
    "label": "1 lát",
    "note": "",
    "approved": true,
    "grams": 28,
    "source": {
      "db": "USDA",
      "fdcId": 173414,
      "measure": "1 slice (1 oz)"
    }
  },
  {
    "id": "cream-cheese--1-thia-canh",
    "food": "Cream cheese",
    "label": "1 thìa canh",
    "note": "",
    "approved": true,
    "grams": 14.5,
    "source": {
      "db": "USDA",
      "fdcId": 173418,
      "measure": "1 tbsp"
    }
  },
  {
    "id": "nuoc-cot-dua--1-thia-canh",
    "food": "Nước cốt dừa",
    "label": "1 thìa canh",
    "note": "",
    "approved": true,
    "grams": 15,
    "source": {
      "db": "USDA",
      "fdcId": 170172,
      "measure": "1 tbsp"
    }
  },
  {
    "id": "qua-bo--1-qua-phan-an-duoc",
    "food": "Quả bơ",
    "label": "1 quả (phần ăn được)",
    "note": "",
    "approved": true,
    "grams": 201,
    "source": {
      "db": "USDA",
      "fdcId": 171705,
      "measure": "1 avocado, NS as to Florida or California"
    }
  },
  {
    "id": "ca-chua--1-qua-vua",
    "food": "Cà chua",
    "label": "1 quả vừa",
    "note": "",
    "approved": true,
    "grams": 123,
    "source": {
      "db": "USDA",
      "fdcId": 170457,
      "measure": "1 medium whole (2-3/5\" dia)"
    }
  },
  {
    "id": "ca-rot--1-cu-vua",
    "food": "Cà rốt",
    "label": "1 củ vừa",
    "note": "",
    "approved": true,
    "grams": 61,
    "source": {
      "db": "USDA",
      "fdcId": 170393,
      "measure": "1 medium"
    }
  },
  {
    "id": "ca-ro-phi--1-mieng-phi-le",
    "food": "Cá rô phi",
    "label": "1 miếng phi lê",
    "note": "",
    "approved": true,
    "grams": 116,
    "source": {
      "db": "USDA",
      "fdcId": 175176,
      "measure": "1 fillet"
    }
  },
  {
    "id": "dau-bap--8-qua",
    "food": "Đậu bắp",
    "label": "8 quả",
    "note": "",
    "approved": true,
    "grams": 95,
    "source": {
      "db": "USDA",
      "fdcId": 169260,
      "measure": "8 pods (3\" long)"
    }
  },
  {
    "id": "com-trang-chin--1-chen-com",
    "food": "Cơm trắng (chín)",
    "label": "1 chén cơm",
    "note": "Chén vừa theo tháp dinh dưỡng (2 × 55 g). Chén đầy có thể nặng hơn.",
    "approved": true,
    "refs": [
      {
        "title": "Viện Dinh dưỡng Quốc gia: đơn vị ăn của tháp dinh dưỡng",
        "url": "https://viendinhduong.vn/vi/article/tin-tuc/huong-dan-su-dung-thap-dinh-duong-cho-nguoi-cao-tuoi-68baa5e00ca85001dd026ee2",
        "kind": "nhà nước"
      },
      {
        "title": "Khoa Dinh dưỡng ĐH Đông Á: đơn vị của tháp dinh dưỡng",
        "url": "https://dinhduong.donga.edu.vn/thong-tin-chi-tiet/huong-dan-su-dung-cac-don-vi-cua-thap-dinh-duong-de-uoc-luong-thuc-pham-22441",
        "kind": "đại học"
      },
      {
        "title": "Vinmec: ½ bát cơm ≈ 55 g",
        "url": "https://www.vinmec.com/vie/bai-viet/thap-dinh-duong-cho-tre-tu-6-11-tuoi-vi",
        "kind": "bệnh viện (nguồn phụ)"
      }
    ],
    "grams": 110,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "com-gao-lut-chin--1-chen-com",
    "food": "Cơm gạo lứt (chín)",
    "label": "1 chén cơm",
    "note": "David chốt 2026-11-03: cùng cỡ chén với cơm trắng; cơm gạo lứt nặng hơn khoảng 28% theo USDA (202 g so với 158 g mỗi cup).",
    "approved": true,
    "refs": [
      {
        "title": "Viện Dinh dưỡng Quốc gia: đơn vị ăn của tháp dinh dưỡng",
        "url": "https://viendinhduong.vn/vi/article/tin-tuc/huong-dan-su-dung-thap-dinh-duong-cho-nguoi-cao-tuoi-68baa5e00ca85001dd026ee2",
        "kind": "nhà nước"
      },
      {
        "title": "USDA FoodData Central, SR Legacy: khối lượng 1 cup",
        "url": "https://fdc.nal.usda.gov/",
        "kind": "nhà nước"
      }
    ],
    "grams": 140,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "banh-mi-trang--1-o-banh-mi",
    "food": "Bánh mì trắng",
    "label": "1 ổ bánh mì",
    "note": "Ổ không nhân, cỡ thường. USDA FNDDS 82 g, ĐH Đông Á khoảng 76 g (½ ổ ≈ 38 g).",
    "approved": true,
    "refs": [
      {
        "title": "USDA FNDDS 2021–2023 (FDC 2707610): bánh mì Pháp, 1 ổ cỡ một người ăn = 82 g",
        "url": "https://fdc.nal.usda.gov/",
        "kind": "nhà nước"
      },
      {
        "title": "Khoa Dinh dưỡng ĐH Đông Á: đơn vị của tháp dinh dưỡng",
        "url": "https://dinhduong.donga.edu.vn/thong-tin-chi-tiet/huong-dan-su-dung-cac-don-vi-cua-thap-dinh-duong-de-uoc-luong-thuc-pham-22441",
        "kind": "đại học"
      },
      {
        "title": "Viện Dinh dưỡng Quốc gia: đơn vị ăn của tháp dinh dưỡng",
        "url": "https://viendinhduong.vn/vi/article/tin-tuc/huong-dan-su-dung-thap-dinh-duong-cho-nguoi-cao-tuoi-68baa5e00ca85001dd026ee2",
        "kind": "nhà nước"
      }
    ],
    "grams": 85,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "uc-ga-bo-da-song--1-long-ban-tay",
    "food": "Ức gà bỏ da (sống)",
    "label": "1 lòng bàn tay",
    "note": "Theo nguồn chính thống (David chốt 2026-11-03): 1 lòng bàn tay = 3 oz ≈ 85 g đã nấu, tức khoảng 115 g sống.",
    "approved": true,
    "refs": [
      {
        "title": "CDC: 3 oz thịt, cá = lòng bàn tay (không tính ngón)",
        "url": "https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html",
        "kind": "nhà nước"
      },
      {
        "title": "USDA, Nutritive Value of Foods: 3 oz thịt cá chín = lòng bàn tay người lớn",
        "url": "https://www.ars.usda.gov/is/np/NutritiveValueofFoods/NutritiveValueofFoods.pdf",
        "kind": "nhà nước"
      },
      {
        "title": "American Heart Association: khẩu phần đạm khoảng 3 oz chín, cỡ lòng bàn tay",
        "url": "https://heart.org/en/healthy-living/healthy-eating/cooking-skills/preparing/making-the-healthy-cut-fish-poultry-and-lean-meats",
        "kind": "hiệp hội chuyên môn"
      }
    ],
    "grams": 115,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "dui-ga-bo-da-song--1-long-ban-tay",
    "food": "Đùi gà bỏ da (sống)",
    "label": "1 lòng bàn tay",
    "note": "Theo nguồn chính thống (David chốt 2026-11-03): 1 lòng bàn tay = 3 oz ≈ 85 g đã nấu, tức khoảng 115 g sống.",
    "approved": true,
    "refs": [
      {
        "title": "CDC: 3 oz thịt, cá = lòng bàn tay (không tính ngón)",
        "url": "https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html",
        "kind": "nhà nước"
      },
      {
        "title": "USDA, Nutritive Value of Foods: 3 oz thịt cá chín = lòng bàn tay người lớn",
        "url": "https://www.ars.usda.gov/is/np/NutritiveValueofFoods/NutritiveValueofFoods.pdf",
        "kind": "nhà nước"
      },
      {
        "title": "American Heart Association: khẩu phần đạm khoảng 3 oz chín, cỡ lòng bàn tay",
        "url": "https://heart.org/en/healthy-living/healthy-eating/cooking-skills/preparing/making-the-healthy-cut-fish-poultry-and-lean-meats",
        "kind": "hiệp hội chuyên môn"
      }
    ],
    "grams": 115,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "thit-heo-than-nac--1-long-ban-tay",
    "food": "Thịt heo thăn nạc",
    "label": "1 lòng bàn tay",
    "note": "Theo nguồn chính thống (David chốt 2026-11-03): 1 lòng bàn tay = 3 oz ≈ 85 g đã nấu, tức khoảng 120 g sống.",
    "approved": true,
    "refs": [
      {
        "title": "CDC: 3 oz thịt, cá = lòng bàn tay (không tính ngón)",
        "url": "https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html",
        "kind": "nhà nước"
      },
      {
        "title": "USDA, Nutritive Value of Foods: 3 oz thịt cá chín = lòng bàn tay người lớn",
        "url": "https://www.ars.usda.gov/is/np/NutritiveValueofFoods/NutritiveValueofFoods.pdf",
        "kind": "nhà nước"
      },
      {
        "title": "American Heart Association: khẩu phần đạm khoảng 3 oz chín, cỡ lòng bàn tay",
        "url": "https://heart.org/en/healthy-living/healthy-eating/cooking-skills/preparing/making-the-healthy-cut-fish-poultry-and-lean-meats",
        "kind": "hiệp hội chuyên môn"
      }
    ],
    "grams": 120,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "thit-bo-than--1-long-ban-tay",
    "food": "Thịt bò thăn",
    "label": "1 lòng bàn tay",
    "note": "Theo nguồn chính thống (David chốt 2026-11-03): 1 lòng bàn tay = 3 oz ≈ 85 g đã nấu, tức khoảng 120 g sống.",
    "approved": true,
    "refs": [
      {
        "title": "CDC: 3 oz thịt, cá = lòng bàn tay (không tính ngón)",
        "url": "https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html",
        "kind": "nhà nước"
      },
      {
        "title": "USDA, Nutritive Value of Foods: 3 oz thịt cá chín = lòng bàn tay người lớn",
        "url": "https://www.ars.usda.gov/is/np/NutritiveValueofFoods/NutritiveValueofFoods.pdf",
        "kind": "nhà nước"
      },
      {
        "title": "American Heart Association: khẩu phần đạm khoảng 3 oz chín, cỡ lòng bàn tay",
        "url": "https://heart.org/en/healthy-living/healthy-eating/cooking-skills/preparing/making-the-healthy-cut-fish-poultry-and-lean-meats",
        "kind": "hiệp hội chuyên môn"
      }
    ],
    "grams": 120,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "thit-bo-bap--1-long-ban-tay",
    "food": "Thịt bò bắp",
    "label": "1 lòng bàn tay",
    "note": "Theo nguồn chính thống (David chốt 2026-11-03): 1 lòng bàn tay = 3 oz ≈ 85 g đã nấu, tức khoảng 125 g sống.",
    "approved": true,
    "refs": [
      {
        "title": "CDC: 3 oz thịt, cá = lòng bàn tay (không tính ngón)",
        "url": "https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html",
        "kind": "nhà nước"
      },
      {
        "title": "USDA, Nutritive Value of Foods: 3 oz thịt cá chín = lòng bàn tay người lớn",
        "url": "https://www.ars.usda.gov/is/np/NutritiveValueofFoods/NutritiveValueofFoods.pdf",
        "kind": "nhà nước"
      },
      {
        "title": "American Heart Association: khẩu phần đạm khoảng 3 oz chín, cỡ lòng bàn tay",
        "url": "https://heart.org/en/healthy-living/healthy-eating/cooking-skills/preparing/making-the-healthy-cut-fish-poultry-and-lean-meats",
        "kind": "hiệp hội chuyên môn"
      }
    ],
    "grams": 125,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "ca-basa-fillet--1-long-ban-tay",
    "food": "Cá basa fillet",
    "label": "1 lòng bàn tay",
    "note": "Theo nguồn chính thống (David chốt 2026-11-03): 1 lòng bàn tay = 3 oz ≈ 85 g đã nấu, tức khoảng 105 g sống.",
    "approved": true,
    "refs": [
      {
        "title": "CDC: 3 oz thịt, cá = lòng bàn tay (không tính ngón)",
        "url": "https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html",
        "kind": "nhà nước"
      },
      {
        "title": "USDA, Nutritive Value of Foods: 3 oz thịt cá chín = lòng bàn tay người lớn",
        "url": "https://www.ars.usda.gov/is/np/NutritiveValueofFoods/NutritiveValueofFoods.pdf",
        "kind": "nhà nước"
      },
      {
        "title": "American Heart Association: khẩu phần đạm khoảng 3 oz chín, cỡ lòng bàn tay",
        "url": "https://heart.org/en/healthy-living/healthy-eating/cooking-skills/preparing/making-the-healthy-cut-fish-poultry-and-lean-meats",
        "kind": "hiệp hội chuyên môn"
      }
    ],
    "grams": 105,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "ca-hoi-fillet--1-long-ban-tay",
    "food": "Cá hồi fillet",
    "label": "1 lòng bàn tay",
    "note": "Theo nguồn chính thống (David chốt 2026-11-03): 1 lòng bàn tay = 3 oz ≈ 85 g đã nấu, tức khoảng 105 g sống.",
    "approved": true,
    "refs": [
      {
        "title": "CDC: 3 oz thịt, cá = lòng bàn tay (không tính ngón)",
        "url": "https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html",
        "kind": "nhà nước"
      },
      {
        "title": "USDA, Nutritive Value of Foods: 3 oz thịt cá chín = lòng bàn tay người lớn",
        "url": "https://www.ars.usda.gov/is/np/NutritiveValueofFoods/NutritiveValueofFoods.pdf",
        "kind": "nhà nước"
      },
      {
        "title": "American Heart Association: khẩu phần đạm khoảng 3 oz chín, cỡ lòng bàn tay",
        "url": "https://heart.org/en/healthy-living/healthy-eating/cooking-skills/preparing/making-the-healthy-cut-fish-poultry-and-lean-meats",
        "kind": "hiệp hội chuyên môn"
      }
    ],
    "grams": 105,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "ca-thu--1-long-ban-tay",
    "food": "Cá thu",
    "label": "1 lòng bàn tay",
    "note": "Theo nguồn chính thống (David chốt 2026-11-03): 1 lòng bàn tay = 3 oz ≈ 85 g đã nấu, tức khoảng 105 g sống.",
    "approved": true,
    "refs": [
      {
        "title": "CDC: 3 oz thịt, cá = lòng bàn tay (không tính ngón)",
        "url": "https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html",
        "kind": "nhà nước"
      },
      {
        "title": "USDA, Nutritive Value of Foods: 3 oz thịt cá chín = lòng bàn tay người lớn",
        "url": "https://www.ars.usda.gov/is/np/NutritiveValueofFoods/NutritiveValueofFoods.pdf",
        "kind": "nhà nước"
      },
      {
        "title": "American Heart Association: khẩu phần đạm khoảng 3 oz chín, cỡ lòng bàn tay",
        "url": "https://heart.org/en/healthy-living/healthy-eating/cooking-skills/preparing/making-the-healthy-cut-fish-poultry-and-lean-meats",
        "kind": "hiệp hội chuyên môn"
      }
    ],
    "grams": 105,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "whey-protein-isolate-bot--1-muong",
    "food": "Whey protein isolate (bột)",
    "label": "1 muỗng",
    "note": "USDA FNDDS: 1 muỗng không rõ hãng = 26 g; giữ 30 g (lệch 4 g). Muỗng mỗi hãng khác nhau: xem nhãn.",
    "approved": true,
    "refs": [
      {
        "title": "USDA FNDDS 2021–2023 (FDC 2710742): bột whey, 1 muỗng không rõ hãng = 26 g",
        "url": "https://fdc.nal.usda.gov/",
        "kind": "nhà nước"
      },
      {
        "title": "Theo nhãn: Optimum Nutrition Gold Standard 100% Isolate, 1 muỗng = 30 g",
        "url": "",
        "kind": "nhãn sản phẩm"
      }
    ],
    "grams": 30,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "sua-tuoi-khong-duong--1-hop-180-ml",
    "food": "Sữa tươi không đường",
    "label": "1 hộp 180 ml",
    "note": "180 ml × 1,031 g/ml = 185,6 g.",
    "approved": true,
    "refs": [
      {
        "title": "Theo nhãn: hộp 180 ml",
        "url": "",
        "kind": "nhãn sản phẩm"
      },
      {
        "title": "USDA FNDDS 2021–2023 (FDC 2705385): sữa tươi nguyên kem 1 fl oz = 30,5 g",
        "url": "https://fdc.nal.usda.gov/",
        "kind": "nhà nước"
      }
    ],
    "grams": 185,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "sua-chua-hy-lap-khong-duong--1-hu-nho",
    "food": "Sữa chua Hy Lạp không đường",
    "label": "1 hũ nhỏ",
    "note": "Viện Dinh dưỡng: 100 g sữa chua = 1 đơn vị ăn; hũ 100 g là quy cách phổ biến.",
    "approved": true,
    "refs": [
      {
        "title": "Viện Dinh dưỡng Quốc gia: đơn vị ăn của tháp dinh dưỡng",
        "url": "https://viendinhduong.vn/vi/article/tin-tuc/huong-dan-su-dung-thap-dinh-duong-cho-nguoi-cao-tuoi-68baa5e00ca85001dd026ee2",
        "kind": "nhà nước"
      },
      {
        "title": "Theo nhãn: hũ sữa chua 100 g (quy cách phổ biến ở Việt Nam)",
        "url": "",
        "kind": "nhãn sản phẩm"
      }
    ],
    "grams": 100,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "rau-muong--1-chen-rau-da-nau",
    "food": "Rau muống",
    "label": "1 chén rau đã nấu",
    "note": "David chốt 2026-11-03 theo Viện Dinh dưỡng (½ bát con rau luộc ≈ 80 g). USDA cho 98 g mỗi cup rau muống thái khúc.",
    "approved": true,
    "refs": [
      {
        "title": "Viện Dinh dưỡng Quốc gia: đơn vị ăn của tháp dinh dưỡng",
        "url": "https://viendinhduong.vn/vi/article/tin-tuc/huong-dan-su-dung-thap-dinh-duong-cho-nguoi-cao-tuoi-68baa5e00ca85001dd026ee2",
        "kind": "nhà nước"
      },
      {
        "title": "USDA FoodData Central, SR Legacy: khối lượng 1 cup",
        "url": "https://fdc.nal.usda.gov/",
        "kind": "nhà nước"
      }
    ],
    "grams": 160,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "cai-ngot--1-chen-rau-da-nau",
    "food": "Cải ngọt",
    "label": "1 chén rau đã nấu",
    "note": "Rau luộc, ép nhẹ trong chén.",
    "approved": true,
    "refs": [
      {
        "title": "Viện Dinh dưỡng Quốc gia: đơn vị ăn của tháp dinh dưỡng",
        "url": "https://viendinhduong.vn/vi/article/tin-tuc/huong-dan-su-dung-thap-dinh-duong-cho-nguoi-cao-tuoi-68baa5e00ca85001dd026ee2",
        "kind": "nhà nước"
      },
      {
        "title": "USDA SR Legacy: cải thìa luộc 1 cup = 170 g",
        "url": "https://fdc.nal.usda.gov/",
        "kind": "nhà nước"
      }
    ],
    "grams": 160,
    "source": {
      "db": "David"
    }
  },
  {
    "id": "ma-dui-ga-phi-le-song--1-ma-dui-bo-da",
    "food": "Má đùi gà phi lê (sống)",
    "label": "1 má đùi (bỏ da)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 149,
    "source": {
      "db": "USDA",
      "fdcId": 173627,
      "measure": "1 thigh without skin"
    }
  },
  {
    "id": "dua-luoi--1-mieng-1-8-qua-vua",
    "food": "Dưa lưới",
    "label": "1 miếng (1/8 quả vừa)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 69,
    "source": {
      "db": "USDA",
      "fdcId": 169092,
      "measure": "1 wedge, medium (1/8 of medium melon)"
    }
  },
  {
    "id": "dao--1-qua-vua",
    "food": "Đào",
    "label": "1 quả vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 150,
    "source": {
      "db": "USDA",
      "fdcId": 169928,
      "measure": "1 medium (2-2/3\" dia)"
    }
  },
  {
    "id": "dao--1-qua-nho",
    "food": "Đào",
    "label": "1 quả nhỏ",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 130,
    "source": {
      "db": "USDA",
      "fdcId": 169928,
      "measure": "1 small (2-1/2\" dia)"
    }
  },
  {
    "id": "le--1-qua-vua",
    "food": "Lê",
    "label": "1 quả vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 178,
    "source": {
      "db": "USDA",
      "fdcId": 169118,
      "measure": "1 medium"
    }
  },
  {
    "id": "le--1-qua-nho",
    "food": "Lê",
    "label": "1 quả nhỏ",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 148,
    "source": {
      "db": "USDA",
      "fdcId": 169118,
      "measure": "1 small"
    }
  },
  {
    "id": "dau-tay--1-qua-to",
    "food": "Dâu tây",
    "label": "1 quả to",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 18,
    "source": {
      "db": "USDA",
      "fdcId": 167762,
      "measure": "1 large (1-3/8\" dia)"
    }
  },
  {
    "id": "dau-tay--1-qua-vua",
    "food": "Dâu tây",
    "label": "1 quả vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 12,
    "source": {
      "db": "USDA",
      "fdcId": 167762,
      "measure": "1 medium (1-1/4\" dia)"
    }
  },
  {
    "id": "viet-quat--50-qua",
    "food": "Việt quất",
    "label": "50 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 68,
    "source": {
      "db": "USDA",
      "fdcId": 171711,
      "measure": "50 berries"
    }
  },
  {
    "id": "chanh-vang-bo-vo--1-qua",
    "food": "Chanh vàng (bỏ vỏ)",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 58,
    "source": {
      "db": "USDA",
      "fdcId": 167746,
      "measure": "1 fruit (2-1/8\" dia)"
    }
  },
  {
    "id": "chanh-xanh--1-qua",
    "food": "Chanh xanh",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 67,
    "source": {
      "db": "USDA",
      "fdcId": 168155,
      "measure": "1 fruit (2\" dia)"
    }
  },
  {
    "id": "chanh-day-ruot--ruot-1-qua",
    "food": "Chanh dây (ruột)",
    "label": "Ruột 1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 18,
    "source": {
      "db": "USDA",
      "fdcId": 169108,
      "measure": "1 fruit without refuse"
    }
  },
  {
    "id": "kiwi-xanh--1-qua",
    "food": "Kiwi xanh",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 69,
    "source": {
      "db": "USDA",
      "fdcId": 168153,
      "measure": "1 fruit (2\" dia)"
    }
  },
  {
    "id": "luu--1-qua",
    "food": "Lựu",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 282,
    "source": {
      "db": "USDA",
      "fdcId": 169134,
      "measure": "1 pomegranate (4\" dia)"
    }
  },
  {
    "id": "sung-tay-tuoi--1-qua-vua",
    "food": "Sung tây (tươi)",
    "label": "1 quả vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 50,
    "source": {
      "db": "USDA",
      "fdcId": 173021,
      "measure": "1 medium (2-1/4\" dia)"
    }
  },
  {
    "id": "cha-la-kho--1-qua-bo-hat",
    "food": "Chà là khô",
    "label": "1 quả (bỏ hạt)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 24,
    "source": {
      "db": "USDA",
      "fdcId": 168191,
      "measure": "1 date, pitted"
    }
  },
  {
    "id": "man-tay--1-qua",
    "food": "Mận tây",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 66,
    "source": {
      "db": "USDA",
      "fdcId": 169949,
      "measure": "1 fruit (2-1/8\" dia)"
    }
  },
  {
    "id": "mo--1-qua",
    "food": "Mơ",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 35,
    "source": {
      "db": "USDA",
      "fdcId": 171697,
      "measure": "1 apricot"
    }
  },
  {
    "id": "anh-dao-cherry--1-qua",
    "food": "Anh đào (cherry)",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 8.2,
    "source": {
      "db": "USDA",
      "fdcId": 171719,
      "measure": "1 cherry"
    }
  },
  {
    "id": "son-tra-nhot-tay--1-qua-vua",
    "food": "Sơn trà (nhót tây)",
    "label": "1 quả vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 16,
    "source": {
      "db": "USDA",
      "fdcId": 169908,
      "measure": "1 medium"
    }
  },
  {
    "id": "vai--1-qua-bo-vo-hat",
    "food": "Vải",
    "label": "1 quả (bỏ vỏ, hạt)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 9.6,
    "source": {
      "db": "USDA",
      "fdcId": 169086,
      "measure": "1 fruit without refuse"
    }
  },
  {
    "id": "nhan--1-qua-bo-vo-hat",
    "food": "Nhãn",
    "label": "1 quả (bỏ vỏ, hạt)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 3.2,
    "source": {
      "db": "USDA",
      "fdcId": 169089,
      "measure": "1 fruit without refuse"
    }
  },
  {
    "id": "dua-thom--1-lat-day-duong-kinh-9-cm",
    "food": "Dứa (thơm)",
    "label": "1 lát dày (đường kính 9 cm)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 84,
    "source": {
      "db": "USDA",
      "fdcId": 169124,
      "measure": "1 slice (3-1/2\" dia x 3/4\" thick)"
    }
  },
  {
    "id": "khe--1-qua-vua",
    "food": "Khế",
    "label": "1 quả vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 91,
    "source": {
      "db": "USDA",
      "fdcId": 171715,
      "measure": "1 medium (3-5/8\" long)"
    }
  },
  {
    "id": "hong-gion--1-qua",
    "food": "Hồng giòn",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 168,
    "source": {
      "db": "USDA",
      "fdcId": 169941,
      "measure": "1 fruit (2-1/2\" dia)"
    }
  },
  {
    "id": "hong-xiem-sapoche--1-qua",
    "food": "Hồng xiêm (sapoche)",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 170,
    "source": {
      "db": "USDA",
      "fdcId": 167759,
      "measure": "1 sapodilla"
    }
  },
  {
    "id": "bap-cai-ti-hon-brussels--1-bap",
    "food": "Bắp cải tí hon (Brussels)",
    "label": "1 bắp",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 19,
    "source": {
      "db": "USDA",
      "fdcId": 170383,
      "measure": "1 sprout"
    }
  },
  {
    "id": "ot-chuong-do--1-qua-vua",
    "food": "Ớt chuông đỏ",
    "label": "1 quả vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 119,
    "source": {
      "db": "USDA",
      "fdcId": 170108,
      "measure": "1 medium (approx 2-3/4\" long, 2-1/2 dia.)"
    }
  },
  {
    "id": "ot-chuong-do--1-qua-nho",
    "food": "Ớt chuông đỏ",
    "label": "1 quả nhỏ",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 74,
    "source": {
      "db": "USDA",
      "fdcId": 170108,
      "measure": "1 small"
    }
  },
  {
    "id": "ot-chuong-xanh--1-qua-vua",
    "food": "Ớt chuông xanh",
    "label": "1 quả vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 119,
    "source": {
      "db": "USDA",
      "fdcId": 170427,
      "measure": "1 medium (approx 2-3/4\" long, 2-1/2\" dia)"
    }
  },
  {
    "id": "ot-chuong-xanh--1-qua-nho",
    "food": "Ớt chuông xanh",
    "label": "1 quả nhỏ",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 74,
    "source": {
      "db": "USDA",
      "fdcId": 170427,
      "measure": "1 small"
    }
  },
  {
    "id": "bi-ngoi--1-qua-vua",
    "food": "Bí ngòi",
    "label": "1 quả vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 196,
    "source": {
      "db": "USDA",
      "fdcId": 169291,
      "measure": "1 medium"
    }
  },
  {
    "id": "bi-ngoi--1-qua-nho",
    "food": "Bí ngòi",
    "label": "1 quả nhỏ",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 118,
    "source": {
      "db": "USDA",
      "fdcId": 169291,
      "measure": "1 small"
    }
  },
  {
    "id": "can-tay--1-cong-vua",
    "food": "Cần tây",
    "label": "1 cọng vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 40,
    "source": {
      "db": "USDA",
      "fdcId": 169988,
      "measure": "1 stalk, medium (7-1/2\" - 8\" long)"
    }
  },
  {
    "id": "hanh-tay--1-cu-vua",
    "food": "Hành tây",
    "label": "1 củ vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 110,
    "source": {
      "db": "USDA",
      "fdcId": 170000,
      "measure": "1 medium (2-1/2\" dia)"
    }
  },
  {
    "id": "hanh-tay--1-cu-nho",
    "food": "Hành tây",
    "label": "1 củ nhỏ",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 70,
    "source": {
      "db": "USDA",
      "fdcId": 170000,
      "measure": "1 small"
    }
  },
  {
    "id": "toi--1-tep",
    "food": "Tỏi",
    "label": "1 tép",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 3,
    "source": {
      "db": "USDA",
      "fdcId": 169230,
      "measure": "1 clove"
    }
  },
  {
    "id": "atiso--1-bong-vua",
    "food": "Atisô",
    "label": "1 bông vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 128,
    "source": {
      "db": "USDA",
      "fdcId": 169205,
      "measure": "1 artichoke, medium"
    }
  },
  {
    "id": "mang-tay--1-ngon-vua",
    "food": "Măng tây",
    "label": "1 ngọn vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 16,
    "source": {
      "db": "USDA",
      "fdcId": 168389,
      "measure": "1 spear, medium (5-1/4\" to 7\" long)"
    }
  },
  {
    "id": "cu-cai-trang--1-cu-dai-khoang-18-cm",
    "food": "Củ cải trắng",
    "label": "1 củ (dài khoảng 18 cm)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 338,
    "source": {
      "db": "USDA",
      "fdcId": 168451,
      "measure": "1 radish (7\" long)"
    }
  },
  {
    "id": "cu-den--1-cu-duong-kinh-5-cm",
    "food": "Củ dền",
    "label": "1 củ (đường kính 5 cm)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 82,
    "source": {
      "db": "USDA",
      "fdcId": 169145,
      "measure": "1 beet (2\" dia)"
    }
  },
  {
    "id": "dau-co-ve--10-qua",
    "food": "Đậu cô ve",
    "label": "10 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 55,
    "source": {
      "db": "USDA",
      "fdcId": 169961,
      "measure": "10 beans (4\" long)"
    }
  },
  {
    "id": "dau-dua--1-qua",
    "food": "Đậu đũa",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 12,
    "source": {
      "db": "USDA",
      "fdcId": 169222,
      "measure": "1 pod"
    }
  },
  {
    "id": "hanh-la--1-cay-vua",
    "food": "Hành lá",
    "label": "1 cây vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 15,
    "source": {
      "db": "USDA",
      "fdcId": 170005,
      "measure": "1 medium (4-1/8\" long)"
    }
  },
  {
    "id": "toi-tay-boa-ro--1-cay",
    "food": "Tỏi tây (boa rô)",
    "label": "1 cây",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 89,
    "source": {
      "db": "USDA",
      "fdcId": 169246,
      "measure": "1 leek"
    }
  },
  {
    "id": "cu-sen--10-lat",
    "food": "Củ sen",
    "label": "10 lát",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 81,
    "source": {
      "db": "USDA",
      "fdcId": 169250,
      "measure": "10 slices (2-1/2\" dia)"
    }
  },
  {
    "id": "muop-dang-kho-qua--1-qua",
    "food": "Mướp đắng (khổ qua)",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 124,
    "source": {
      "db": "USDA",
      "fdcId": 168393,
      "measure": "1 balsam-pear"
    }
  },
  {
    "id": "gung-tuoi--5-lat",
    "food": "Gừng tươi",
    "label": "5 lát",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 11,
    "source": {
      "db": "USDA",
      "fdcId": 169231,
      "measure": "5 slices (1\" dia)"
    }
  },
  {
    "id": "su-su--1-qua",
    "food": "Su su",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 203,
    "source": {
      "db": "USDA",
      "fdcId": 170402,
      "measure": "1 chayote (5-3/4\")"
    }
  },
  {
    "id": "bap-ngot-song--1-trai-nho",
    "food": "Bắp ngọt (sống)",
    "label": "1 trái nhỏ",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 73,
    "source": {
      "db": "USDA",
      "fdcId": 169998,
      "measure": "1 ear, small (5-1/2\" to 6-1/2\" long)"
    }
  },
  {
    "id": "khoai-lang-song--1-cu-dai-khoang-13-cm",
    "food": "Khoai lang (sống)",
    "label": "1 củ (dài khoảng 13 cm)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 130,
    "source": {
      "db": "USDA",
      "fdcId": 168482,
      "measure": "1 sweetpotato, 5\" long"
    }
  },
  {
    "id": "khoai-tay-song-ca-vo--1-cu-vua",
    "food": "Khoai tây (sống, cả vỏ)",
    "label": "1 củ vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 213,
    "source": {
      "db": "USDA",
      "fdcId": 170026,
      "measure": "1 Potato medium (2-1/4\" to 3-1/4\" dia)"
    }
  },
  {
    "id": "khoai-tay-song-ca-vo--1-cu-nho",
    "food": "Khoai tây (sống, cả vỏ)",
    "label": "1 củ nhỏ",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 170,
    "source": {
      "db": "USDA",
      "fdcId": 170026,
      "measure": "1 Potato small (1-3/4\" to 2-1/2\" dia)"
    }
  },
  {
    "id": "dau-phu-chien--1-mieng",
    "food": "Đậu phụ chiên",
    "label": "1 miếng",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 13,
    "source": {
      "db": "USDA",
      "fdcId": 172451,
      "measure": "1 piece"
    }
  },
  {
    "id": "nam-huong-tuoi-dong-co--1-cai",
    "food": "Nấm hương tươi (đông cô)",
    "label": "1 cái",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 19,
    "source": {
      "db": "USDA",
      "fdcId": 169242,
      "measure": "1 piece whole"
    }
  },
  {
    "id": "nam-mo-trang--1-cai-vua",
    "food": "Nấm mỡ trắng",
    "label": "1 cái vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 18,
    "source": {
      "db": "USDA",
      "fdcId": 169251,
      "measure": "1 medium"
    }
  },
  {
    "id": "nam-mo-nau--1-cai",
    "food": "Nấm mỡ nâu",
    "label": "1 cái",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 20,
    "source": {
      "db": "USDA",
      "fdcId": 168434,
      "measure": "1 piece whole"
    }
  },
  {
    "id": "nam-portobello--1-cai",
    "food": "Nấm portobello",
    "label": "1 cái",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 84,
    "source": {
      "db": "USDA",
      "fdcId": 169255,
      "measure": "1 piece whole"
    }
  },
  {
    "id": "trung-vit--1-qua",
    "food": "Trứng vịt",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 70,
    "source": {
      "db": "USDA",
      "fdcId": 172189,
      "measure": "1 egg"
    }
  },
  {
    "id": "trung-cut--1-qua",
    "food": "Trứng cút",
    "label": "1 quả",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 9,
    "source": {
      "db": "USDA",
      "fdcId": 172191,
      "measure": "1 egg"
    }
  },
  {
    "id": "thit-ech-song--1-dui",
    "food": "Thịt ếch (sống)",
    "label": "1 đùi",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 45,
    "source": {
      "db": "USDA",
      "fdcId": 168148,
      "measure": "1 leg"
    }
  },
  {
    "id": "gan-ga-song--1-la-gan",
    "food": "Gan gà (sống)",
    "label": "1 lá gan",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 44,
    "source": {
      "db": "USDA",
      "fdcId": 171060,
      "measure": "1 liver"
    }
  },
  {
    "id": "ba-roi-xong-khoi-song--1-lat-song",
    "food": "Ba rọi xông khói (sống)",
    "label": "1 lát (sống)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 28,
    "source": {
      "db": "USDA",
      "fdcId": 168277,
      "measure": "1 slice raw"
    }
  },
  {
    "id": "ca-moi-dong-hop-ngam-dau--2-con",
    "food": "Cá mòi đóng hộp ngâm dầu",
    "label": "2 con",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 24,
    "source": {
      "db": "USDA",
      "fdcId": 175139,
      "measure": "2 sardines"
    }
  },
  {
    "id": "ngheu-song--1-con-vua",
    "food": "Nghêu (sống)",
    "label": "1 con vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 14.5,
    "source": {
      "db": "USDA",
      "fdcId": 174214,
      "measure": "1 medium"
    }
  },
  {
    "id": "hau-song--1-con-vua",
    "food": "Hàu (sống)",
    "label": "1 con vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 50,
    "source": {
      "db": "USDA",
      "fdcId": 174219,
      "measure": "1 medium"
    }
  },
  {
    "id": "vem-xanh-song--1-con-vua",
    "food": "Vẹm xanh (sống)",
    "label": "1 con vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 16,
    "source": {
      "db": "USDA",
      "fdcId": 174216,
      "measure": "1 medium"
    }
  },
  {
    "id": "tom-hum-song--thit-1-con",
    "food": "Tôm hùm (sống)",
    "label": "Thịt 1 con",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 150,
    "source": {
      "db": "USDA",
      "fdcId": 174208,
      "measure": "1 lobster"
    }
  },
  {
    "id": "tim-heo-song--1-qua-tim",
    "food": "Tim heo (sống)",
    "label": "1 quả tim",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 226,
    "source": {
      "db": "USDA",
      "fdcId": 168267,
      "measure": "1 heart"
    }
  },
  {
    "id": "ga-xao-chua-ngot-kieu-hoa--1-mieng",
    "food": "Gà xào chua ngọt (kiểu Hoa)",
    "label": "1 miếng",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 18,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2706435,
      "measure": "1 nugget"
    }
  },
  {
    "id": "heo-xao-chua-ngot-kieu-hoa--1-mieng",
    "food": "Heo xào chua ngọt (kiểu Hoa)",
    "label": "1 miếng",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 18,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2706401,
      "measure": "1 nugget"
    }
  },
  {
    "id": "tom-xao-chua-ngot-kieu-hoa--1-con-tom-kem-sot",
    "food": "Tôm xào chua ngọt (kiểu Hoa)",
    "label": "1 con tôm (kèm sốt)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 12,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2706456,
      "measure": "1 shrimp"
    }
  },
  {
    "id": "ga-chien-sot-cam-orange-chicken--1-dui-toi-kem-sot",
    "food": "Gà chiên sốt cam (orange chicken)",
    "label": "1 đùi tỏi (kèm sốt)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 71,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2706443,
      "measure": "1 chicken drumstick with sauce"
    }
  },
  {
    "id": "ga-chien-sot-cam-orange-chicken--1-canh-kem-sot",
    "food": "Gà chiên sốt cam (orange chicken)",
    "label": "1 cánh (kèm sốt)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 47,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2706443,
      "measure": "1 chicken wing with sauce"
    }
  },
  {
    "id": "ga-sot-teriyaki--1-dui-goc-tu-kem-sot",
    "food": "Gà sốt teriyaki",
    "label": "1 đùi góc tư (kèm sốt)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 145,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2706433,
      "measure": "1 chicken leg with sauce"
    }
  },
  {
    "id": "ga-sot-teriyaki--1-dui-toi-kem-sot",
    "food": "Gà sốt teriyaki",
    "label": "1 đùi tỏi (kèm sốt)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 70,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2706433,
      "measure": "1 chicken drumstick with sauce"
    }
  },
  {
    "id": "cha-gio-kieu-hoa-egg-roll-nhan-thit--1-cuon",
    "food": "Chả giò kiểu Hoa (egg roll, nhân thịt)",
    "label": "1 cuốn",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 64,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2708702,
      "measure": "1 egg roll"
    }
  },
  {
    "id": "cha-gio-kieu-hoa-egg-roll-nhan-thit--1-cuon-nho",
    "food": "Chả giò kiểu Hoa (egg roll, nhân thịt)",
    "label": "1 cuốn nhỏ",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 13,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2708702,
      "measure": "1 miniature roll"
    }
  },
  {
    "id": "ha-cao-sui-cao-hap--1-cai",
    "food": "Há cảo, sủi cảo hấp",
    "label": "1 cái",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 25,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2708708,
      "measure": "1 item, any size"
    }
  },
  {
    "id": "ha-cao-sui-cao-chien--1-cai",
    "food": "Há cảo, sủi cảo chiên",
    "label": "1 cái",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 25,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2708705,
      "measure": "1 item, any size"
    }
  },
  {
    "id": "sushi-cuon-ca-hoi--1-mieng",
    "food": "Sushi cuộn cá hồi",
    "label": "1 miếng",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 30,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2708963,
      "measure": "1 piece"
    }
  },
  {
    "id": "sushi-cuon-california--1-mieng",
    "food": "Sushi cuộn California",
    "label": "1 miếng",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 30,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2708961,
      "measure": "1 piece"
    }
  },
  {
    "id": "sushi-ca-ngu-nigiri--1-mieng",
    "food": "Sushi cá ngừ (nigiri)",
    "label": "1 miếng",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 35,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2708971,
      "measure": "1 piece"
    }
  },
  {
    "id": "ga-ran-dui-cua-hang-an-ca-da-va-bot--1-mieng-dui",
    "food": "Gà rán đùi (cửa hàng, ăn cả da và bột)",
    "label": "1 miếng đùi",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 110,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2706050,
      "measure": "1 thigh"
    }
  },
  {
    "id": "ga-ran-uc-cua-hang-an-ca-da-va-bot--1-mieng-uc-nguyen",
    "food": "Gà rán ức (cửa hàng, ăn cả da và bột)",
    "label": "1 miếng ức nguyên",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 175,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2705978,
      "measure": "1 breast"
    }
  },
  {
    "id": "canh-ga-chien-bot-cua-hang--1-canh",
    "food": "Cánh gà chiên bột (cửa hàng)",
    "label": "1 cánh",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 55,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2706067,
      "measure": "1 wing, any size"
    }
  },
  {
    "id": "canh-ga-chien-bot-cua-hang--1-khuc-canh",
    "food": "Cánh gà chiên bột (cửa hàng)",
    "label": "1 khúc cánh",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 22,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2706067,
      "measure": "1 drummette"
    }
  },
  {
    "id": "ga-vien-chien-nuggets-cua-hang--1-vien",
    "food": "Gà viên chiên (nuggets, cửa hàng)",
    "label": "1 viên",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 16,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2706094,
      "measure": "1 nugget"
    }
  },
  {
    "id": "khoai-tay-chien-que-cua-hang--1-phan-nho-cua-hang",
    "food": "Khoai tây chiên que (cửa hàng)",
    "label": "1 phần nhỏ (cửa hàng)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 110,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2709461,
      "measure": "1 small fast food order"
    }
  },
  {
    "id": "khoai-tay-chien-que-cua-hang--1-phan-vua-cua-hang",
    "food": "Khoai tây chiên que (cửa hàng)",
    "label": "1 phần vừa (cửa hàng)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 145,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2709461,
      "measure": "1 medium fast food order"
    }
  },
  {
    "id": "hamburger-bo-cua-hang-1-mieng-thit-nho--1-cai",
    "food": "Hamburger bò (cửa hàng, 1 miếng thịt nhỏ)",
    "label": "1 cái",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 90,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2706921,
      "measure": "1 hamburger"
    }
  },
  {
    "id": "cheeseburger-cua-hang-1-mieng-thit-nho--1-cai",
    "food": "Cheeseburger (cửa hàng, 1 miếng thịt nhỏ)",
    "label": "1 cái",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 115,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2706889,
      "measure": "1 cheeseburger"
    }
  },
  {
    "id": "burger-ga-chien-cua-hang--1-cai",
    "food": "Burger gà chiên (cửa hàng)",
    "label": "1 cái",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 140,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2707003,
      "measure": "1 regular sandwich"
    }
  },
  {
    "id": "pizza-pho-mai-cua-hang-de-vua--1-mieng-pizza-co-vua",
    "food": "Pizza phô mai (cửa hàng, đế vừa)",
    "label": "1 miếng (pizza cỡ vừa)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 86,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2708616,
      "measure": "1 piece, medium pizza"
    }
  },
  {
    "id": "pizza-pho-mai-cua-hang-de-vua--1-cai-co-ca-nhan",
    "food": "Pizza phô mai (cửa hàng, đế vừa)",
    "label": "1 cái cỡ cá nhân",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 175,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2708616,
      "measure": "1 personal size pizza (5-7\" diameter)"
    }
  },
  {
    "id": "pizza-pepperoni-cua-hang-de-vua--1-mieng-pizza-co-vua",
    "food": "Pizza pepperoni (cửa hàng, đế vừa)",
    "label": "1 miếng (pizza cỡ vừa)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 88,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2708640,
      "measure": "1 piece, medium pizza"
    }
  },
  {
    "id": "pizza-pepperoni-cua-hang-de-vua--1-mieng-pizza-co-lon",
    "food": "Pizza pepperoni (cửa hàng, đế vừa)",
    "label": "1 miếng (pizza cỡ lớn)",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 124,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2708640,
      "measure": "1 piece, large pizza"
    }
  },
  {
    "id": "banh-sung-bo-croissant--1-cai-vua",
    "food": "Bánh sừng bò (croissant)",
    "label": "1 cái vừa",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 57,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2707678,
      "measure": "1 medium croissant"
    }
  },
  {
    "id": "banh-sung-bo-croissant--1-cai-nho",
    "food": "Bánh sừng bò (croissant)",
    "label": "1 cái nhỏ",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 42,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2707678,
      "measure": "1 small croissant"
    }
  },
  {
    "id": "banh-donut--1-cai",
    "food": "Bánh donut",
    "label": "1 cái",
    "note": "Món bổ sung, khẩu phần theo USDA (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 60,
    "source": {
      "db": "USDA",
      "dataset": "FNDDS",
      "fdcId": 2708072,
      "measure": "1 doughnut"
    }
  },
  {
    "id": "long-do-trung-ga--long-do-1-qua-to",
    "food": "Lòng đỏ trứng gà",
    "label": "Lòng đỏ 1 quả to",
    "note": "Bảng Viện Dinh dưỡng không ghi gram mỗi khẩu phần; gram lấy theo món tương đương của USDA SR: Egg, yolk, raw, fresh (1 large). Món Việt có thể khác cỡ (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 17,
    "source": {
      "db": "USDA",
      "fdcId": 172184,
      "measure": "1 large",
      "analog": true
    }
  },
  {
    "id": "pa-te-heo--1-thia-canh",
    "food": "Pa-tê heo",
    "label": "1 thìa canh",
    "note": "Bảng Viện Dinh dưỡng không ghi gram mỗi khẩu phần; gram lấy theo món tương đương của USDA SR: Pate, liver, not specified, canned (1 tbsp). Món Việt có thể khác cỡ (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 13,
    "source": {
      "db": "USDA",
      "fdcId": 172930,
      "measure": "1 tbsp",
      "analog": true
    }
  },
  {
    "id": "keo-ngam-bac-ha--1-vien-keo",
    "food": "Kẹo ngậm bạc hà",
    "label": "1 viên kẹo",
    "note": "Bảng Viện Dinh dưỡng không ghi gram mỗi khẩu phần; gram lấy theo món tương đương của USDA SR: Candies, hard (1 piece). Món Việt có thể khác cỡ (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 6,
    "source": {
      "db": "USDA",
      "fdcId": 167990,
      "measure": "1 piece",
      "analog": true
    }
  },
  {
    "id": "keo-ca-phe--1-vien-keo",
    "food": "Kẹo cà phê",
    "label": "1 viên kẹo",
    "note": "Bảng Viện Dinh dưỡng không ghi gram mỗi khẩu phần; gram lấy theo món tương đương của USDA SR: Candies, hard (1 piece). Món Việt có thể khác cỡ (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 6,
    "source": {
      "db": "USDA",
      "fdcId": 167990,
      "measure": "1 piece",
      "analog": true
    }
  },
  {
    "id": "banh-thoi-socola--1-thanh",
    "food": "Bánh thỏi sôcôla",
    "label": "1 thanh",
    "note": "Bảng Viện Dinh dưỡng không ghi gram mỗi khẩu phần; gram lấy theo món tương đương của USDA SR: Candies, milk chocolate (1 bar (1.55 oz)). Món Việt có thể khác cỡ (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 44,
    "source": {
      "db": "USDA",
      "fdcId": 167587,
      "measure": "1 bar (1.55 oz)",
      "analog": true
    }
  },
  {
    "id": "thom-hop--1-khoanh-kem-nuoc",
    "food": "Thơm hộp",
    "label": "1 khoanh (kèm nước)",
    "note": "Bảng Viện Dinh dưỡng không ghi gram mỗi khẩu phần; gram lấy theo món tương đương của USDA SR: Pineapple, canned, heavy syrup pack, solids and liquids (1 slice or ring (3\" dia) with liquid). Món Việt có thể khác cỡ (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 49,
    "source": {
      "db": "USDA",
      "fdcId": 169944,
      "measure": "1 slice or ring (3\" dia) with liquid",
      "analog": true
    }
  },
  {
    "id": "thit-ga-hop--1-hop-nho-da-chat-nuoc",
    "food": "Thịt gà hộp",
    "label": "1 hộp nhỏ (đã chắt nước)",
    "note": "Bảng Viện Dinh dưỡng không ghi gram mỗi khẩu phần; gram lấy theo món tương đương của USDA SR: Chicken, canned, no broth (1 can (5 oz) yields). Món Việt có thể khác cỡ (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 125,
    "source": {
      "db": "USDA",
      "fdcId": 171110,
      "measure": "1 can (5 oz) yields",
      "analog": true
    }
  },
  {
    "id": "ruou-trang--1-chen-44-ml",
    "food": "Rượu trắng",
    "label": "1 chén (44 ml)",
    "note": "Bảng Viện Dinh dưỡng không ghi gram mỗi khẩu phần; gram lấy theo món tương đương của USDA SR: Alcoholic beverage, distilled, all (gin, rum, vodka, whiskey) 80 proof (1 jigger (1.5 fl oz)). Món Việt có thể khác cỡ (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 42,
    "source": {
      "db": "USDA",
      "fdcId": 174815,
      "measure": "1 jigger (1.5 fl oz)",
      "analog": true
    }
  },
  {
    "id": "banh-phong-tom-chien--1-phan",
    "food": "Bánh phồng tôm (chiên)",
    "label": "1 phần",
    "note": "Bảng Viện Dinh dưỡng không ghi gram mỗi khẩu phần; gram lấy theo món tương đương của USDA SR: Snacks, shrimp cracker (1 serving). Món Việt có thể khác cỡ (David duyệt 2026-12-10).",
    "approved": true,
    "grams": 28,
    "source": {
      "db": "USDA",
      "fdcId": 173160,
      "measure": "1 serving",
      "analog": true
    }
  },
  {
    "id": "thit-heo-hop--1-hop-150-g",
    "food": "Thịt heo hộp",
    "label": "1 hộp (150 g)",
    "note": "Khối lượng tịnh in trên nhãn, cả hộp (kể cả nước sốt). Hộp hãng khác có thể khác: xem nhãn. Ngoại lệ chỉ theo nhãn, David duyệt 2026-12-10.",
    "approved": true,
    "refs": [
      {
        "title": "Theo nhãn: Vissan thịt heo hầm, 150 g/hộp (quy cách nhỏ nhất; có thêm hộp 280 g, 397 g)",
        "url": "",
        "kind": "nhãn sản phẩm"
      }
    ],
    "grams": 150,
    "source": {
      "db": "David",
      "labelOnly": true
    }
  },
  {
    "id": "thit-bo-hop--1-hop-150-g",
    "food": "Thịt bò hộp",
    "label": "1 hộp (150 g)",
    "note": "Khối lượng tịnh in trên nhãn, cả hộp (kể cả nước sốt). Hộp hãng khác có thể khác: xem nhãn. Ngoại lệ chỉ theo nhãn, David duyệt 2026-12-10.",
    "approved": true,
    "refs": [
      {
        "title": "Theo nhãn: Vissan bò hầm, 150 g/hộp (quy cách nhỏ; có thêm hộp 397 g)",
        "url": "",
        "kind": "nhãn sản phẩm"
      }
    ],
    "grams": 150,
    "source": {
      "db": "David",
      "labelOnly": true
    }
  },
  {
    "id": "pa-te-heo--1-hop-170-g",
    "food": "Pa-tê heo",
    "label": "1 hộp (170 g)",
    "note": "Khối lượng tịnh in trên nhãn, cả hộp (kể cả nước sốt). Hộp hãng khác có thể khác: xem nhãn. Ngoại lệ chỉ theo nhãn, David duyệt 2026-12-10.",
    "approved": true,
    "refs": [
      {
        "title": "Theo nhãn: Vissan pa-tê gan heo, 170 g/hộp",
        "url": "",
        "kind": "nhãn sản phẩm"
      }
    ],
    "grams": 170,
    "source": {
      "db": "David",
      "labelOnly": true
    }
  }
]);

/** Khẩu phần học viên dùng được cho một món: đã duyệt và có gram. */
export function portionsFor(food) {
  return PORTIONS.filter((portion) => portion.food === food && portion.approved && portion.grams > 0);
}
