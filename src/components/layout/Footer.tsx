export function Footer() {
  return (
    <footer className="border-t border-border py-6 text-center text-sm text-text-muted">
      <div className="mx-auto max-w-5xl px-4">
        <p>
          Part of the{' '}
          <a
            href="https://promptly.app"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline"
          >
            Promptly
          </a>{' '}
          suite — sharpen your prompt engineering skills
        </p>
      </div>
    </footer>
  );
}
