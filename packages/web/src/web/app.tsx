import Index from './pages/index';
import { Provider } from './components/provider';
import { AgentFeedback, RunableBadge } from '@runablehq/website-runtime';

export default function App() {
  return <Provider>
    <Index />
    {import.meta.env.DEV && <AgentFeedback />}
    <RunableBadge />
  </Provider>;
}
