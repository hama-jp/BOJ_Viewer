export default function Footer() {
  return (
    <footer className="bg-[var(--color-surface)] border-t border-[var(--color-border)] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
          このサービスは、日本銀行時系列統計データ検索サイトの API
          機能を使用しています。サービスの内容は日本銀行によって保証されたものではありません。
        </p>
        <p className="mt-2 text-sm">
          <a
            href="https://www.stat-search.boj.or.jp/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--color-primary)] hover:underline"
          >
            stat-search.boj.or.jp
          </a>
        </p>
      </div>
    </footer>
  );
}
