import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kesalahan sistem yang tidak terduga.',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('SIMPUL ErrorBoundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] text-[var(--color-fg)] p-6">
          <div className="max-w-lg w-full bg-[var(--color-surface-elevated)] border border-[var(--color-border)] rounded-lg p-6">
            <h1 className="text-xl font-semibold font-editorial mb-2">
              Gangguan Pemrosesan Ruang Kerja
            </h1>
            <p className="text-sm text-[var(--color-muted-fg)] mb-4">
              SIMPUL mendeteksi kesalahan saat memproses operasi data. Perubahan lokal Anda tetap
              tersimpan di penyimpanan pemulihan.
            </p>
            <pre className="text-xs font-mono bg-[var(--color-surface)] border border-[var(--color-border)] rounded p-3 overflow-x-auto mb-4">
              {this.state.errorMessage}
            </pre>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="px-4 py-2 text-sm font-medium rounded-md bg-[var(--color-primary)] text-[var(--color-on-primary)] cursor-pointer"
            >
              Muat Ulang Tampilan
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
