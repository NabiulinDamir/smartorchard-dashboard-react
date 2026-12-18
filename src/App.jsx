import { OrchardProvider, useOrchard } from './state/OrchardContext.jsx';
import Layout from './components/Layout.jsx';
import DialogHost from './dialogs/DialogHost.jsx';
import { OverviewPage, BoardPage, GardensPage, CropsPage, ObservationsPage, FirstGarden } from './pages/GardenPages.jsx';
import RegistryPage from './pages/RegistryPage.jsx';
import QrPage from './pages/QrPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import IrrigationPage from './pages/IrrigationPage.jsx';
import FinancePage from './pages/FinancePage.jsx';

const screens = { overview: OverviewPage, board: BoardPage, gardens: GardensPage, crops: CropsPage,
  observations: ObservationsPage, registry: RegistryPage, qr: QrPage, analytics: AnalyticsPage, irrigation: IrrigationPage, finance: FinancePage };
function Dashboard() {
  const { ui, garden } = useOrchard();
  const Page = !garden.id && ui.page !== 'crops' ? FirstGarden : screens[ui.page] || OverviewPage;
  return <><Layout><Page key={garden.id} /></Layout><DialogHost /></>;
}
export default function App() { return <OrchardProvider><Dashboard /></OrchardProvider>; }
