import type { DBInfo } from '../../types';

export const DB_LIST: DBInfo[] = [
  // 金利
  { code: 'IR01', name_j: '基準割引率および基準貸付利率', name_e: 'Basic Discount Rate and Basic Loan Rate', category: '金利' },
  { code: 'IR02', name_j: '預金種類別店頭表示金利の平均年利率等', name_e: 'Average Interest Rates Posted at Financial Institutions by Type of Deposit', category: '金利' },
  { code: 'IR03', name_j: '定期預金の預入期間別平均金利', name_e: 'Average Interest Rates on Time Deposits by Term', category: '金利' },
  { code: 'IR04', name_j: '貸出約定平均金利', name_e: 'Average Contracted Interest Rates on Loans and Discounts', category: '金利' },
  // マーケット関連
  { code: 'FM01', name_j: '無担保コール O/N物レート（毎営業日）', name_e: 'Uncollateralized Overnight Call Rate', category: 'マーケット関連' },
  { code: 'FM02', name_j: '短期金融市場金利', name_e: 'Money Market Rates', category: 'マーケット関連' },
  { code: 'FM03', name_j: '短期金融市場残高', name_e: 'Money Market Outstanding', category: 'マーケット関連' },
  { code: 'FM04', name_j: 'コール市場残高', name_e: 'Call Money Market Outstanding', category: 'マーケット関連' },
  { code: 'FM05', name_j: '公社債発行・償還および現存額', name_e: 'Bond Issuance, Redemption and Outstanding', category: 'マーケット関連' },
  { code: 'FM06', name_j: '公社債消化状況（利付国債）', name_e: 'Absorption of Government Bonds', category: 'マーケット関連' },
  { code: 'FM07', name_j: '（参考）国債窓口販売額・窓口販売率（2004年1月まで）', name_e: 'Over-the-Counter Sales of Government Bonds (Until Jan 2004)', category: 'マーケット関連' },
  { code: 'FM08', name_j: '外国為替市況', name_e: 'Foreign Exchange Rates', category: 'マーケット関連' },
  { code: 'FM09', name_j: '実効為替レート', name_e: 'Effective Exchange Rate', category: 'マーケット関連' },
  // 決済関連
  { code: 'PS01', name_j: '各種決済', name_e: 'Various Settlements', category: '決済関連' },
  { code: 'PS02', name_j: 'フェイルの発生状況', name_e: 'Fails', category: '決済関連' },
  // 預金・マネー・貸出
  { code: 'MD01', name_j: 'マネタリーベース', name_e: 'Monetary Base', category: '預金・マネー・貸出' },
  { code: 'MD02', name_j: 'マネーストック', name_e: 'Money Stock', category: '預金・マネー・貸出' },
  { code: 'MD03', name_j: 'マネタリーサーベイ', name_e: 'Monetary Survey', category: '預金・マネー・貸出' },
  { code: 'MD04', name_j: '（参考）マネーサプライ（M2+CD）増減と信用面の対応', name_e: 'Money Supply (M2+CD)', category: '預金・マネー・貸出' },
  { code: 'MD05', name_j: '通貨流通高', name_e: 'Currency in Circulation', category: '預金・マネー・貸出' },
  { code: 'MD06', name_j: '日銀当座預金増減要因と金融調節（実績）', name_e: 'Sources of Changes in Current Account Balances at the BOJ', category: '預金・マネー・貸出' },
  { code: 'MD07', name_j: '準備預金額', name_e: 'Reserve Requirement', category: '預金・マネー・貸出' },
  { code: 'MD08', name_j: '業態別の日銀当座預金残高', name_e: 'Current Account Balances at the BOJ by Sector', category: '預金・マネー・貸出' },
  { code: 'MD09', name_j: 'マネタリーベースと日本銀行の取引', name_e: 'Monetary Base and the BOJ Transactions', category: '預金・マネー・貸出' },
  { code: 'MD10', name_j: '預金者別預金', name_e: 'Deposits by Depositor', category: '預金・マネー・貸出' },
  { code: 'MD11', name_j: '預金・現金・貸出金', name_e: 'Deposits, Vault Cash, and Loans', category: '預金・マネー・貸出' },
  { code: 'MD12', name_j: '都道府県別預金・現金・貸出金', name_e: 'Deposits, Vault Cash, and Loans by Prefecture', category: '預金・マネー・貸出' },
  { code: 'MD13', name_j: '貸出・預金動向', name_e: 'Principal Figures of Financial Institutions', category: '預金・マネー・貸出' },
  { code: 'MD14', name_j: '定期預金の残高および新規受入高', name_e: 'Time Deposits', category: '預金・マネー・貸出' },
  { code: 'LA01', name_j: '貸出先別貸出金', name_e: 'Loans by Sector', category: '預金・マネー・貸出' },
  { code: 'LA02', name_j: '日本銀行貸出', name_e: 'BOJ Loans', category: '預金・マネー・貸出' },
  { code: 'LA03', name_j: 'その他貸出残高', name_e: 'Other Loan Outstanding', category: '預金・マネー・貸出' },
  { code: 'LA04', name_j: 'コミットメントライン契約額、利用額', name_e: 'Commitment Lines', category: '預金・マネー・貸出' },
  { code: 'LA05', name_j: '主要銀行貸出動向アンケート調査', name_e: 'Senior Loan Officer Opinion Survey', category: '預金・マネー・貸出' },
  // 金融機関バランスシート
  { code: 'BS01', name_j: '日本銀行勘定', name_e: 'BOJ Accounts', category: '金融機関バランスシート' },
  { code: 'BS02', name_j: '民間金融機関の資産・負債', name_e: 'Assets and Liabilities of Domestically Licensed Banks', category: '金融機関バランスシート' },
  // 資金循環
  { code: 'FF', name_j: '資金循環', name_e: 'Flow of Funds', category: '資金循環' },
  // その他の日本銀行関連
  { code: 'OB01', name_j: '日本銀行の対政府取引', name_e: 'BOJ Transactions with the Government', category: 'その他の日本銀行関連' },
  { code: 'OB02', name_j: '日本銀行が受入れている担保の残高', name_e: 'Collateral Accepted by the BOJ', category: 'その他の日本銀行関連' },
  // 短観
  { code: 'CO', name_j: '短観', name_e: 'Tankan', category: '短観' },
  // 物価
  { code: 'PR01', name_j: '企業物価指数', name_e: 'Corporate Goods Price Index', category: '物価' },
  { code: 'PR02', name_j: '企業向けサービス価格指数', name_e: 'Services Producer Price Index', category: '物価' },
  { code: 'PR03', name_j: '製造業部門別投入・産出物価指数', name_e: 'Input-Output Price Index of Manufacturing Industry', category: '物価' },
  { code: 'PR04', name_j: '＜サテライト指数＞最終需要・中間需要物価指数', name_e: 'Final/Intermediate Demand Price Index', category: '物価' },
  // 財政関連
  { code: 'PF01', name_j: '財政資金収支', name_e: 'Fiscal Funds', category: '財政関連' },
  { code: 'PF02', name_j: '政府債務', name_e: 'Government Debt', category: '財政関連' },
  // 国際収支・BIS関連
  { code: 'BP01', name_j: '国際収支統計', name_e: 'Balance of Payments', category: '国際収支・BIS関連' },
  { code: 'DER', name_j: 'デリバティブ取引に関する定例市場報告', name_e: 'Regular Derivatives Market Statistics', category: '国際収支・BIS関連' },
  { code: 'BIS', name_j: 'BIS国際資金取引統計および国際与信統計の日本分集計結果', name_e: 'BIS International Financial Statistics', category: '国際収支・BIS関連' },
  // その他
  { code: 'OT', name_j: 'その他', name_e: 'Others', category: 'その他' },
];

