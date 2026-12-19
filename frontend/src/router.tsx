import { createBrowserRouter } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import TransactionList from './pages/TransactionList';
import AddEditExpense from './pages/AddEditExpense';
import BudgetPage from './pages/Budget';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import NaturalLanguageParserPage from './pages/NaturalLanguageParser';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Dashboard />,
  },
  {
    path: '/transactions',
    element: <TransactionList />,
  },
  {
    path: '/transactions/:id/edit',
    element: <AddEditExpense />,
  },
  {
    path: '/parse',
    element: <NaturalLanguageParserPage />,
  },
  {
    path: '/budget',
    element: <BudgetPage />,
  },
  {
    path: '/analytics',
    element: <Analytics />,
  },
  {
    path: '/settings',
    element: <Settings />,
  },
  {
    path: '*',
    element: null,
  },
]);