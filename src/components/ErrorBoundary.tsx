import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
  isRateLimited: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
    isRateLimited: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    const raw = error?.message || 'Đã xảy ra lỗi không mong muốn.';
    const lower = raw.toLowerCase();
    const isRateLimited =
      lower.includes('rate limit') ||
      lower.includes('quota exceeded') ||
      lower.includes('too many requests');
    return {
      hasError: true,
      errorMessage: raw,
      isRateLimited,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({
      hasError: false,
      errorMessage: '',
      isRateLimited: false,
    });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-blue-stripes-dots flex items-center justify-center p-4 text-[#5C3A2E]">
          <div className="max-w-md w-full rounded-[28px] bg-[#FFFDF9] p-6 lineless-window space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FFE3EC] text-[#C93638] flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="font-display font-extrabold text-lg">
              {this.state.isRateLimited
                ? 'Máy chủ Cloud đang tạm giới hạn lượt truy cập'
                : 'Ôi, tiệm cá gặp trục trặc nhỏ!'}
            </h1>
            <p className="text-xs font-body text-[#7A4B3A] leading-relaxed break-words">
              {this.state.isRateLimited
                ? 'Yêu cầu tới máy chủ lưu trữ đang tạm quá tải. Dữ liệu cục bộ trên máy vẫn an toàn, bạn hãy tải lại trang sau giây lát nhé.'
                : this.state.errorMessage}
            </p>
            <div>
              <button
                type="button"
                onClick={this.handleReset}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#9EC5FE] hover:bg-[#7FB3FE] text-[#5C3A2E] text-xs font-display font-bold inline-flex items-center gap-2 cursor-pointer lineless-btn"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Tải lại trang</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