export const FREQUENCY_OPTIONS = [
  { code: 'CY' as const, label_j: '暦年', label_e: 'Calendar Year' },
  { code: 'FY' as const, label_j: '年度', label_e: 'Fiscal Year' },
  { code: 'CH' as const, label_j: '暦年半期', label_e: 'Calendar Half Year' },
  { code: 'FH' as const, label_j: '年度半期', label_e: 'Fiscal Half Year' },
  { code: 'Q' as const, label_j: '四半期', label_e: 'Quarterly' },
  { code: 'M' as const, label_j: '月次', label_e: 'Monthly' },
  { code: 'W' as const, label_j: '週次', label_e: 'Weekly' },
  { code: 'D' as const, label_j: '日次', label_e: 'Daily' },
];

export const DB_CATEGORIES = [
  '金利',
  'マーケット関連',
  '決済関連',
  '預金・マネー・貸出',
  '金融機関バランスシート',
  '資金循環',
  'その他の日本銀行関連',
  '短観',
  '物価',
  '財政関連',
  '国際収支・BIS関連',
  'その他',
] as const;

export const ERROR_MAP: Record<number, Record<string, string>> = {
  400: {
    M181001E: '入力パラメータが不正です',
    M181002E: '言語設定が正しくありません',
    M181003E: '結果ファイル形式が正しくありません',
    M181004E: 'DBが指定されていません',
    M181005E: 'DB名が正しくありません',
    M181006E: '系列コードが指定されていません',
    M181007E: '系列コードの数が1250を超えています',
    M181008E: '開始期が正しくありません',
    M181009E: '終了期が正しくありません',
    M181010E: '時期は1850年から2050年までを数値で指定してください',
    M181011E: '開始期と終了期の順序を正しく指定してください',
    M181012E: '検索開始位置が正しくありません',
    M181013E: '指定した系列コードは存在しません',
  },
  500: { default: '予期せぬエラーが発生しました' },
  503: { default: 'データベースに一時的にアクセスできません' },
};
