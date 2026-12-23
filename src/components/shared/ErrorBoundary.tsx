import React from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/src/components/ui/alert';
import { Button } from '@/src/components/ui/button';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[240px] items-center justify-center p-6">
          <div className="w-full max-w-[480px] space-y-3">
            <Alert variant="error">
              <div>
                <AlertTitle>Workspace panel failed to render</AlertTitle>
                <AlertDescription>{this.state.message}</AlertDescription>
              </div>
            </Alert>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => this.setState({ hasError: false, message: '' })}
            >
              Retry panel
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
