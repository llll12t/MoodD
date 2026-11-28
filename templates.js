window.MOODD_CATEGORIES = [
  { id: "solo", title: "ถ่ายคนเดียว", icon: "👤" },
  { id: "withObject", title: "ถ่ายกับสิ่งของ", icon: "🧋" },
  { id: "object", title: "ถ่ายสิ่งของ", icon: "📦" },
  { id: "withView", title: "ถ่ายกับวิว", icon: "🏔" },
  { id: "cafe", title: "ถ่ายร้านกาแฟ", icon: "☕️" }
];

window.MOODD_TEMPLATES = [
  // 1. ถ่ายคนเดียว
  {
    id: "solo_rule_of_thirds",
    category: "solo",
    title: "ยืนจุดตัด 1/3",
    tip: "วางดวงตาใกล้เส้น 1/3 ด้านบน และเปิดพื้นที่อีกฝั่ง",
    style: "soloRuleOfThirds",
    box: { x: 14, y: 22, w: 44, h: 62 }
  },
  {
    id: "solo_full_body",
    category: "solo",
    title: "เต็มตัวขายาว",
    tip: "วางเท้าใกล้เส้นล่าง เว้นพื้นที่ด้านบนให้ดูสูงโปร่ง",
    style: "soloFullBody",
    box: { x: 28, y: 22, w: 44, h: 68 }
  },
  {
    id: "solo_candid_half",
    category: "solo",
    title: "ครึ่งตัวเผลอๆ",
    tip: "หันหน้าไปทางพื้นที่ว่างด้านขวาเพื่อสร้าง Lead Room",
    style: "soloCandidHalf",
    box: { x: 20, y: 22, w: 28, h: 24 }
  },

  // 2. ถ่ายกับสิ่งของ
  {
    id: "prop_foreground",
    category: "withObject",
    title: "ถือของใกล้กล้อง",
    tip: "ยื่นแก้วหรือสิ่งของเข้าใกล้กล้องมุมล่าง ใบหน้าอยู่กรอบบน",
    style: "propForeground",
    box: { x: 44, y: 20, w: 30, h: 24 }
  },
  {
    id: "prop_tabletop",
    category: "withObject",
    title: "นั่งโต๊ะกับของ",
    tip: "คนนั่งโซนบน วางแก้วหรืออาหารไว้ในกรอบโต๊ะด้านล่าง",
    style: "propTabletop",
    box: { x: 24, y: 16, w: 52, h: 48 }
  },
  {
    id: "prop_showcase",
    category: "withObject",
    title: "โชว์ของคู่ตัว",
    tip: "ยืนฝั่งซ้ายและถือหรือวางสินค้าเด่นไว้ฝั่งขวา",
    style: "propShowcase",
    box: { x: 12, y: 20, w: 42, h: 64 }
  },

  // 3. ถ่ายสิ่งของ
  {
    id: "object_center_hero",
    category: "object",
    title: "Center Hero",
    tip: "วางวัตถุหลักตรงกลางกรอบให้สมมาตร",
    style: "objectCenterHero",
    box: { x: 24, y: 26, w: 52, h: 48 }
  },
  {
    id: "object_flat_lay",
    category: "object",
    title: "Flat Lay มุมท็อป",
    tip: "ถือกล้องขนานพื้น 90° วางของหลักกลางกรอบและพร็อพที่มุม",
    style: "objectFlatLay",
    box: { x: 22, y: 25, w: 56, h: 50 }
  },
  {
    id: "object_diagonal",
    category: "object",
    title: "เส้นทแยง",
    tip: "จัดวางของ 2–3 ชิ้นเรียงตามแนวเส้นทแยงมุม",
    style: "objectDiagonal",
    box: { x: 20, y: 24, w: 60, h: 52 }
  },

  // 4. ถ่ายกับวิว
  {
    id: "view_tiny_subject",
    category: "withView",
    title: "คนเล็กวิวใหญ่",
    tip: "วางเส้นขอบฟ้าใกล้เส้น 1/3 ล่าง ให้เห็นท้องฟ้าและวิวกว้าง",
    style: "viewTinySubject",
    box: { x: 38, y: 56, w: 24, h: 30 }
  },
  {
    id: "view_back_view",
    category: "withView",
    title: "หันหลังมองวิว",
    tip: "หันหลังมองออกไปทางวิว ให้อยู่ช่วงล่างกลางเฟรม",
    style: "viewBackView",
    box: { x: 32, y: 44, w: 36, h: 44 }
  },
  {
    id: "view_leading_lines",
    category: "withView",
    title: "เส้นนำสายตา",
    tip: "จัดถนนหรือทางเดินให้พุ่งเข้าหาตัวคนที่จุดรวมสายตา",
    style: "viewLeadingLines",
    box: { x: 36, y: 36, w: 28, h: 38 }
  },

  // 5. ถ่ายร้านกาแฟ
  {
    id: "cafe_window_seat",
    category: "cafe",
    title: "โต๊ะริมหน้าต่าง",
    tip: "นั่งให้แสงหน้าต่างเข้าด้านข้าง พร้อมพื้นที่วางแก้วด้านล่าง",
    style: "cafeWindowSeat",
    box: { x: 16, y: 20, w: 46, h: 50 }
  },
  {
    id: "cafe_storefront",
    category: "cafe",
    title: "หน้าร้านคาเฟ่",
    tip: "วางป้ายร้านในกรอบบน และยืนด้านหน้าประตูให้เห็นเต็มตัว",
    style: "cafeStorefront",
    box: { x: 32, y: 36, w: 36, h: 52 }
  },
  {
    id: "cafe_coffee_vibe",
    category: "cafe",
    title: "แก้วกาแฟกับร้าน",
    tip: "วางแก้วกาแฟในกรอบล่าง เปิดพื้นหลังโชว์บรรยากาศร้านด้านบน",
    style: "cafeCoffeeVibe",
    box: { x: 28, y: 48, w: 44, h: 36 }
  }
];
