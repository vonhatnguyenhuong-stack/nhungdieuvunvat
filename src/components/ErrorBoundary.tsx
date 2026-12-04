import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { FIREBASE_DATABASE_ID, FIREBASE_PROJECT_ID } from '../firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
  isQuotaExceeded: boolean;
  isFreeReadQuota: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
    isQuotaExceeded: false,
    isFreeReadQuota: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    const raw = error?.message || 'Đã xảy ra lỗi không mong muốn.';
    const lower = raw.toLowerCase();
    const isQuotaExceeded = lower.includes('quota exceeded');
    const isFreeReadQuota = lower.includes('free daily read units per project');
    return {
      hasError: true,
      errorMessage: raw,
      isQuotaExceeded,
      isFreeReadQuota,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({
      hasError: false,
      errorMessage: '',
      isQuotaExceeded: false,
      isFreeReadQuota: false,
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
              {this.state.isQuotaExceeded
                ? 'Hết hạn mức Firestore miễn phí hôm nay'
                : 'Ôi, tiệm cá gặp trục trặc nhỏ!'}
            </h1>
            <p className="text-xs font-body text-[#7A4B3A] leading-relaxed break-words">
              {this.state.isQuotaExceeded
                ? 'Hạn mức đọc/ghi miễn phí của Firestore sẽ tự động đặt lại vào ngày hôm sau (theo gói Spark Enterprise).'
                : this.state.errorMessage}
            </p>
            {this.state.isFreeReadQuota && (
              <a
                href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIREBASE_DATABASE_ID}/data?openUpgradeDialog=true`}
                target="_blank"
                rel="noreferrer"
                className="inline-block text-xs font-display font-bold text-[#367ADF] underline"
              >
                Mở bảng nâng cấp Firestore Console
              </a>
            )}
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
