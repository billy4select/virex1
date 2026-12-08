/**
 * Contact Page Configuration
 *
 * @description
 * Contact information, methods, and FAQ data for the contact page.
 */

import type { ContactInfo, ContactMethod, ContactFAQ } from '../lib/types';

/** 聯絡資訊：用於聯絡頁面與法律聲明頁面 */
export const contact: ContactInfo = {
  email: 'billy4select@gmail.com',
  supportEmail: 'billy4select@gmail.com', // 統一使用你的 Email
  salesEmail: 'billy4select@gmail.com',
  address: {
    street: '',
    city: '台北',
    state: '台灣',
    zip: '100',
    country: 'Taiwan',
  },
};

/** 聯絡頁面上顯示的聯絡方式 */
export const contactMethods: ContactMethod[] = [
  {
    icon: 'lucide:mail',
    label: 'Email',
    value: contact.email,
    href: `mailto:${contact.email}`,
  },
  {
    icon: 'lucide:message-circle',
    label: 'LINE 社群',
    value: 'LINE 社群（行銷討論群）',
    href: 'https://line.me/ti/g2/RSL2m-6lcwDLR6RJ-XfMGMZnomMixnbD3jrBUw',
  },
  {
    icon: 'lucide:instagram',
    label: 'Instagram',
    value: '@billy4select',
    href: 'https://www.instagram.com/billy4select',
  },
];

/** 聯絡頁面上顯示的常見問題 (FAQ) */
export const contactFAQs: ContactFAQ[] = [
  {
    question: '請問比利通常多久會回覆？',
    answer: '我會在看到訊息後盡快回覆（通常在 24 小時內），透過表單或電子郵件來信最容易聯絡到我。',
  },
  {
    question: '目前有提供企業顧問、企業內訓或一對一諮詢嗎？',
    answer:
      '目前沒有提供企業內訓、企業顧問或個人品牌諮詢等服務。如果對文章內容有想法、發現資料錯誤，或有其他交流事宜，歡迎直接來信。',
  },
  {
    question: '想固定追蹤新文章與觀察，建議怎麼訂閱？',
    answer: '可以免費訂閱每週一封的 Substack 電子報，也可以在 Threads 或透過網站 RSS 追蹤最新內容。',
  },
];