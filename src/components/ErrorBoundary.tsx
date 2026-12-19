import { Component, type ErrorInfo, type ReactNode } from 'react';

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
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('cabrinomovie ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0C] px-6 text-center text-zinc-100">
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            Une erreur inattendue est survenue
          </h1>
          <p className="mt-2 max-w-md text-sm text-zinc-400">
            Actualisez la page pour reprendre la lecture. Vos données enregistrées restent protégées.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 cursor-pointer rounded-md bg-[#E11D48] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#BE123C]"
          >
            Recharger cabrinomovie
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
