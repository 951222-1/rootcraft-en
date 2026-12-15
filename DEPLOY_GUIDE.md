# RootCraft 字根學堂 · 雲端同步與免費上線指南

這個專案已經完整內建 **Supabase 雲端帳號同步** 與 **手機 PWA 體驗**。只要完成以下 3 個步驟，就能讓自己和朋友用手機打開公開網址、登入帳號並跨裝置同步紀錄！

---

## 步驟 1：建立免費 Supabase 資料庫（約 2 分鐘）

1. 前往 [https://supabase.com](https://supabase.com) 免費註冊並點 **New Project** 建立新專案。
2. 專案建立完成後，在左側選單點 **SQL Editor** → **New query**。
3. 將本專案中的 `supabase/schema.sql` 內容完整貼上並點擊 **Run**，即可建立 `user_progress` 資料表與安全權限（RLS）。
4. （選用）若想開啟 **Google 一鍵登入**：到左側 **Authentication → Providers → Google** 啟用並填入 Google OAuth Client ID/Secret（預設已支援 Email＋密碼註冊與登入）。
5. 到左側 **Project Settings → API**，記下這兩個值：
   - **Project URL**（對應 `VITE_SUPABASE_URL`）
   - **anon public key**（對應 `VITE_SUPABASE_ANON_KEY`）

---

## 步驟 2：在本機測試雲端同步（選用）

1. 複製 `.env.example` 並改名為 `.env`。
2. 填入剛才取得的 `VITE_SUPABASE_URL` 與 `VITE_SUPABASE_ANON_KEY`。
3. 重新啟動 `啟動字根學堂.bat`，點擊右上角「**雲端同步／分享**」即可測試註冊與同步！

---

## 步驟 3：免費部署上線（Vercel），手機與朋友都能直接開

1. 將這個資料夾上傳到你的 GitHub 倉庫（注意不要上傳 `.env`）。
2. 前往 [https://vercel.com](https://vercel.com) 使用 GitHub 登入，點擊 **Add New → Project** 匯入該倉庫。
3. 在 **Environment Variables** 欄位填入：
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. 點擊 **Deploy**，約 1 分鐘後就會獲得專屬 HTTPS 網址（例如 `https://rootcraft-en.vercel.app`）！
5. 回到 Supabase 的 **Authentication → URL Configuration**，將 **Site URL** 改成你的 Vercel 網址，就大功告成。

> 💡 **手機變身 App 小技巧**：用 iPhone Safari 點「分享 → 加入主畫面」，或用 Android Chrome 點「安裝應用程式」，就會像真正的手機 App 一樣全螢幕開啟！
