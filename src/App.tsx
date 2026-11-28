import './App.css';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router';
import LandingPage from './pages/LandingPage';
import AuthModalRoute from './pages/AuthModalRoute';
import AppLayout from './layouts/AppLayout';
import AppHomePage from './pages/app/AppHomePage';
import AgentsPage from './pages/app/AgentsPage';
import WalletPage from './pages/app/WalletPage';
import CredentialsPage from './pages/app/CredentialsPage';
import NewChatPage from './pages/app/NewChatPage';
import ChatPage from './pages/app/ChatPage';
import WorkflowEditorPage from './pages/app/WorkflowEditorPage';
import BrandingPage from './pages/BrandingPage';
import DocsLayout from './layouts/DocsLayout';
import DocSlugPage from './pages/docs/DocSlugPage';
import { Toaster } from 'react-hot-toast';
import { workflowsLoader, workflowEditorLoader, agentsLoader, authLoader, walletsLoader, credentialsLoader, chatLoader } from './utils/loaders.utils';

const router = createBrowserRouter([
	{
		path: '/',
		element: <LandingPage />,
		children: [
			{ path: 'auth', element: <AuthModalRoute /> },
		],
	},
	{
		path: '/app',
		element: <AppLayout />,
		loader: authLoader,
		children: [
			{
				index: true,
				element: <Navigate to="/app/chat" replace />,
			},
			{
				path: 'workflows',
				element: <AppHomePage />,
				loader: workflowsLoader,
			},
			{ path: 'agents', element: <AgentsPage />, loader: agentsLoader },
			{ path: 'wallet', element: <WalletPage />, loader: walletsLoader },
			{ path: 'credentials', element: <CredentialsPage />, loader: credentialsLoader },
			{ path: 'chat', element: <NewChatPage /> },
			{ path: 'chat/:id', element: <ChatPage />, loader: chatLoader },
			{ path: 'workflows/:id', element: <WorkflowEditorPage />, loader: workflowEditorLoader },
		],
	},
	{
		path: '/branding',
		element: <BrandingPage />,
	},
	{
		path: '/docs',
		element: <DocsLayout />,
		children: [
			{ index: true, element: <Navigate to="/docs/introduction" replace /> },
			{ path: ':slug', element: <DocSlugPage /> },
		],
	},
]);

function App() {
	return (
		<>
			<Toaster
				position="bottom-right"
				toastOptions={{
					style: {
						background: "#1a1a1a",
						color: "#ffffff",
						border: "1px solid rgba(255,255,255,0.08)",
						fontSize: "13px",
					},
				}}
			/>
			<RouterProvider router={router} />
		</>
	);
}

export default App;
