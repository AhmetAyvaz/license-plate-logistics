import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        this.setState({ error: error, errorInfo: errorInfo });
        console.error("Uncaught error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="p-8 bg-red-50 min-h-screen">
                    <h1 className="text-2xl font-bold text-red-800 mb-4">Something went wrong.</h1>
                    <div className="bg-white p-6 rounded-lg shadow-lg border border-red-200">
                        <h2 className="text-xl font-semibold text-red-600 mb-2">Error:</h2>
                        <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto text-red-700">
                            {this.state.error && this.state.error.toString()}
                        </pre>
                        <h2 className="text-xl font-semibold text-gray-700 mt-4 mb-2">Component Stack:</h2>
                        <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto text-gray-600">
                            {this.state.errorInfo && this.state.errorInfo.componentStack}
                        </pre>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
