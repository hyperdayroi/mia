# Ultra Tsundere Lock — hướng dẫn cài đặt

## 1. Lưu trữ bền vững (BẮT BUỘC nếu muốn khóa sống sót qua restart)
Runner GitHub Actions là môi trường tạm, file ghi trên runner **mất** khi phiên kết thúc (~6h/lần nối phiên).
Dùng Upstash Redis (free tier đủ dùng, gọi bằng `fetch`, không cần thêm package):

1. upstash.com → Create Database (Redis) → tab **REST API** → copy `UPSTASH_REDIS_REST_URL` và `UPSTASH_REDIS_REST_TOKEN`.
2. GitHub repo → Settings → Secrets and variables → Actions → **Secrets** → thêm 2 secret trên.

Không có Upstash: bot vẫn chạy, nhưng lệnh `uwu-lock` sẽ cảnh báo "trạng thái khóa sẽ mất khi phiên kết thúc".

## 2. Biến môi trường mới (tất cả tuỳ chọn trừ cặp Upstash)
| Tên | Loại | Mặc định | Ý nghĩa |
|---|---|---|---|
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | Secret | — | DB bền vững |
| `TSUNDERE_ENABLED` | Variable | `true` | Tắt/bật toàn bộ tính năng |
| `TSUNDERE_MODE` | Variable | `auto` | `ai` = chỉ AI · `rule` = chỉ rule-based (không gọi API) · `auto` = AI, lỗi/timeout/output hỏng thì tự chuyển rule-based |
| `TSUNDERE_INTENSITY` | Variable | `100` | Mức Tsundere 1–100 |
| `TSUNDERE_MARKER` | Variable | `true` | Dấu hiệu nhỏ "tin do AI chuyển đổi" |
| `TSUNDERE_MARKER_TEXT` | Variable | `🌸 Tsundere Lock · AI` | Nội dung dấu hiệu |
| `TSUNDERE_PREFIX` | env | `M` | Prefix (không phân biệt hoa/thường) |
| `TSUNDERE_WEBHOOK_NAME` | env | `Mia Tsundere` | Tên webhook bot tạo/tái sử dụng |
| `TSUNDERE_MAX_CONCURRENT` | env | `3` | Số request AI chạy cùng lúc |
| `TSUNDERE_USER_COOLDOWN_MS` | env | `1500` | Giãn cách 2 lần gọi AI của cùng 1 người |
| `TSUNDERE_TIMEOUT_MS` | env | `25000` | Timeout mỗi request AI |
| `TSUNDERE_MAX_QUEUE` | env | `5` | Tin chờ tối đa / người (vượt => để nguyên tin gốc) |
| `TSUNDERE_MAX_FILE_MB` | env | tự theo boost | Giới hạn dung lượng attachment giữ lại |

Biến trong bảng đánh dấu "env" chưa nằm trong `mia.yml` — muốn dùng thì thêm 1 dòng vào khối `env:` của bước "Chạy Mia".

## 3. Quyền & đăng ký lệnh
- Link mời bot cần scope **`bot` + `applications.commands`**.
- Quyền bot (cấp ở cấp server hoặc từng kênh): View Channels, Send Messages, Embed Links, Read Message History,
  **Manage Webhooks**, **Manage Messages**, Send Messages in Threads.
- Slash commands tự đăng ký khi bot online (`commands.create`, không xoá lệnh khác của app). Có thể mất vài phút để hiện.
- Lệnh quản lý: Administrator hoặc Manage Server.

## 4. Hành vi cần biết
- Chế độ `auto`/`rule`: nếu AI lỗi thì dùng rule-based (nói lắp đầu từ, kéo dài nguyên âm, thêm "Hừ!!/B-baka!!"...) nên lock không bị lọt vì AI. Giọng rule-based đơn giản hơn AI. `config.js` hiện vẫn yêu cầu key của AI_PROVIDER để khởi động.
- Webhook lỗi, attachment quá giới hạn, hàng đợi đầy, tin quá dài (> ~4000 ký tự): **tin gốc được giữ nguyên** (không mất nội dung, nhưng lần đó người bị khóa "lọt").
- Tin chỉ có file/sticker/emoji/URL (không có chữ) không bị đụng tới.
- Webhook không hỗ trợ reply thật: tin thay thế có thêm 1 dòng nhỏ kèm link nhảy tới tin được trả lời.
- Người bị khóa @Mia: Mia không trả lời (tin gốc sắp bị xoá). Bỏ hành vi này: xoá dòng `tsundere.shouldSkipMia` trong `src/index.js`
  (khi đó Mia chỉ nên bỏ qua lệnh, không bỏ qua người bị khóa).
- Lệnh `Muwu-*` của người bị khóa không bị chuyển đổi, nên admin bị khóa vẫn tự gỡ được.
