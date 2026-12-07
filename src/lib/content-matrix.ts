export type MatrixPillar = 'positioning' | 'ai-workflow' | 'threads' | 'seo' | 'monetization';
export type MatrixRole = 'hub' | 'diagnosis' | 'howto' | 'tool';

export interface PillarMeta {
  id: MatrixPillar;
  name: string;
  shortName: string;
  hubHref: string;
  hubLabel: string;
  summary: string;
}

/** 保留給 PillarMatrixSection（/positioning-guide/）使用的主題中繼資料 */
export const MATRIX_PILLARS: Record<MatrixPillar, PillarMeta> = {
  positioning: {
    id: 'positioning',
    name: '個人探索與能力發展',
    shortName: '能力與探索',
    hubHref: '/positioning-guide/',
    hubLabel: '進入「個人探索與能力發展」整理頁',
    summary: '從工作經驗、能力盤點、學習與判斷出發，探索職涯、工作與生活的其他可能。',
  },
  'ai-workflow': {
    id: 'ai-workflow',
    name: '工作方法與 AI',
    shortName: '工作方法與 AI',
    hubHref: '/topics/work-ai/',
    hubLabel: '瀏覽工作方法與 AI 文章',
    summary: '用分工流程、NotebookLM 與交付審核，改善日常工作並騰出更多時間與餘裕。',
  },
  threads: {
    id: 'threads',
    name: '個人品牌與內容經營',
    shortName: '個人品牌與內容',
    hubHref: '/topics/marketing-brand/',
    hubLabel: '瀏覽個人品牌與內容經營文章',
    summary: '透過個人品牌、內容策略與不同平台，讓讀者逐漸認識、理解並信任自己的觀點。',
  },
  seo: {
    id: 'seo',
    name: 'SEO 與網站經營',
    shortName: 'SEO 與網站',
    hubHref: '/topics/marketing-brand/',
    hubLabel: '瀏覽 SEO 與網站經營文章',
    summary: '從搜尋意圖、結構化寫作到技術排查，把文章累積成可長期被搜尋的內容資產。',
  },
  monetization: {
    id: 'monetization',
    name: '商業思考與自我經營',
    shortName: '商業思考',
    hubHref: '/topics/business-thinking/',
    hubLabel: '瀏覽商業思考與自我經營文章',
    summary: '從需求驗證、商業模式到營收與數據決策，看懂一門生意如何成立。',
  },
};
