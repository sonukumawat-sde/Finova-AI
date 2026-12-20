import { lazy, Suspense, ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import ProtectedRoute from './components/auth/ProtectedRoute';
import ErrorBoundary from './components/shared/ErrorBoundary';

const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const TransactionList = lazy(() => import('./pages/TransactionList'));
const AddEditExpense = lazy(() => import('./pages/AddEditExpense'));
const BudgetPage = lazy(() => import('./pages/Budget'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Settings = lazy(() => import('./pages/Settings'));
const NaturalLanguageParserPage = lazy(() => import('./pages/NaturalLanguageParser'));
const NotFound = lazy(() => import('./pages/NotFound'));

function RouteLoader() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <Loader2 className="h-7 w-7 animate-spin text-[#0B70E0]" />
    </div>
  );
}

function wrap(node: ReactNode, isProtected = false) {
  const inner = <Suspense fallback={<RouteLoader />}>{node}</Suspense>;
  return (
    <ErrorBoundary>
      {isProtected ? <ProtectedRoute>{inner}</ProtectedRoute> : inner}
    </ErrorBoundary>
  );
}

export const router = createBrowserRouter(
  [
    { path: '/login', element: wrap(<Login />) },
    { path: '/register', element: wrap(<Register />) },
    { path: '/', element: wrap(<Dashboard />, true) },
    { path: '/transactions', element: wrap(<TransactionList />, true) },
    { path: '/transactions/new', element: wrap(<AddEditExpense />, true) },
    { path: '/transactions/:id/edit', element: wrap(<AddEditExpense />, true) },
    { path: '/parse', element: wrap(<NaturalLanguageParserPage />, true) },
    { path: '/budget', element: wrap(<BudgetPage />, true) },
    { path: '/analytics', element: wrap(<Analytics />, true) },
    { path: '/settings', element: wrap(<Settings />, true) },
    { path: '*', element: wrap(<NotFound />) },
  ],
  {
    future: {
      v7_relativeSplatPath: true,
    },
  }
);
