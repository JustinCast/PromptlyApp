import cursorIcon from '@/assets/cursor.svg';
import vscodeIcon from '@/assets/vscode.svg';

export function Footer() {
  return (
    <footer className="border-t border-border py-8 text-sm text-text-muted">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 px-4">
        {/* Extension buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <a
            href="https://open-vsx.org/extension/jacastillo-RMS/promptlyjc"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-bg-card px-4 py-2 text-xs font-medium text-text-secondary transition-all hover:border-accent/40 hover:bg-accent/5 hover:text-text-primary"
          >
            <img src={cursorIcon} alt="Cursor" className="h-4 w-4" />
            Get for Cursor
          </a>
          <a
            href="https://marketplace.visualstudio.com/items?itemName=JustinCastillo.promptlyjc"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-bg-card px-4 py-2 text-xs font-medium text-text-secondary transition-all hover:border-accent/40 hover:bg-accent/5 hover:text-text-primary"
          >
            <img src={vscodeIcon} alt="VS Code" className="h-4 w-4" />
            Get for VS Code
          </a>
        </div>

        {/* Credit */}
        <p>
          Made by{' '}
          <a
            href="https://linkedin.com/in/jacv"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-text-secondary hover:text-accent hover:underline"
          >
            Justin Castillo
          </a>
        </p>
      </div>
    </footer>
  );
}
