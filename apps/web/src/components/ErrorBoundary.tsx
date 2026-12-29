import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ProfessorLoom } from './ProfessorLoom';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Keep silent in production; error UI guides the student back safely
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface paper-dots flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-8 shadow-md flex flex-col items-center text-center gap-4">
            <ProfessorLoom pose="kind-sad" size="md" />
            <h1 className="font-headline text-headline-md text-on-surface">
              Oops! My chalk broke on that page
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="px-6 py-2.5 rounded-full bg-primary text-on-primary font-body text-label-lg hover:opacity-95"
            >
              Return to Classroom
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
