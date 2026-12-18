import { createBrowserRouter, RouterProvider } from 'react-router-dom';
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
    Component: Dashboard,
    element: <Dashboard />,
  },
  {
    path: '/transactions',
    Component: TransactionList,
    element: <TransactionList />,
  },
  {
    path: '/transactions/:id/edit',
    Component: AddEditExpense,
    element: <AddEditExpense />,
  },
  {
    path: '/parse',
    Component: NaturalLanguageParserPage,
    element: <NaturalLanguageParserPage />,
  },
  {
    path: '/budget',
    Component: BudgetPage,
    element: <BudgetPage />,
  },
  {
    path: '/analytics',
    Component: Analytics,
    element: <Analytics />,
  },
  {
    path: '/settings',
    Component: Settings,
    element: <Settings />,
  },
  {
    path: '*',
    errorElement: () => null,
  },
]);