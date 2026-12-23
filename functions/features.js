// Công tắc tính năng của Cloud Functions, đi cùng features.js ở thư mục gốc.
// Tắt (2026-12-23): remindNutritionLogging và refreshNutritionGapAlerts dừng ngay khi chạy;
// readFoodLabel từ chối, không gọi Claude API. Đổi giá trị thì phải deploy lại 3 function này:
//   firebase deploy --only "functions:remindNutritionLogging,functions:refreshNutritionGapAlerts,functions:readFoodLabel"
exports.NUTRITION_ENABLED = false;
