/**
 * Content Strings Configuration
 *
 * @description
 * 網站內容字串設定。
 * 修改此檔案可以自訂各個區塊的文字，而不需要動到元件本身的程式碼。
 */

import type { AnnouncementConfig, ContentStrings } from '../lib/types';

/** 全站頂部公告欄設定 */
export const announcement: AnnouncementConfig = {
  /** 是否啟用公告 (true 為顯示, false 為隱藏) */
  enabled: true,

  /** 公告唯一的 ID - 更改此 ID 可讓已關閉公告的使用者重新看到新消息 */
  id: 'newsletter-2026-11',

  /** 公告顯示的內容文字 */
  text: '把值得探索與思考的事情，定期寄給你',

  /** 連結網址 (電子報訂閱頁) */
  href: 'https://billy4select.substack.com/',

  /** 連結顯示的文字 */
  linkText: '訂閱電子報',

  /** 視覺風格: 'primary' (主色) | 'secondary' (次色) | 'gradient' (漸層) */
  variant: 'primary',

  /** 是否允許使用者點擊「X」關閉公告 */
  dismissible: true,
};

/** 各個區塊的可自訂文字字串 */
export const content: ContentStrings = {
  /** 電子報訂閱區塊的文字 */
  newsletter: {
    title: '比利陳 Substack 電子報',
    description: '每週分享 AI 應用、內容經營、商業思考與職涯學習的實測與觀察。選題、觀點與最終定稿由我本人負責，整理與編輯過程會搭配 AI 協助。',
    placeholder: '請輸入你的電子郵件',
    buttonText: '訂閱電子報',
    successMessage: '感謝訂閱！請檢查你的信箱以確認訂閱。',
    errorMessage: '發生了一些錯誤，請稍後再試。',
    privacyNote: '我尊重你的隱私，你可以隨時取消訂閱。',
  },
};