import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  title?: string;
  description?: string;
  resetLabel?: string;
  resetKey?: string | number;
  compact?: boolean;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Đã xảy ra lỗi hiển thị không mong muốn.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const title = this.props.title ?? 'Không thể hiển thị mô phỏng này';
    const description =
      this.props.description ??
      'Đã xảy ra sự cố cục bộ khi dựng giao diện hoặc mô hình 3D. Bạn có thể đặt lại để tiếp tục học bình thường.';
    const resetLabel = this.props.resetLabel ?? 'Đặt lại mô phỏng';

    if (this.props.compact) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#EEF2F6] p-6">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h3 className="mt-3 font-display text-sm font-semibold text-slate-900">{title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{description}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{resetLabel}</span>
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex min-h-[360px] w-full items-center justify-center bg-[#F8FAFC] p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-display text-base font-semibold text-slate-900">{title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
          {this.state.errorMessage && (
            <p className="mt-3 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-500 break-words">
              {this.state.errorMessage}
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{resetLabel}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
